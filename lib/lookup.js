// 29/12 : retrouver SA demande sans donner celles des autres.
// Un numéro de dossier suffit. Avec un téléphone ou un e-mail (que d'autres connaissent), il faut aussi le nom.
export const digits = (s) => String(s || '').replace(/\D/g, '');
/** « % » et « _ » sont des jokers dans la base : « %@% » ouvrait le dernier dossier. */
export const likeSafe = (s) => String(s || '').replace(/[\\%_]/g, (c) => `\\${c}`);
const AR = { ا: 'a', أ: 'a', إ: 'a', آ: 'a', ب: 'b', ت: 't', ث: 't', ج: 'j', ح: 'h', خ: 'kh', د: 'd', ذ: 'd', ر: 'r', ز: 'z', س: 's', ش: 'ch', ص: 's', ض: 'd', ط: 't', ظ: 'd', ع: 'a', غ: 'gh', ف: 'f', ق: 'k', ك: 'k', ل: 'l', م: 'm', ن: 'n', ه: 'h', و: 'o', ي: 'i', ى: 'a', ة: 'a' };
/** Squelette d'un mot : sans accents, sans voyelles, arabe ou latin (« Yacine » = « Yassine » = « ياسين »). */
const bone = (w) => [...w].map((c) => AR[c] || c).join('').replace(/ph/g, 'f').replace(/ou|w/g, 'o').replace(/ch|sh/g, 'x').replace(/[ck]h?|q/g, (m) => (m === 'c' ? 's' : 'k')).replace(/[aeiouy]/g, '').replace(/(.)\1+/g, '$1');
const words = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f\u064b-\u0652]/g, '').split(/[^\p{L}]+/u).filter((w) => w.length >= 2);
/** Au moins un mot du nom correspond (prénom ou nom). */
export function sameName(typed, real) {
  const a = words(typed).filter((w) => w.length >= 3), b = words(real);
  return a.some((x) => b.some((y) => x === y || (bone(x).length >= 2 && bone(x) === bone(y))));
}
const hits = new Map();
/** Anti-robot simple, par adresse internet. true = trop d'essais. `look` = regarder sans compter (la page de suivi se rafraîchit seule : seules les recherches ratées comptent). */
export function tooMany(req, bucket, max, minutes = 10, look = false) {
  const ip = String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || '').split(',')[0].trim(), k = `${bucket}|${ip}`, now = Date.now();
  const h = (hits.get(k) || []).filter((t) => now - t < minutes * 60_000);
  if (h.length >= max) return true;
  if (look) return false;
  if (hits.size > 5000) hits.clear();
  hits.set(k, [...h, now]);
  return false;
}
/** Appels du site vers lui-même : prouvés par le jeton interne, toujours vers NOTRE adresse. */
export const selfUrl = (req) => (process.env.VERCEL ? 'https://fikconciergerie.com' : `http://${req?.headers?.host || 'localhost:3000'}`);
export const selfHeaders = () => ({ 'Content-Type': 'application/json', 'x-internal-token': process.env.INTERNAL_API_TOKEN || '' });
