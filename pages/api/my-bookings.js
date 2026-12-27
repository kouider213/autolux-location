// Espace client léger : retrouve les réservations par téléphone, email OU numéro de réservation.
// Pas de compte/mot de passe → on ne renvoie JAMAIS passeport, date de naissance, email ni téléphone (20/12).
import { supabaseAdmin } from '../../lib/supabase';
import { listStays } from '../../lib/stayStore';

const digits = (s) => String(s || '').replace(/\D/g, '');
const hits = new Map();   // anti-abus simple : 15 recherches / 10 min par IP (instance)

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Méthode non autorisée' });
  const q = String(req.body?.query || req.body?.phone || '').trim();
  if (q.length < 4) return res.status(400).json({ error: 'recherche trop courte' });

  const ip = String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || '').split(',')[0].trim();
  const now = Date.now(), h = (hits.get(ip) || []).filter((t) => now - t < 600_000);
  if (h.length >= 15) return res.status(429).json({ error: 'Trop de recherches, réessayez dans quelques minutes.' });
  if (hits.size > 5000) hits.clear();
  hits.set(ip, [...h, now]);

  const admin = supabaseAdmin();
  if (!admin) return res.status(500).json({ error: 'config serveur' });

  const { data, error } = await admin
    .from('bookings')
    .select('id, car_id, client_name, client_phone, client_email, start_date, end_date, status, final_price, paid_amount, currency, cars(name, image_url)')
    .order('start_date', { ascending: false })
    .limit(800);
  if (error) { console.error('[my-bookings]', error.message); return res.status(500).json({ error: 'indisponible' }); }

  const mine = matchBookings(data || [], q);
  const stays = matchBookings((await listStays(admin).catch(() => [])).filter((b) => b.status !== 'BLOCKED').map((b) => ({ ...b, client_phone: b.phone, client_email: b.email })), q).sort((a, b) => b.from.localeCompare(a.from));
  return res.status(200).json({
    ok: true,
    stays: stays.map((b) => ({ id: b.id, ref: b.id.slice(0, 8).toUpperCase(), title: b.title, start: b.from, end: b.to, status: b.status, total: b.total, currency: b.currency })),
    bookings: mine.map(b => ({
      id: b.id, ref: String(b.id).slice(0, 8).toUpperCase(), client_name: b.client_name,
      car: b.cars?.name || '—', image: b.cars?.image_url || null, car_id: b.car_id,
      start: b.start_date, end: b.end_date, status: b.status,
      total: b.final_price, paid: b.paid_amount, currency: b.currency || 'EUR',
    })),
  });
}

/** Email exact, numéro de réservation COMPLET (8 caractères, même s'il n'a que des chiffres) ou téléphone (8 derniers chiffres). */
export function matchBookings(rows, q) {
  if (q.includes('@')) return rows.filter((b) => (b.client_email || '').trim().toLowerCase() === q.toLowerCase());
  const ref = q.toLowerCase().replace(/[\s#-]/g, '').replace(/^n°/, '');
  if (/^[0-9a-f]{8}$/.test(ref)) {
    const byRef = rows.filter((b) => String(b.id).toLowerCase().startsWith(ref));
    if (byRef.length) return byRef;
  }
  const d = digits(q);
  return /[a-z]/i.test(q) || d.length < 8 ? [] : rows.filter((b) => digits(b.client_phone).slice(-8) === d.slice(-8));
}
