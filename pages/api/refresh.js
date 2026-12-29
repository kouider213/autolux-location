// 27/12 : une annonce ajoutée, changée ou vendue (app, Telegram, admin) → les pages concernées sont refaites tout de suite,
// au lieu d'attendre 30 secondes ET une première visite. Réservé à l'admin et à Dzaryx.
// 28/12 : toutes les pages qui montrent des voitures (location, aéroport, SUV, 9 places, arabe, anglais, villes), avis, blog et réglages.
import { requireAdmin } from '../../lib/adminAuth';
import { record } from '../../lib/siteHistory';
import { getRules } from '../../lib/rules';
import { cityHref } from '../../lib/agencies';
import { CAR_TYPES, typeHref } from '../../lib/carTypes';
import { IMPORT_PAGES } from '../../lib/importPages';
import { getPublishedPosts } from '../../lib/blog';

const RENT = ['/location-voiture-oran', '/location-voiture-aeroport-oran', '/location-voiture-ramadan-aid-oran', '/ar/kira-sayarat-wahran', '/en/car-rental-oran', '/ar/kira-sayarat-matar-wahran', '/en/car-rental-oran-airport'];
const cars = async () => ['/', '/cars', '/reservation', ...RENT, ...CAR_TYPES.map(typeHref), ...((await getRules()).agencies?.list || []).map(cityHref)];
const PAGES = {
  sale: () => ['/vente-voitures', '/'], property: () => ['/immo', '/'], pack: () => ['/packs', '/'], car: cars, review: () => ['/reviews', '/'],
  blog: async () => ['/blog', ...((await getPublishedPosts()) || []).map((p) => `/blog/${p.slug}`)],
  // 29/12 : adresse, numéro, conditions : TOUTES les pages les montrent (bas de page, fiche Google)
  settings: async () => [...(await cars()), ...((await getPublishedPosts()) || []).map((p) => `/blog/${p.slug}`), '/conditions', '/cgv', '/vente-voitures', '/immo', '/packs', '/reviews', '/blog', '/faq', '/contact', '/a-propos', '/mentions-legales', '/confidentialite', '/proprietaires', '/entreprises', '/commande-vehicule', '/conciergerie-oran', '/immobilier-oran', '/vente-voiture-oran', '/vente-voiture-occasion-oran', '/mes-reservations', '/favoris', '/comparer', ...IMPORT_PAGES.flatMap((p) => [p.fr, p.ar, p.en]).filter((x) => typeof x === 'string' && x.startsWith('/'))],
};

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST' });
  if (!(await requireAdmin(req, res))) return undefined;
  const kind = req.body?.kind;
  if (!Object.hasOwn(PAGES, kind || '')) return res.status(400).json({ error: 'kind' });
  await record(kind, req.headers['x-internal-token'] ? 'Dzaryx' : 'Admin').catch(() => {});   // corbeille et historique
  const pages = [...new Set(await PAGES[kind]())];
  const done = await Promise.all(pages.map((p) => res.revalidate(p).then(() => p).catch(() => null)));
  return res.status(200).json({ ok: done.every(Boolean), pages: done.filter(Boolean) });
}
