// Suivi d'une réservation : le lien (identifiant impossible à deviner) ouvre CETTE réservation, avec seulement ce que la page affiche.
import { supabaseAdmin } from '../../lib/supabase';
import { agencyFor } from '../../lib/agencies';
import { getRules } from '../../lib/rules';
import { placesOf } from '../../lib/clientSpace';
import { awaitsDeposit, depositOf } from '../../lib/hold';

export default async function handler(req, res) {
  const id = String(req.query.id || '');
  if (!/^[0-9a-f]{8}-[0-9a-f-]{27}$/i.test(id)) return res.status(404).json({ error: 'introuvable' });
  const admin = supabaseAdmin();
  if (!admin) return res.status(500).json({ error: 'config serveur manquante' });
  const { data } = await admin.from('bookings').select('id, car_id, client_name, client_phone, start_date, end_date, nb_days, final_price, currency, notes, status, paid_amount, payment_status, rented_by, client_price_per_day, cars(name, image_url, category, seats, fuel)').eq('id', id).maybeSingle();
  res.setHeader('Cache-Control', 'no-store');
  const rules = data ? await getRules(admin) : null, city = data ? agencyFor(rules, data.car_id)?.id : null;   // la page affiche le contact de la bonne ville
  if (data) { Object.assign(data, placesOf(data.notes)); delete data.notes; }   // les notes internes ne sortent jamais
  if (data) {
    const wait = awaitsDeposit(data, rules);
    if (wait) Object.assign(data, { wait, deposit: depositOf(data, rules) });
    for (const k of ['paid_amount', 'payment_status', 'rented_by', 'client_price_per_day']) delete data[k];
  }
  return data ? res.status(200).json(city ? { ...data, city } : data) : res.status(404).json({ error: 'introuvable' });
}
