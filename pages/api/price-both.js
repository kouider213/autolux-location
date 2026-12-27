// Annonces affichées en dinars ET en euros, et le taux du jour. Écrit par Dzaryx (app_kv « price:both:<id> » et « fx:square »).
import { supabaseAdmin } from '../../lib/supabase';
import { readPriceBoth } from '../../lib/priceBothServer';

export default async function handler(req, res) {
  const admin = supabaseAdmin();
  if (!admin) return res.status(503).json({ error: 'config' });
  try {
    const d = await readPriceBoth(admin);
    res.setHeader('Cache-Control', 'public, s-maxage=20');
    return res.status(200).json(d);
  } catch { return res.status(503).json({ error: 'base' }); }
}
