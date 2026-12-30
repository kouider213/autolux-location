// Avis Google vérifiés par Dzaryx (29/12), gardés une heure au plus par le réseau, jamais dans la base (règle de Google).
import { googleReviews } from '../../lib/googleReviews';
export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Méthode non autorisée' });
  const d = await googleReviews(8000);
  res.setHeader('Cache-Control', `public, s-maxage=${d ? 3600 : 60}`);
  return res.status(200).json(d || { reviews: [] });
}
