import { supabase } from '../lib/db';
import { carHref } from '../lib/carUrl';
import { cityHref, visibleCars } from '../lib/agencies';
import { typeHref, typesFor } from '../lib/carTypes';
import { LANG_PAGES, altsFor } from '../lib/langPages';
import { getRules } from '../lib/rules';

const BASE = 'https://fikconciergerie.com';

function SitemapXML() { return null; }

export async function getServerSideProps({ res }) {
  const rules = await getRules(), cities = rules.agencies?.list || [];
  let carIds = [], saleIds = [], immoIds = [], blogSlugs = [], packIds = [];
  try {
    if (supabase) {
      const [cars, sale, immo, blog, packs] = await Promise.all([
        supabase.from('cars').select('id, name, category, seats, transmission, resale_price, currency').eq('available', true),
        supabase.from('vehicles_for_sale').select('id').neq('status', 'vendu'),
        supabase.from('properties').select('id').neq('status', 'vendu').neq('status', 'loue'),
        supabase.from('blog_posts').select('slug').eq('published', true),
        supabase.from('packs').select('id'),
      ]);
      carIds    = visibleCars((cars.data || []).filter(c => c.id), rules);
      saleIds   = (sale.data  || []).map(v => v.id);
      immoIds   = (immo.data  || []).map(p => p.id);
      blogSlugs = (blog.data  || []).map(b => b.slug);
      packIds   = (packs.data || []).map(p => p.id);
    }
  } catch { /* non-blocking */ }

  const staticPages = ['', '/cars', '/vente-voitures', '/immo', '/proprietaires', '/packs', '/entreprises', '/investir', '/commande-vehicule', '/reservation', '/mes-reservations', '/reviews', '/conditions', '/faq', '/blog', '/contact', '/a-propos', '/cgv', '/mentions-legales', '/confidentialite', '/conciergerie-oran', '/location-voiture-oran', '/vente-voiture-oran', '/immobilier-oran', '/location-voiture-aeroport-oran', '/location-voiture-ramadan-aid-oran', '/importation-voiture-algerie', '/voiture-moins-de-3-ans-algerie', '/dedouanement-voiture-algerie', '/importation-voiture-europe-algerie', '/quelle-voiture-importer-algerie', '/voiture-ccr-algerie', '/vente-voiture-occasion-oran'];
  const carPages    = carIds.map(c => carHref(c));
  const salePages   = saleIds.map(id => `/vente-voitures/${id}`);
  const immoPages   = immoIds.map(id => `/immo/${id}`);
  const blogPages   = blogSlugs.map(s => `/blog/${s}`);
  const packPages   = packIds.map(id => `/packs/${id}`);
  const allPages    = [...staticPages, ...LANG_PAGES.flatMap((g) => [g.ar, g.en]), ...cities.map(cityHref), ...typesFor(carIds).map(typeHref), ...carPages, ...salePages, ...immoPages, ...packPages, ...blogPages];

  const prio = (page) => {
    if (page === '') return '1.0';
    if (/-oran$|^\/(importation-|dedouanement-|voiture-)|^\/(ar|en)\/|^\/location-voiture\/|^\/location\//.test(page)) return '0.9'; // pages SEO métier
    if (/^\/(cars|vente-voitures|immo|blog)\//.test(page)) return '0.8';
    return '0.7';
  };

  // hreflang : seulement les pages qui existent vraiment en arabe / anglais (avant : la même adresse annoncée 4 fois, Google l'ignorait)
  const links = (page) => {
    const g = altsFor(page);
    return g ? [...Object.entries(g), ['x-default', g.fr]].map(([l, h]) => `    <xhtml:link rel="alternate" hreflang="${l}" href="${BASE}${h}" />\n`).join('') : '';
  };
  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${allPages.map(page => `  <url>
    <loc>${BASE}${page}</loc>
${links(page)}    <changefreq>${page === '' ? 'daily' : 'weekly'}</changefreq>
    <priority>${prio(page)}</priority>
  </url>`).join('\n')}
</urlset>`;

  res.setHeader('Content-Type', 'application/xml');
  res.setHeader('Cache-Control', 'public, max-age=3600');
  res.write(sitemap);
  res.end();

  return { props: {} };
}

export default SitemapXML;
