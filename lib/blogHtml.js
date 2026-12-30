// 30/12 : le texte d'un article découpé en blocs (titre, paragraphe, liste, photo, encadré, tableau, question) pour le sommaire,
// les photos en bonne taille, les questions repliables et la traduction bloc par bloc.
import { thumb } from './img';

const TAGS = 'h2|h3|p|ul|ol|blockquote|figure|table';
const plain = (h) => String(h || '').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&[a-z]+;/g, ' ').replace(/\s+/g, ' ').trim();
const esc = (s) => s.replace(/&(?!\w+;)/g, '&amp;').replace(/</g, '&lt;');
const bold = (s) => s.replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>');

/** Ancien article écrit en texte simple (**titre**) → HTML. */
const toHtml = (body) => (new RegExp(`</?(?:${TAGS}|li|strong|em|br)\\b`, 'i').test(body) ? bold(body)
  : body.split(/\n{2,}/).filter((x) => x.trim()).map((p) => { const h = /^\s*\*\*([^*\n]+)\*\*\s*$/.exec(p); return h ? `<h2>${esc(h[1])}</h2>` : `<p>${bold(esc(p.trim())).replace(/\n/g, '<br>')}</p>`; }).join(''));

export function blocksOf(body) {
  const src = toHtml(String(body || '')), re = new RegExp(`<(${TAGS})\\b[^>]*>[\\s\\S]*?</\\1>`, 'gi'), out = [];
  let at = 0, m;
  const loose = (s) => { const t = s.trim(); if (plain(t)) out.push(/^<p\b/i.test(t) ? `${t}</p>` : `<p>${t}</p>`); };   // bout de texte hors balise ou balise jamais fermée
  while ((m = re.exec(src))) { loose(src.slice(at, m.index)); out.push(m[0].trim()); at = m.index + m[0].length; }
  loose(src.slice(at));
  return out;
}
export const minutesOf = (body) => Math.max(1, Math.round(plain(body).split(' ').length / 200));
const FAQ = /question|أسئلة/i;
/** Questions et réponses de l'article (pour Google) : les <h3> qui suivent le titre « Questions fréquentes ». */
export function faqOf(blocks) {
  const out = []; let on = false;
  for (const b of blocks) {
    if (/^<h2/i.test(b)) on = FAQ.test(plain(b));
    else if (on && /^<h3/i.test(b)) out.push({ q: plain(b), a: '' });
    else if (on && out.length) out[out.length - 1].a += `${out[out.length - 1].a ? ' ' : ''}${plain(b)}`;
  }
  return out.filter((x) => x.a);
}
/** fr = blocs d'origine, shown = blocs traduits (même longueur). */
export function partsOf(fr, shown, skip = -1) {
  const parts = []; let faq = false, n = 0;
  fr.forEach((b, i) => {
    if (i === skip) return;
    const x = shown[i] || b;
    if (/^<h2/i.test(b)) { faq = FAQ.test(plain(b)); parts.push({ k: 'h2', id: `partie-${++n}`, text: nb(plain(x)) }); }
    else if (faq && /^<h3/i.test(b)) parts.push({ k: 'faq', q: nb(plain(x)), a: [] });
    else if (faq && parts[parts.length - 1]?.k === 'faq') parts[parts.length - 1].a.push(media(x));
    else parts.push({ k: 'html', html: media(x) });
  });
  return parts;
}
/** « Pourquoi ? » : le signe ne part jamais seul à la ligne. */
export const nb = (s) => s.replace(/ ([?!:;»%€])/g, '\u00a0$1').replace(/« /g, '«\u00a0');
/** Photo d'en-tête déjà dans le texte : montrée une seule fois, avec sa légende (et l'auteur de la photo) sous l'en-tête. */
export const coverAt = (blocks, cover) => (cover ? blocks.findIndex((b) => /^<figure/i.test(b) && b.includes(cover)) : -1);
export const captionOf = (h) => media((/<figcaption[^>]*>([\s\S]*?)<\/figcaption>/i.exec(h || '') || [])[1] || '');
const media = (h) => nb(h)
  .replace(/<img\b[^>]*>/gi, (t) => { const g = (a) => new RegExp(`\\b${a}="([^"]*)"`, 'i').exec(t)?.[1] || '', s = g('src');
    if (!/^(https:\/\/|\/)/.test(s)) return '';
    return `<img src="${thumb(s, 1000)}" alt="${g('alt')}"${g('width') && g('height') ? ` width="${g('width')}" height="${g('height')}"` : ''} loading="lazy" decoding="async">`; })
  .replace(/<table\b[\s\S]*?<\/table>/gi, (t) => `<div class="blog-table">${t}</div>`)
  .replace(/<a\s+href="(https?:\/\/(?!fikconciergerie\.com)[^"]+)"[^>]*>/gi, '<a href="$1" target="_blank" rel="noopener noreferrer nofollow">');
