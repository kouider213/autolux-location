// Statistiques de l'admin : les vraies personnes seulement, même tri que le bilan de Dzaryx (ni robots, ni nous).
const sid = (v) => v.session_id || v.ip_hash || v.created_at;
const dayOf = (iso) => new Date(iso).toLocaleDateString('en-CA', { timeZone: 'Africa/Algiers' });
export { dayOf };
export function humanViews(rows) {
  const days = {};
  for (const v of rows) (days[dayOf(v.created_at)] ||= []).push(v);
  return Object.values(days).flatMap((l) => {
    const ours = new Set(l.filter((v) => v.visitor === 'nous' && v.ip_hash).map((v) => v.ip_hash));
    const human = l.filter((v) => v.visitor === 'visiteur' && !(v.ip_hash && ours.has(v.ip_hash)));
    // le site signale un vrai geste (défilement, toucher) ; ce jour-là, seules ces visites comptent
    const real = new Set(human.filter((v) => v.page === '#event:engaged').map(sid));
    return human.filter((v) => !String(v.page || '').startsWith('#') && (!real.size || real.has(sid(v))));
  });
}
const NAMES = { '/': 'Accueil', '/cars': 'Voitures à louer', '/reservation': 'Réservation', '/vente-voitures': 'Voitures à vendre', '/immo': 'Immobilier', '/packs': 'Packs séjour', '/contact': 'Contact', '/faq': 'Questions fréquentes', '/conditions': 'Conditions', '/reviews': 'Avis', '/proprietaires': 'Propriétaires', '/entreprises': 'Entreprises', '/commande-vehicule': 'Demande d\'importation', '/importation-voiture-algerie': 'Importation', '/mes-reservations': 'Mes réservations', '/a-propos': 'À propos', '/blog': 'Blog' };
/** « /cars/3f2a… » → « Voiture : Creta » */
export function pageName(page, cars = {}) {
  const p = String(page || '/').split(/[?#]/)[0].replace(/(.)\/$/, '$1') || '/';
  const id = p.match(/^\/cars\/([^/]+)/)?.[1];
  if (id) return `Voiture : ${cars[id] || 'fiche'}`;
  return NAMES[p] || p.replace(/^\//, '').replace(/-/g, ' ');
}
/** Toutes les lignes (la base en donne 1000 à la fois). */
export async function allRows(query) {
  const out = [];
  for (let i = 0; i < 20; i++) {
    const { data, error } = await query().range(i * 1000, i * 1000 + 999);
    if (error) throw error;
    out.push(...(data || []));
    if ((data || []).length < 1000) break;
  }
  return out;
}
