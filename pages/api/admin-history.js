// Corbeille et historique du site (admin connecté). Voir lib/siteHistory.js.
import { requireAdmin } from '../../lib/adminAuth';
import { selfHeaders, selfUrl } from '../../lib/lookup';
import { binBefore, forget, overview, record, restoreRow, restoreVersion } from '../../lib/siteHistory';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Méthode non autorisée' });
  if (!(await requireAdmin(req, res))) return undefined;
  res.setHeader('Cache-Control', 'no-store');
  const { action, key = '', keys = [], table, ids = [] } = req.body || {};
  const again = (kind) => kind && fetch(`${selfUrl(req)}/api/refresh`, { method: 'POST', headers: selfHeaders(), body: JSON.stringify({ kind }) }).catch(() => {});
  const by = req.headers['x-internal-token'] ? 'Dzaryx' : 'Admin';
  try {
    if (action === 'bin') return res.status(200).json({ ok: true, n: await binBefore(String(table), ids.map(String), by) });
    if (action === 'list') { await record(null, 'Admin'); return res.status(200).json({ ok: true, ...(await overview()) }); }
    if (action === 'restore' && /^site:trash:/.test(key)) { const r = await restoreRow(key); await again(r.kind); return res.status(200).json({ ok: true, name: r.name, ...(await overview()) }); }
    if (action === 'back' && /^site:ver:/.test(key)) { const what = await restoreVersion(key, keys.map(String), by); await again('settings'); return res.status(200).json({ ok: true, what, ...(await overview()) }); }
    if (action === 'forget') { await forget(key); return res.status(200).json({ ok: true, ...(await overview()) }); }
    return res.status(400).json({ error: 'Action inconnue' });
  } catch (e) { console.error('[historique]', e.message); return res.status(400).json({ error: e.message }); }
}
