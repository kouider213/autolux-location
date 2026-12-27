// 27/12 : réserver un bien à louer (dates, durée, prix). Même calcul partout : page du bien, liste, serveur, app, Telegram.
// Du jour d'arrivée au jour de départ ; le jour du départ est libre pour le client suivant (comme un hôtel).
import { key } from './listing';

export const isDay = (s) => { if (!/^\d{4}-\d{2}-\d{2}$/.test(String(s || ''))) return false; const d = new Date(`${s}T12:00:00Z`); return !isNaN(d) && d.toISOString().slice(0, 10) === s; };
export const addDays = (d, n) => new Date(Date.parse(`${d}T12:00:00Z`) + n * 86400000).toISOString().slice(0, 10);
/** 31 janvier + 1 mois = 28 février (jamais le 3 mars). */
export function addMonths(d, n) {
  const [y, m, day] = d.split('-').map(Number), t = new Date(Date.UTC(y, m - 1 + n, 1, 12)), last = new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth() + 1, 0, 12)).getUTCDate();
  t.setUTCDate(Math.min(day, last)); return t.toISOString().slice(0, 10);
}
export const nights = (a, b) => Math.round((Date.parse(`${b}T12:00:00Z`) - Date.parse(`${a}T12:00:00Z`)) / 86400000);
/** Aujourd'hui à Oran. */
export const todayDz = (t = Date.now()) => new Date(t + 3600000).toISOString().slice(0, 10);

export const isRental = (p) => key(p?.transaction || 'location') !== 'vente';
export const perDay = (p) => key(p?.price_type) === 'jour';

const NUM = { un: 1, une: 1, deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6, sept: 7, huit: 8, dix: 10, douze: 12 };
/** « 6 mois », « une semaine », « 3 nuits » → durée minimum dans l'unité du prix. Rien d'écrit ou pas compris = 1. */
export function minStay(p) {
  const m = /(\d+|une?|deux|trois|quatre|cinq|six|sept|huit|dix|douze)\s*(jour|nuit|semaine|mois|an)/.exec(key(p?.min_duration));
  if (!m) return 1;
  const n = NUM[m[1]] || Number(m[1]) || 1, days = n * ({ jour: 1, nuit: 1, semaine: 7, mois: 30, an: 365 }[m[2]]);
  if (perDay(p)) return Math.min(365, Math.max(1, days));
  return Math.min(36, Math.max(1, m[2] === 'mois' ? n : m[2] === 'an' ? n * 12 : Math.ceil(days / 30)));
}
/** Une période prise qui touche [from, to), ou null. */
export const clashOf = (busy, from, to) => (busy || []).find((b) => from < b.to && to > b.from) || null;
export const nightTaken = (busy, d) => (busy || []).some((b) => d >= b.from && d < b.to);
/** Premier jour libre à partir d'une date. */
export function firstFree(busy, from) { let d = from; for (let i = 0; i < 400 && nightTaken(busy, d); i++) d = addDays(d, 1); return d; }

/** Durée et prix. Prix au mois → mois entiers ; prix au jour → nuits. total null = prix sur demande. */
export function quote(p, from, to) {
  const price = Number(p?.price) || 0;
  if (perDay(p)) { const n = nights(from, to); return { unit: 'jour', n, total: price ? price * n : null }; }
  let n = 0; while (n < 37 && addMonths(from, n + 1) <= to) n++;
  return { unit: 'mois', n, whole: n > 0 && addMonths(from, n) === to, total: price ? price * n : null };
}
/** null = bon ; sinon la raison (le serveur ne croit jamais la page). */
export function badStay(p, busy, from, to, today = todayDz()) {
  if (!isDay(from) || !isDay(to) || from < today || to <= from || nights(from, to) > 1100 || from > addDays(today, 730)) return 'dates';
  const q = quote(p, from, to);
  if (q.unit === 'mois' && !q.whole) return 'dates';
  if (q.n < minStay(p)) return 'duree';
  return clashOf(busy, from, to) ? 'pris' : null;
}
const PL = {
  jour: { fr: ['nuit', 'nuits'], en: ['night', 'nights'], es: ['noche', 'noches'] },
  mois: { fr: ['mois', 'mois'], en: ['month', 'months'], es: ['mes', 'meses'] },
};
export function lengthTxt(n, unit, lang = 'fr') {
  if (lang === 'ar') return unit === 'jour' ? (n === 1 ? 'ليلة واحدة' : n === 2 ? 'ليلتان' : n <= 10 ? `${n} ليالٍ` : `${n} ليلة`) : (n === 1 ? 'شهر واحد' : n === 2 ? 'شهران' : n <= 10 ? `${n} أشهر` : `${n} شهراً`);
  const w = (PL[unit] || PL.jour)[lang] || PL[unit].fr; return `${n} ${w[n > 1 ? 1 : 0]}`;
}
