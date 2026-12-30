// Avis Google lus par le serveur quand la page se prépare : déjà là à l'ouverture (rien ne saute) et lisibles par les moteurs de recherche.
// Jamais dans la base (règle de Google). Gardés 10 minutes en mémoire ; Dzaryx muet → null, et la page les redemande elle-même.
const BACKEND = (process.env.IBRAHIM_BACKEND_URL || 'https://ibrahim-backend-production.up.railway.app').replace(/\/$/, '');
let kept = null;
export async function googleReviews(timeout = 3000) {
  if (kept && Date.now() - kept.at < 600000) return kept.d;
  try {
    const r = await fetch(`${BACKEND}/api/reviews/google`, { signal: AbortSignal.timeout(timeout) }), d = r.ok ? await r.json() : null;
    if (!Array.isArray(d?.reviews)) throw new Error(`réponse ${r.status}`);
    const out = { rating: Number(d.rating) || 0, total: Number(d.total) || 0, url: String(d.url || ''),
      reviews: d.reviews.slice(0, 9).map((x) => ({ id: String(x.id), author: x.author || '', authorUrl: x.authorUrl || '', rating: Number(x.rating) || 0, text: x.text || '', when: x.when || '' })) };
    kept = { at: Date.now(), d: out }; return out;
  } catch (e) { console.error('[avis google]', e.message); return null; }
}
