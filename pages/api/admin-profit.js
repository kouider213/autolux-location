// 18/12 : bénéfices par location — avant dans site_settings (lisible par tous les visiteurs), maintenant dans app_kv (serveur seulement).
import { supabaseAdmin } from '../../lib/supabase';
import { requireAdmin } from '../../lib/adminAuth';

const KEY = 'site:profit';
export default async function handler(req, res) {
  if (!['GET', 'POST'].includes(req.method)) return res.status(405).json({ error: 'Méthode non autorisée' });
  if (!(await requireAdmin(req, res))) return;
  res.setHeader('Cache-Control', 'no-store');
  const db = supabaseAdmin();
  const { data, error } = await db.from('app_kv').select('value').eq('key', KEY).maybeSingle();
  if (error) return res.status(500).json({ error: error.message });
  if (req.method === 'GET') {
    if (data) return res.status(200).json({ profit: JSON.parse(data.value) });
    const { data: st } = await db.from('site_settings').select('content').eq('id', 1).single();
    return res.status(200).json({ profit: st?.content?.profit || null });
  }
  const p = req.body?.profit;
  if (!p || typeof p !== 'object' || typeof p.items !== 'object') return res.status(400).json({ error: 'Données invalides' });
  const { error: e } = await db.from('app_kv').upsert({ key: KEY, value: JSON.stringify(p), expires_at: null, updated_at: new Date().toISOString() });
  if (e) return res.status(500).json({ error: e.message });
  return res.status(200).json({ ok: true });
}
