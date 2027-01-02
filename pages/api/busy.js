// ?from=…&to=… → ids des voitures prises sur ces dates (28/12, prix du séjour dans la liste).
// Dates déjà prises, sans aucun nom ni prix. ?car=<id> → périodes ; sans voiture → { <id>: date de retour } pour aujourd'hui.
import { supabaseAdmin } from '../../lib/supabase';
import { HOLD_COLS, isHeld } from '../../lib/hold';
import { getRules } from '../../lib/rules';

export default async function handler(req, res) {
  const admin = supabaseAdmin(), car = String(req.query.car || ''), today = new Date().toISOString().slice(0, 10), taken = ['CONFIRMED', 'ACTIVE', 'ACCEPTED'];
  if (!admin) return res.status(200).json(car || req.query.from ? [] : {});
  res.setHeader('Cache-Control', 's-maxage=60, stale-while-revalidate=120');
  const { from, to } = req.query, rules = await getRules(admin), held = (l) => (l || []).filter((b) => isHeld(b, rules));   // acceptée sans acompte = dates encore libres
  if (from || to) {
    if (![from, to].every((x) => /^\d{4}-\d{2}-\d{2}$/.test(String(x || '')) && !isNaN(new Date(x))) || !(to > from)) return res.status(400).json([]);
    const { data } = await admin.from('bookings').select(HOLD_COLS).in('status', taken).lte('start_date', to).gte('end_date', from);
    return res.status(200).json([...new Set(held(data).map((b) => b.car_id))]);
  }
  if (car) {
    if (!/^[0-9a-f]{8}-[0-9a-f-]{27}$/i.test(car)) return res.status(400).json([]);
    const { data } = await admin.from('bookings').select(HOLD_COLS).eq('car_id', car).in('status', taken).gte('end_date', today);
    return res.status(200).json(held(data).map((b) => ({ start_date: b.start_date, end_date: b.end_date })));
  }
  const { data } = await admin.from('bookings').select(HOLD_COLS).in('status', taken).lte('start_date', today).gte('end_date', today);
  return res.status(200).json(Object.fromEntries(held(data).map(b => [b.car_id, b.end_date])));
}