/** Une traduction qui a perdu une balise n'est pas affichée : ce bloc reste en français. */
const count = (h) => (h.match(/<\/?[a-z][^>]*>/gi) || []).length;
export const sameShape = (a, b) => count(a) === count(b);

const KINDS = [['import', /import|ccr|d[ée]douan|retour d[ée]finitif/i], ['immo', /immobilier|appartement|logement/i], ['achat', /acheter|occasion|vendre/i], ['visiter', /visiter|plage|tlemcen|itin[ée]raire|escapade/i]];
export const KIND_NAMES = { louer: { fr: 'Louer', ar: 'الكراء', en: 'Renting', es: 'Alquilar' }, visiter: { fr: 'Visiter', ar: 'زيارة', en: 'Visiting', es: 'Visitar' }, import: { fr: 'Importer', ar: 'الاستيراد', en: 'Importing', es: 'Importar' }, achat: { fr: 'Acheter', ar: 'الشراء', en: 'Buying', es: 'Comprar' }, immo: { fr: 'Immobilier', ar: 'العقارات', en: 'Real estate', es: 'Inmobiliaria' } };
export const kindOf = (p) => (KINDS.find(([, re]) => re.test(p.title_fr || p.title_ar || '')) || ['louer'])[0];
/** Où envoyer le lecteur à la fin : la page qui correspond au sujet. */
export const KIND_LINK = { louer: '/cars', visiter: '/cars', import: '/importation-voiture-algerie', achat: '/vente-voitures', immo: '/immo' };
export const W = {
  min: { fr: 'min de lecture', ar: 'دقائق قراءة', en: 'min read', es: 'min de lectura' }, toc: { fr: 'Dans cet article', ar: 'في هذا المقال', en: 'In this article', es: 'En este artículo' },
  more: { fr: 'À lire ensuite', ar: 'اقرأ أيضاً', en: 'Read next', es: 'Para seguir leyendo' }, all: { fr: 'Tous', ar: 'الكل', en: 'All', es: 'Todos' }, upd: { fr: 'Mis à jour le', ar: 'تم التحديث في', en: 'Updated', es: 'Actualizado el' },
  go: { louer: { fr: 'Voir nos voitures', ar: 'شاهد سياراتنا', en: 'See our cars', es: 'Ver nuestros coches' }, visiter: { fr: 'Voir nos voitures', ar: 'شاهد سياراتنا', en: 'See our cars', es: 'Ver nuestros coches' }, import: { fr: 'Importer une voiture', ar: 'استيراد سيارة', en: 'Import a car', es: 'Importar un coche' }, achat: { fr: 'Voitures à vendre', ar: 'سيارات للبيع', en: 'Cars for sale', es: 'Coches en venta' }, immo: { fr: 'Voir les logements', ar: 'شاهد المساكن', en: 'See the homes', es: 'Ver los alojamientos' } },
};
export const say = (o, lang) => o[lang] || o.fr;
export const dateOf = (d, lang) => new Date(d).toLocaleDateString({ ar: 'ar-DZ', en: 'en-GB', es: 'es-ES' }[lang] || 'fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
