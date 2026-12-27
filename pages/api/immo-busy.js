// Dates prises des biens à louer, sans nom ni raison. ?id=<bien> → périodes ; sans bien → { <bien>: périodes } (liste des biens).
import { supabaseAdmin } from '../../lib/supabase';
import { UUID, busyOf } from '../../lib/stayStore';

export default async function handler(req, res) {
  const id = String(req.query.id || ''), admin = supabaseAdmin();
  if (id && !UUID.test(id)) return res.status(400).json({ error: 'id' });
  if (!admin) return res.status(503).json({ error: 'config' });
  try {
    const busy = await busyOf(admin, id || null);
    res.setHeader('Cache-Control', 'public, s-maxage=10');
    return res.status(200).json(busy);
  } catch { return res.status(503).json({ error: 'base' }); }   // une panne n'est jamais « tout est libre »
}
