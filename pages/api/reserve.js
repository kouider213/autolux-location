// Demande de réservation du formulaire public : enregistrée par le serveur (prix et bénéfice lus en base, jamais envoyés au navigateur).
import { supabaseAdmin } from '../../lib/supabase';
import { condFor, getRules, minAgeFor } from '../../lib/rules';
import { visibleCars } from '../../lib/agencies';
import { rentalDays } from '../../lib/date';
import { tooMany } from '../../lib/lookup';
import { othersOn } from '../../lib/hold';

const UUID = /^[0-9a-f]{8}-[0-9a-f-]{27}$/i, DAY = /^\d{4}-\d{2}-\d{2}$/;
const txt = (v, n) => { const s = String(v ?? '').trim().slice(0, n); return s || null; };

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Méthode non autorisée' });
  const b = req.body || {}, start = String(b.start_date || ''), end = String(b.end_date || ''), age = Number(b.client_age), total = Number(b.final_price);
  if (!UUID.test(String(b.car_id || '')) || !DAY.test(start) || !DAY.test(end) || rentalDays(start, end) < 1 || !txt(b.client_name, 80) || !txt(b.client_phone, 30)) return res.status(400).json({ error: 'Demande incomplète' });
  if (start < new Date(Date.now() - 86_400_000).toISOString().slice(0, 10)) return res.status(400).json({ error: 'Date de départ déjà passée' });
  if (tooMany(req, 'reserver', 8)) return res.status(429).json({ error: 'Trop de demandes, réessayez dans quelques minutes.' });
  const admin = supabaseAdmin();
  if (!admin) return res.status(500).json({ error: 'config serveur manquante' });
  const rules = await getRules(admin), min = minAgeFor(rules, b.car_id);
  if (!(age >= min)) return res.status(400).json({ error: 'age', min });
  const minDays = condFor(rules, b.car_id).min_days;
  if (rentalDays(start, end) < minDays) return res.status(400).json({ error: 'duree', min: minDays });
  const { data: car } = await admin.from('cars').select('id, base_price, resale_price, currency, available').eq('id', b.car_id).single();
  if (!car || car.available === false || !visibleCars([car], rules).length)   // 29/12 : véhicule retiré du site = plus réservable, même par un vieux lien
    return res.status(404).json({ error: 'Véhicule introuvable' });
  // Acceptée sans acompte = la voiture n'est pas bloquée : la demande passe, Kouider est prévenu (booking-received)
  const { held } = await othersOn(admin, rules, { car_id: car.id, start_date: start, end_date: end }).catch(() => ({ held: [] }));
  if (held.length) return res.status(409).json({ error: 'clash' });
  const { data, error } = await admin.from('bookings').insert([{
    car_id: car.id, client_name: txt(b.client_name, 80), client_phone: txt(b.client_phone, 30), client_age: age,
    client_email: txt(b.client_email, 120), client_passport: txt(b.client_passport, 40), client_lang: ['fr', 'ar', 'en'].includes(b.client_lang) ? b.client_lang : 'fr',
    start_date: start, end_date: end, final_price: Math.max(Number.isFinite(total) ? total : 0, Number(car.resale_price) * rentalDays(start, end)) || null, currency: car.currency || 'EUR',
    status: 'PENDING', notes: txt(b.notes, 3000), client_price_per_day: car.resale_price || null, owner_price_per_day: car.base_price || null,
    rented_by: 'Kouider', payment_status: 'UNPAID', paid_amount: 0,
  }]).select('id').single();
  if (error) {
    // Le verrou de la base compte aussi les locations sans acompte : la demande n'est pas perdue, le formulaire l'envoie sur Telegram (« à ajouter à la main »)
    if (/VEHICLE_NOT_AVAILABLE/.test(error.message || '')) return res.status(500).json({ error: 'verrou' });
    console.error('[reserve]', error.message);
    return res.status(500).json({ error: 'enregistrement' });
  }
  return res.status(200).json({ id: data.id });
}
