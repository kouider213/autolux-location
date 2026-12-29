// Avis Google vérifiés par Dzaryx (29/12). Lus en direct, gardés une heure au plus par le réseau, jamais dans la base (règle de Google).
const BACKEND = (process.env.IBRAHIM_BACKEND_URL || 'https://ibrahim-backend-production.up.railway.app').replace(/\/$/, '');
export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Méthode non autorisée' });
  try {
    const r = await fetch(`${BACKEND}/api/reviews/google`, { signal: AbortSignal.timeout(8000) }), d = r.ok ? await r.json() : null;
    if (!Array.isArray(d?.reviews)) throw new Error(`réponse ${r.status}`);
    res.setHeader('Cache-Control', 'public, s-maxage=3600');
    return res.status(200).json(d);
  } catch (e) { console.error('[avis google]', e.message); res.setHeader('Cache-Control', 'public, s-maxage=60'); return res.status(200).json({ reviews: [] }); }
}
