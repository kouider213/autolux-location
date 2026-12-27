// Traduction hébergée SUR le site (Vercel) — indépendante de Railway.
// Groq (gratuit) → repli Railway → texte original. Ne renvoie jamais d'erreur bloquante.
import { translateSmart } from '../../lib/groqTranslate';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Méthode non autorisée' });
  const { texts, target } = req.body || {};
  if (!Array.isArray(texts) || !target) return res.status(400).json({ error: 'texts (array) + target requis' });
  // Service ouvert à tous : seulement nos langues et une taille de page normale (sinon n'importe qui vide notre quota gratuit)
  if (!['fr', 'ar', 'en', 'es'].includes(target) || texts.length > 60 || texts.some((t) => typeof t !== 'string') || texts.join('').length > 40000) return res.status(400).json({ error: 'Demande trop longue ou langue inconnue' });
  const translations = await translateSmart(texts, target);
  res.setHeader('Cache-Control', 'public, max-age=86400');
  return res.status(200).json({ translations });
}
