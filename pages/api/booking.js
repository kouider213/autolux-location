import { supabaseAdmin } from '../../lib/supabase';
import { sendEmail, forAgency, bookingReceivedEmail } from '../../lib/email';
import { getRules, minAgeFor } from '../../lib/rules';
import { visibleCars } from '../../lib/agencies';
import { rentalDays } from '../../lib/date';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Méthode non autorisée' });
  }
  const { carId, userId, clientName, clientPhone, clientEmail,
          clientAge, clientPassport, notes, startDate, endDate } = req.body;

  const admin = supabaseAdmin();
  const rules = await getRules(admin), minAge = minAgeFor(rules, carId);
  if (!clientAge || Number(clientAge) < minAge) {
    return res.status(400).json({ error: `Nous sommes désolés, nos assurances exigent un âge minimum de ${minAge} ans pour cette voiture.` });
  }

  const { data: car, error: carErr } = await admin.from('cars').select('*').eq('id', carId).single();
  if (carErr || !car || car.available === false || !visibleCars([car], rules).length) return res.status(404).json({ error: 'Véhicule introuvable' });

  // ── Anti double-booking: vérification backend ──────────────
  // Conflit si start_date <= existing end_date ET end_date >= existing start_date
  // Statuts bloquants: ACCEPTED, CONFIRMED, COMPLETED
  const { data: conflicts, error: conflictErr } = await admin
    .from('bookings')
    .select('id')
    .eq('car_id', carId)
    .in('status', ['ACCEPTED', 'CONFIRMED', 'COMPLETED'])
    .lte('start_date', endDate)
    .gte('end_date', startDate)
    .limit(1);

  if (conflictErr) {
    console.error('Conflict check error:', conflictErr);
    return res.status(500).json({ error: 'Erreur lors de la vérification des disponibilités' });
  }
  if (conflicts && conflicts.length > 0) {
    return res.status(409).json({
      error: "Ce véhicule est déjà réservé sur ces dates. Veuillez choisir d'autres dates.",
    });
  }
  // ──────────────────────────────────────────────────────────

  const nbDays = rentalDays(String(startDate).slice(0, 10), String(endDate).slice(0, 10));

  const finalPrice = car.resale_price, profit = car.resale_price - car.base_price;

  const { data: booking, error: bookErr } = await admin.from('bookings').insert([{
    car_id: carId, user_id: userId || null, client_name: clientName,
    client_phone: clientPhone, client_email: clientEmail || null,
    client_age: Number(clientAge), client_passport: clientPassport || null,
    start_date: startDate, end_date: endDate, nb_days: nbDays,
    base_price_snapshot: car.base_price, resale_price_snapshot: car.resale_price,
    final_price: finalPrice, profit: profit, notes: notes || null, status: 'PENDING',
  }]).select().single();

  if (bookErr) {
    if (bookErr.message && bookErr.message.includes('VEHICLE_NOT_AVAILABLE')) {
      return res.status(409).json({ error: "Ce véhicule est déjà réservé sur ces dates. Veuillez choisir d'autres dates." });
    }
    console.error('Booking error:', bookErr);
    return res.status(500).json({ error: 'Erreur lors de la création de la réservation' });
  }

  try { await sendSMSNotification(booking, car); } catch (e) { console.error('SMS error (non-bloquant):', e.message); }

  // Email auto "réservation reçue" (si email fourni — non bloquant)
  if (booking.client_email) {
    const { subject, html } = await forAgency(bookingReceivedEmail({
      client_name: booking.client_name, car_name: car.name,
      start_date: booking.start_date, end_date: booking.end_date,
      total: booking.final_price, currency: car.currency, booking_id: booking.id,
    }), carId);
    sendEmail(booking.client_email, subject, html).catch(() => {});
  }

  // Notifier Dzaryx en temps réel
  try {
    await fetch(`${req.headers['x-forwarded-proto'] || 'https'}://${req.headers['host']}/api/notify-dzaryx`, {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: 'new_booking',
        data: {
          client_name:  booking.client_name,
          client_phone: booking.client_phone,
          client_age:   booking.client_age,
          car_name:     car.name,
          start_date:   booking.start_date,
          end_date:     booking.end_date,
          total:        booking.final_price,
          notes:        booking.notes || null,
          booking_id:   booking.id,
        },
      }),
    });
  } catch (e) { console.error('Dzaryx notify error (non-bloquant):', e.message); }

  return res.status(200).json({ success: true, booking: { id: booking.id, status: booking.status, final_price: booking.final_price } });
}

async function sendSMSNotification(booking, car) {
  const { TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_PHONE_NUMBER, PHONE_KOUIDER, PHONE_HOUARI } = process.env;
  if (!TWILIO_ACCOUNT_SID || !TWILIO_AUTH_TOKEN) return;
  const msg = `🚗 Nouvelle résa Fik Conciergerie\nClient: ${booking.client_name}\nTél: ${booking.client_phone}\nVéhicule: ${car.name}\nDu ${booking.start_date} au ${booking.end_date}`;
  const phones = [PHONE_KOUIDER, PHONE_HOUARI].filter(Boolean);
  try {
    const twilio = await import('twilio');
    const client = twilio.default(TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN);
    await Promise.all(phones.map(phone => client.messages.create({ body: msg, from: TWILIO_PHONE_NUMBER, to: phone })));
  } catch (e) { console.error('Twilio non disponible:', e.message); }
}
