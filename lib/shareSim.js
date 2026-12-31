// 31/12 (Kouider) : une réservation simulée pour un proche se partage par un lien ; il l'ouvre, change ou ajoute des options, puis réserve lui-même.
// Le lien ne porte QUE la voiture, les dates et les options : jamais un nom, un téléphone, un texte libre ni un prix (recalculé à l'ouverture).
import { CHILD_AGES } from './extras';

const UUID = /^[0-9a-f]{8}-[0-9a-f-]{27}$/i, YMD = /^\d{4}-\d{2}-\d{2}$/, one = (v) => String(Array.isArray(v) ? v[0] : v ?? '');
const realDay = (s) => YMD.test(s) && !Number.isNaN(Date.parse(`${s}T12:00:00Z`)) && new Date(`${s}T12:00:00Z`).toISOString().slice(0, 10) === s;

export function simQuery(form, lang) {
  const p = new URLSearchParams({ from: form.startDate, to: form.endDate });
  if (form.pickup === 'aeroport') p.set('prise', 'aeroport');
  if (form.dropoff === 'aeroport') p.set('retour', 'aeroport');
  const ages = form.babySeat ? form.babyAges.filter((a) => a !== '') : [];
  if (ages.length) p.set('bebe', ages.join('-'));
  if (lang && lang !== 'fr') p.set('lang', lang);
  return p.toString();
}
export const simLink = (form, lang, base = 'https://fikconciergerie.com') => `${base}/partage/${form.carId}?${simQuery(form, lang)}`;

/** Lit un lien reçu. Tout ce qui n'est pas prévu est ignoré. */
export function readSim(q) {
  const carId = one(q.car), from = one(q.from), to = one(q.to), place = (v) => (one(v) === 'aeroport' ? 'aeroport' : 'agence');
  const ages = one(q.bebe).split('-').filter((a) => a !== '' && CHILD_AGES.includes(Number(a))).slice(0, 3), ok = realDay(from) && realDay(to) && to > from;
  return { carId: UUID.test(carId) ? carId : '', startDate: ok ? from : '', endDate: ok ? to : '', pickup: place(q.prise), dropoff: place(q.retour), babySeat: ages.length > 0, babyAges: ages.length ? ages : [''] };
}
