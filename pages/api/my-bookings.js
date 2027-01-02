// Espace client léger : retrouve les réservations par téléphone, email OU numéro de réservation.
// Pas de compte/mot de passe → on ne renvoie JAMAIS passeport, date de naissance, email ni téléphone (20/12).
import { supabaseAdmin } from '../../lib/supabase';
import { paidOf } from '../../lib/paid';
import { awaitsDeposit } from '../../lib/hold';
import { getRules } from '../../lib/rules';
import { listStays } from '../../lib/stayStore';
import { digits, sameName, tooMany } from '../../lib/lookup';


export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Méthode non autorisée' });
  const q = String(req.body?.query || req.body?.phone || '').trim();
  if (q.length < 4) return res.status(400).json({ error: 'recherche trop courte' });

  if (tooMany(req, 'resa', 15)) return res.status(429).json({ error: 'Trop de recherches, réessayez dans quelques minutes.' });

  const admin = supabaseAdmin();
  if (!admin) return res.status(500).json({ error: 'config serveur' });

  const { data, error } = await admin
    .from('bookings')
    .select('id, car_id, client_name, client_phone, client_email, start_date, end_date, status, final_price, paid_amount, payment_status, rented_by, currency, cars(name, image_url)')
    .order('start_date', { ascending: false })
    .limit(800);
  if (error) { console.error('[my-bookings]', error.message); return res.status(500).json({ error: 'indisponible' }); }

  const rules = await getRules(admin), name = req.body?.name, mine = matchBookings(data || [], q, name);
  const stays = matchBookings((await listStays(admin).catch(() => [])).filter((b) => b.status !== 'BLOCKED').map((b) => ({ ...b, client_phone: b.phone, client_email: b.email, client_name: b.name })), q, name).sort((a, b) => b.from.localeCompare(a.from));
  return res.status(200).json({
    ok: true,
    stays: stays.map((b) => ({ id: b.id, ref: b.id.slice(0, 8).toUpperCase(), title: b.title, start: b.from, end: b.to, status: b.status, total: b.total, currency: b.currency })),
    bookings: mine.map(b => ({
      id: b.id, ref: String(b.id).slice(0, 8).toUpperCase(), client_name: b.client_name,
      car: b.cars?.name || '—', image: b.cars?.image_url || null, car_id: b.car_id,
      start: b.start_date, end: b.end_date, status: awaitsDeposit(b, rules) ? 'DEPOSIT' : b.status,   // acceptée, voiture pas encore bloquée
      total: b.final_price, paid: paidOf(b), currency: b.currency || 'EUR',
    })),
  });
}

/** 29/12 : téléphone ou e-mail = il faut AUSSI le nom (sinon n'importe qui ouvrait la réservation, puis le contrat).
 *  Email exact, numéro de réservation COMPLET (8 caractères, même s'il n'a que des chiffres) ou téléphone (8 derniers chiffres). */
export function matchBookings(rows, q, name) {
  if (q.includes('@')) return rows.filter((b) => sameName(name, b.client_name) && (b.client_email || '').trim().toLowerCase() === q.toLowerCase());
  const ref = q.toLowerCase().replace(/[\s#-]/g, '').replace(/^n°/, '');
  if (/^[0-9a-f]{8}$/.test(ref)) {
    const byRef = rows.filter((b) => String(b.id).toLowerCase().startsWith(ref));
    if (byRef.length) return byRef;
  }
  const d = digits(q);
  return /[a-z]/i.test(q) || d.length < 8 ? [] : rows.filter((b) => sameName(name, b.client_name) && digits(b.client_phone).slice(-8) === d.slice(-8));
}
