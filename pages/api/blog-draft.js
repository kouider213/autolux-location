// Article de blog écrit par l'IA : seulement pour l'admin connecté (29/12, avant la route était ouverte à tout le monde).
import { requireAdmin } from '../../lib/adminAuth';
import { selfHeaders } from '../../lib/lookup';

const BACKEND = (process.env.IBRAHIM_BACKEND_URL || 'https://ibrahim-backend-production.up.railway.app').replace(/\/+$/, '');
export const config = { maxDuration: 60 };
export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Méthode non autorisée' });
  if (!await requireAdmin(req, res)) return;
  try {
    const r = await fetch(`${BACKEND}/api/blog-generate`, { method: 'POST', headers: selfHeaders(), body: JSON.stringify({ topic: String(req.body?.topic || '').slice(0, 200) }), signal: AbortSignal.timeout(55_000) });
    return res.status(r.status).json(await r.json().catch(() => ({ error: 'réponse illisible' })));
  } catch { return res.status(502).json({ error: 'Rédaction indisponible, réessayez' }); }
}
