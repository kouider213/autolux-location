// 27/12 : ce que toutes les pages d'annonces (voitures à vendre, immobilier, accueil, favoris) partagent.
// Colonnes PUBLIQUES seulement : jamais les notes internes, le locataire ni le loyer interne dans le code de la page.
export const PUBLIC_PROP = 'id, title, type, transaction, status, price, price_type, currency, city, district, address, surface, rooms, bedrooms, bathrooms, floor, description, conditions, featured, image_url, deposit, min_duration, charges_included, charges_amount, equipment, created_at';
export const PUBLIC_SALE = 'id, brand, model, year, mileage, fuel, transmission, price, currency, city, description, equipment, condition, status, featured, image_url, created_at';

export const key = (s) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();

// L'app, Telegram et l'admin n'écrivent pas les statuts pareil (« loué », « réservée », « en_travaux ») : une seule lecture ici.
const STATUS = { libre: 'disponible', louee: 'loue', vendue: 'vendu', reservee: 'reserve', bientot: 'coming_soon', en_travaux: 'coming_soon', travaux: 'coming_soon' };
export const statusOf = (x) => { const k = key(x?.status) || 'disponible'; return STATUS[k] || k; };
export const isOpen = (x) => statusOf(x) === 'disponible';
export const isGone = (x) => ['vendu', 'loue'].includes(statusOf(x));

export const curSym = (c) => (c === 'EUR' ? '€' : 'DA');
export const money = (n, c) => `${Number(n).toLocaleString('fr-FR').replace(/\u202f/g, '\u00a0')}\u00a0${curSym(c)}`;
export const isVideo = (u) => typeof u === 'string' && /\.(mp4|webm|mov|m4v)(\?|$)/i.test(u);
/** Toutes les photos, la principale en premier (choisie dans l'app), sans doublon. */
export function photosOf(rows, main) {
  const l = (rows || []).slice().sort((a, b) => a.position - b.position).map((p) => p.url).filter(Boolean);
  return [...new Set(main ? [main, ...l] : l)];
}
export const coverOf = (rows, main) => photosOf(rows, main).find((u) => !isVideo(u)) || null;
export const vehName = (v) => (key(v.model).startsWith(`${key(v.brand)} `) ? v.model : `${v.brand} ${v.model}`);

const TYPES = {
  appartement: ['Appartement', 'شقة', 'Apartment', 'Piso'], villa: ['Villa', 'فيلا', 'Villa', 'Villa'], maison: ['Maison', 'منزل', 'House', 'Casa'],
  studio: ['Studio', 'ستوديو', 'Studio', 'Estudio'], local: ['Local', 'محل', 'Commercial unit', 'Local'], commercial: ['Local', 'محل', 'Commercial unit', 'Local'],
  terrain: ['Terrain', 'قطعة أرض', 'Land', 'Terreno'], bureau: ['Bureau', 'مكتب', 'Office', 'Oficina'], duplex: ['Duplex', 'دوبلكس', 'Duplex', 'Dúplex'],
};
const pick = (t, lang) => t[{ ar: 1, en: 2, es: 3 }[lang] || 0];
export const typeKey = (s) => key(s).replace(/^local commercial$/, 'local');
export function typeLabel(s, lang) { const t = TYPES[typeKey(s)]; return t ? pick(t, lang) : String(s || ''); }

const CITIES = { oran: ['Oran', 'وهران', 'Oran', 'Orán'], alger: ['Alger', 'الجزائر العاصمة', 'Algiers', 'Argel'], mostaganem: ['Mostaganem', 'مستغانم', 'Mostaganem', 'Mostaganem'], tlemcen: ['Tlemcen', 'تلمسان', 'Tlemcen', 'Tremecén'], constantine: ['Constantine', 'قسنطينة', 'Constantine', 'Constantina'], annaba: ['Annaba', 'عنابة', 'Annaba', 'Annaba'] };
export function cityLabel(s, lang) { const c = CITIES[key(s)]; return c ? pick(c, lang) : String(s || ''); }

export function floorLabel(n, lang) {
  const f = Number(n);
  if (!Number.isFinite(f)) return String(n);
  if (f === 0) return pick(['Rez-de-chaussée', 'الطابق الأرضي', 'Ground floor', 'Planta baja'], lang);
  if (lang === 'ar') return `الطابق ${f}`;
  if (lang === 'en') return `${f}${f % 100 > 10 && f % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][f % 10] || 'th'}`;
  if (lang === 'es') return `${f}.º`;
  return f === 1 ? '1er' : `${f}e`;
}
/** En avant d'abord, puis les disponibles, les vendus / loués toujours à la fin. */
export const rankOpen = (a, b) => Number(isGone(a)) - Number(isGone(b));
/** Annonces proches, ouvertes, de la plus ressemblante à la moins. */
export function similar(list, me, score) {
  return (list || []).filter((x) => x.id !== me.id && !isGone(x)).map((x) => [score(x), x]).sort((a, b) => b[0] - a[0]).slice(0, 3).map((x) => x[1]);
}
