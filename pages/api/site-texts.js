// 28/12 : tous les textes du site depuis Dzaryx (« change le titre de la page location »), même stockage que l'admin
// (« Textes du site » → content.i18n, « Contenu du site » → content.<clé>). Les autres langues sont écrites toutes seules.
import { requireAdmin } from '../../lib/adminAuth';
import { supabaseAdmin } from '../../lib/supabase';
import { FR_TEXTS } from '../../lib/i18n';
import ar from '../../lib/dict-ar';
import en from '../../lib/dict-en';
import { CONTENT_FIELDS } from '../../lib/content';
import { translateSmart } from '../../lib/groqTranslate';
import INDEX from '../../lib/textIndex.json';
import { createHash } from 'node:crypto';

const norm = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[\u2019]/g, "'").toLowerCase().replace(/\s+/g, ' ').trim();
const FIELDS = CONTENT_FIELDS.flatMap((g) => g.items.map((f) => ({ ...f, group: g.group })));

// 29/12 : tout le reste — chaque phrase et chaque photo écrite dans les pages (scripts/gen-texts.mjs) → content.tx (lib/tx.js)
const txKey = (fr) => `tx:${createHash('sha1').update(fr).digest('hex').slice(0, 10)}`;
const KNOWN = new Set(Object.values(FR_TEXTS));
const PAGES = INDEX.filter((x) => x.img || !KNOWN.has(x.fr)).map((x) => ({ ...x, key: txKey(x.fr) }));
const PAGE_OF = new Map(PAGES.map((x) => [x.key, x]));
/** Nom de la page, dit simplement (avant : « SeoLanding »). */
const NAMES = { index: 'accueil', SeoLanding: 'pages location (villes, types)', carDescribe: 'descriptions des voitures', email: 'mails aux clients', importPages: 'pages importation', carTypes: 'pages par type de voiture', ogPages: 'images de partage', 'api/og': 'image de partage', 'llms.txt': 'fiche lue par les IA', clientSpace: 'espace client', voucher: 'bon de réservation', equipList: 'options', vehicleKinds: 'types de véhicules', cgv: 'conditions générales', 'a-propos': 'qui sommes-nous', _app: 'toutes les pages (Google)', _document: 'fiche Google', Footer: 'bas de page', Navbar: 'menu', 404: 'page introuvable', StayBooking: 'réservation d’un logement', StayCalendar: 'calendrier d’un logement', CarFinder: 'recherche de voiture', DateBar: 'choix des dates', DateFields: 'choix des dates', ImportPro: 'pages importation', ImportTools: 'outils importation', ImportModels: 'pages importation', ImportLanding: 'pages importation', TripPrice: 'calcul du prix', InspectionTool: 'photos départ et retour', LeadCapture: 'demande de rappel', StartDossier: 'ouverture d’un dossier', PWAInstall: 'installer le site', HomeChoices: 'accueil', NewsletterSignup: 'newsletter', LegalPage: 'pages légales', SimilarListings: 'annonces similaires', ShareButtons: 'partage', Analytics: 'statistiques', Cities: 'villes', CityChips: 'villes', FavButton: 'favoris', FloatingWhatsApp: 'bouton WhatsApp', TranslateToFr: 'traduction', Equipment: 'options', AnnouncementBanner: 'bandeau d’annonce', AltPrice: 'double prix' };
const pageName = (p) => NAMES[p] || NAMES[p.split('/').pop()] || (/^ar\//.test(p) ? 'pages en arabe' : /^en\//.test(p) ? 'pages en anglais' : p.replace(/\/\[.*?\]/g, ' (fiche)').replace(/([a-z])([A-Z])/g, '$1 $2').replace(/[-/]/g, ' ').toLowerCase());
/** Texte actuel de chaque clé (celui que voit le visiteur), avec l'origine. */
function rows(content) {
  const ov = content?.i18n || {};
  return [
    ...Object.keys(FR_TEXTS).map((key) => ({ key, where: key.split('.')[0], fr: ov[key]?.fr || FR_TEXTS[key], ar: ov[key]?.ar || ar[key] || '', en: ov[key]?.en || en[key] || '', origin: FR_TEXTS[key], changed: !!ov[key] })),
    ...FIELDS.map((f) => { const o = content?.[f.key]; return f.type === 'image' ? { key: f.key, where: f.group, image: true, label: f.label, fr: typeof o === 'string' ? o : '', changed: !!o } : { key: f.key, where: f.group, label: f.label, fr: o?.fr || f.def || '', ar: o?.ar || '', en: o?.en || '', origin: f.def || '', changed: !!o?.fr }; }),
    ...PAGES.map((x) => { const o = content?.tx?.[x.key]?.to; return { key: x.key, where: x.p.slice(0, 4).map(pageName).join(', ') + (x.p.length > 4 ? ` et ${x.p.length - 4} autres pages` : ''), fr: o?.fr || x.fr, ar: o?.ar || x.ar || '', en: o?.en || x.en || '', origin: x.fr, changed: !!o, page: true, ...(x.img ? { image: true, label: 'photo' } : {}) }; }),
  ];
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST' });
  if (!(await requireAdmin(req, res))) return undefined;
  const db = supabaseAdmin();
  if (!db) return res.status(503).json({ error: 'base non configurée' });
  const read = async () => { const { data, error } = await db.from('site_settings').select('content').eq('id', 1).single(); if (error) throw new Error(error.message); return data.content || {}; };
  const b = req.body || {};
  try {
    let content = await read();
    if (b.q !== undefined) {
      const q = norm(b.q), words = q.split(' ').filter((w) => w.length > 2), all = rows(content);
      const score = (r) => { const t = norm(`${r.fr} ${r.origin || ''} ${r.label || ''} ${r.where} ${r.key} ${r.en}`) + ' ' + r.ar; return norm(r.fr) === q ? 100 : t.includes(q) ? 50 : words.length ? (words.filter((w) => t.includes(w)).length / words.length) * 20 : 0; };
      const hits = all.map((r) => [score(r), r]).filter(([s]) => s >= 10).sort((x, y) => y[0] - x[0]).slice(0, 12).map(([, r]) => r);
      return res.status(200).json({ hits, changed: all.filter((r) => r.changed).length });
    }
    const key = String(b.key || ''), field = FIELDS.find((f) => f.key === key), inDict = Object.hasOwn(FR_TEXTS, key), inPage = PAGE_OF.get(key) || (content.tx?.[key] && { fr: content.tx[key].from.fr, ...content.tx[key].from, img: content.tx[key].img, l: content.tx[key].l });
    if (!field && !inDict && !inPage) return res.status(404).json({ error: 'texte inconnu' });
    const before = rows(content).find((r) => r.key === key)?.fr || content.tx?.[key]?.to?.fr || inPage?.fr;
    let value = null, missing = [];
    if (!b.reset) {
      const fr = String(b.fr || '').trim();
      if (!fr || fr.length > 3000) return res.status(400).json({ error: 'texte vide ou trop long' });
      if (inPage?.l) {   // page arabe ou anglaise : sa phrase est rangée dans SA langue, traduite s'il l'a donnée en français
        const l = inPage.l, own = String(b[l] || '').trim(), ready = own || (l === 'ar' && /[\u0600-\u06ff]/.test(fr) ? fr : ''), out = ready || String((await translateSmart([fr], l))?.[0] || '').trim();
        if (!out || (!ready && out === fr && l === 'ar')) return res.status(503).json({ error: 'traduction impossible pour le moment : donne le texte dans la langue de la page' });
        if (!ready && out === fr) missing.push(l);
        value = { fr: out };
      } else if (field?.type === 'image' || inPage?.img) { if (!/^https:\/\//.test(fr)) return res.status(400).json({ error: 'adresse de photo attendue' }); value = fr; }
      else {
        value = { fr };
        await Promise.all(['ar', 'en', 'es'].map(async (l) => {
          const own = String(b[l] || '').trim(), out = own || String((await translateSmart([fr], l))?.[0] || '').trim();
          // Rendu tel quel = traducteur saturé (sauf un mot identique) : on ne range pas du français dans une autre langue
          if (own || (out && (out !== fr || (l !== 'ar' && !/\s/.test(fr))))) value[l] = out; else missing.push(l);
        }));
      }
    }
    content = await read();   // relu juste avant d'écrire : la traduction a pris du temps
    if (inDict) { const i18n = { ...(content.i18n || {}) }; if (value) i18n[key] = value; else delete i18n[key]; content = { ...content, i18n }; }
    else if (inPage) { const tx = { ...(content.tx || {}) }; if (value) tx[key] = inPage.img ? { img: true, from: { fr: inPage.fr }, to: { fr: value } } : { ...(inPage.l ? { l: inPage.l } : {}), from: { fr: inPage.fr, ...(inPage.ar ? { ar: inPage.ar } : {}), ...(inPage.en ? { en: inPage.en } : {}) }, to: value }; else delete tx[key]; content = { ...content, tx }; }
    else { content = { ...content }; if (value) content[key] = value; else delete content[key]; }
    const { error } = await db.from('site_settings').update({ content }).eq('id', 1);
    if (error) throw new Error(error.message);
    return res.status(200).json({ ok: true, key, before, value: value || rows(content).find((r) => r.key === key)?.fr || inPage?.fr, missing });
  } catch (e) { return res.status(500).json({ error: e.message }); }
}
