import { clientLang } from '../../lib/format';
import { requireAdmin } from '../../lib/adminAuth';
import { createClient } from '@supabase/supabase-js';
import { confirmFor } from '../../lib/confirmMsg';
import { getRules } from '../../lib/rules';
import { waLink } from '../../lib/telegramNotify';
import { saveTestBooking, testBooking } from '../../lib/testMode';
import { sendEmail, forAgency, bookingConfirmedEmail, bookingStatusEmail } from '../../lib/email';

export default async function handler(req, res) {
  if (!(await requireAdmin(req, res))) return;
    if (req.method !== 'POST') {
          return res.status(405).json({ error: 'Method not allowed' });
    }

  const { bookingId, finalPrice } = req.body;
  // La base refuse 'ACCEPTED' (bookings_status_check) : une demande acceptée = 'CONFIRMED'
  const status = req.body.status === 'ACCEPTED' ? 'CONFIRMED' : req.body.status;

  if (!bookingId || !status) {
        return res.status(400).json({ error: 'bookingId et status sont requis' });
  }

  const validStatuses = ['PENDING', 'CONFIRMED', 'REJECTED'];
    if (!validStatuses.includes(status)) {
          return res.status(400).json({ error: 'Statut invalide' });
    }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !supabaseServiceKey) {
        console.error('[update-booking-status] Variables manquantes:', { supabaseUrl: !!supabaseUrl, supabaseServiceKey: !!supabaseServiceKey });
        return res.status(503).json({
                error: 'Configuration serveur incomplète',
                hint: 'Ajouter SUPABASE_SERVICE_ROLE_KEY dans les variables Vercel',
        });
  }

  // Service role key : contourne le RLS pour les opérations admin
  const supabase = createClient(supabaseUrl, supabaseServiceKey, {
        auth: { autoRefreshToken: false, persistSession: false },
  });

  const updatePayload = { status };

  if (status === 'CONFIRMED' && finalPrice !== undefined && finalPrice !== null && finalPrice !== '') {
        const price = Number(finalPrice);
        if (!isNaN(price) && price > 0) {
                updatePayload.final_price = price;

          const { data: booking } = await supabase
                  .from('bookings')
                  .select('base_price_snapshot')
                  .eq('id', bookingId)
                  .single();

          if (booking?.base_price_snapshot) {
                    updatePayload.profit = price - booking.base_price_snapshot;
          }
        }
  }

  // 26/12 simulation de Kouider : même suite (message, e-mail), mais la fausse réservation reste hors de la base
  const t = await testBooking(supabase, bookingId);
  const readB = async (cols) => t || (await supabase.from('bookings').select(cols).eq('id', bookingId).single()).data;
  if (t) { t.status = status; if (updatePayload.final_price) t.final_price = updatePayload.final_price; await saveTestBooking(supabase, t); }

  const { error, count } = t ? { error: null, count: 1 } : await supabase
      .from('bookings')
      .update(updatePayload, { count: 'exact' })
      .eq('id', bookingId);

  if (error) {
        console.error('[update-booking-status] Erreur Supabase:', error);
        return res.status(500).json({ error: error.message });
  }

  if (count === 0) {
        console.warn('[update-booking-status] Aucune ligne mise à jour — bookingId:', bookingId);
        return res.status(404).json({ error: 'Réservation introuvable ou non modifiée' });
  }

  // Message WhatsApp de confirmation prêt (jamais envoyé seul) : lien agenda + espace du client
  let wa = null;
  if (status === 'CONFIRMED') {
    try {
      const b = await readB('id, car_id, client_name, client_phone, client_lang, start_date, end_date, final_price, client_price_per_day, currency, notes, cars(name)');
      const to = b && waLink(b.client_phone);
      if (to) wa = `${to}?text=${encodeURIComponent(confirmFor(b, Math.round(Number(b.final_price || 0)), await getRules(supabase)))}`;
    } catch { /* non bloquant */ }
  }

  // Email auto au client si email présent (confirmée OU refusée) — non bloquant
  if (status === 'CONFIRMED' || status === 'REJECTED') {
    try {
      const b = await readB('car_id, client_name, client_email, client_lang, notes, start_date, end_date, final_price, currency, cars(name)');
      if (b?.client_email && /@/.test(b.client_email)) {
        const payload = {
          client_name: b.client_name, car_name: b.cars?.name,
          start_date: b.start_date, end_date: b.end_date,
          total: b.final_price, currency: b.currency, booking_id: bookingId, status, lang: clientLang(b),
        };
        const { subject, html } = await forAgency(status === 'CONFIRMED' ? bookingConfirmedEmail(payload) : bookingStatusEmail(payload), b.car_id);
        sendEmail(b.client_email, subject, html).catch(() => {});
      }
    } catch { /* non bloquant */ }
  }

  console.log(`[update-booking-status] OK — booking ${bookingId} => ${status}`);
    return res.status(200).json({ success: true, status, count, ...(wa ? { wa } : {}) });
}
