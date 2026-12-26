// Demande de réservation du formulaire public : enregistrée par le serveur (prix et bénéfice lus en base, jamais envoyés au navigateur).
import { supabaseAdmin } from '../../lib/supabase';
import { condFor, getRules, minAgeFor } from '../../lib/rules';
import { visibleCars } from '../../lib/agencies';
import { rentalDays } from '../../lib/date';
import crypto from 'crypto';
import { saveTestBooking, testOk } from '../../lib/testMode';

const UUID = /^[0-9a-f]{8}-[0-9a-f-]{27}$/i, DAY = /^\d{4}-\d{2}-\d{2}$/;
const txt = (v, n) => { const s = String(v ?? '').trim().slice(0, n); return s || null; };

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Méthode non autorisée' });
  const b = req.body || {}, start = String(b.start_date || ''), end = String(b.end_date || ''), age = Number(b.client_age), total = Number(b.final_price);
  if (!UUID.test(String(b.car_id || '')) || !DAY.test(start) || !DAY.test(end) || rentalDays(start, end) < 1 || !txt(b.client_name, 80) || !txt(b.client_phone, 30)) return res.status(400).json({ error: 'Demande incomplète' });
  const admin = supabaseAdmin();
  if (!admin) return res.status(500).json({ error: 'config serveur manquante' });
  const rules = await getRules(admin), min = minAgeFor(rules, b.car_id);
  if (!(age >= min)) return res.status(400).json({ error: 'age', min });
  const minDays = condFor(rules, b.car_id).min_days;
  if (rentalDays(start, end) < minDays) return res.status(400).json({ error: 'duree', min: minDays });
  const { data: car } = await admin.from('cars').select('id, base_price, resale_price, currency, name, image_url, category, seats, fuel').eq('id', b.car_id).single();
  if (!car || !visibleCars([car], rules).length) return res.status(404).json({ error: 'Véhicule introuvable' });
  const { data: clash } = await admin.from('bookings').select('id').eq('car_id', car.id).in('status', ['CONFIRMED', 'ACTIVE', 'ACCEPTED']).lte('start_date', end).gte('end_date', start).limit(1);
  if (clash?.length) return res.status(409).json({ error: 'clash' });
  const row = {
    car_id: car.id, client_name: txt(b.client_name, 80), client_phone: txt(b.client_phone, 30), client_age: age,
    client_email: txt(b.client_email, 120), client_passport: txt(b.client_passport, 40), client_lang: ['fr', 'ar', 'en'].includes(b.client_lang) ? b.client_lang : 'fr',
    start_date: start, end_date: end, final_price: Math.max(Number.isFinite(total) ? total : 0, Number(car.resale_price) * rentalDays(start, end)) || null, currency: car.currency || 'EUR',
    status: 'PENDING', notes: txt(b.notes, 3000), client_price_per_day: car.resale_price || null, owner_price_per_day: car.base_price || null,
    rented_by: 'Kouider', payment_status: 'UNPAID', paid_amount: 0,
  };
  if (b.test) {   // simulation de Kouider : jamais dans les vraies réservations
    if (!(await testOk(admin, b.test))) return res.status(410).json({ error: 'test_fini' });
    const id = crypto.randomUUID();
    const ok = await saveTestBooking(admin, { ...row, id, test: true, nb_days: rentalDays(start, end), cars: { name: car.name, image_url: car.image_url, category: car.category, seats: car.seats, fuel: car.fuel, currency: car.currency } });
    return ok ? res.status(200).json({ id, test: true }) : res.status(500).json({ error: 'enregistrement' });
  }
  const { data, error } = await admin.from('bookings').insert([row]).select('id').single();
  if (error) {
    if (/VEHICLE_NOT_AVAILABLE/.test(error.message || '')) return res.status(409).json({ error: 'clash' });
    console.error('[reserve]', error.message);
    return res.status(500).json({ error: 'enregistrement' });
  }
  return res.status(200).json({ id: data.id });
}
