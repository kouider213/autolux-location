import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import { supabase } from './db';
import { useLang } from './i18n';
import { phoneShow } from './agencies';
import { es } from './es';

// Valeurs par défaut — utilisées tant que l'admin n'a rien changé
export const DEFAULT_SETTINGS = {
  whatsapp:      '32466311469',
  whatsapp2:     '',
  whatsapp3:     '',
  logo_url:      '',
  email:         'contact@fikconciergerie.com',
  email2:        'fikconciergerie@gmail.com',   // 2e email, rangé dans content.email2 (pas de colonne)
  phone:         '',
  address:       'Rue Derbouz Draoua Houari, Hay Badr, Oran 31300, Algérie',
  maps_url:      'https://maps.google.com/maps?q=Rue+Derbouz+Draoua+Houari+Oran',
  instagram:     '',
  tiktok:        '',
  facebook:      '',
  acompte_pct:   50,
  stat_clients:     '',
  stat_satisfaction: '',
  hero_title:    '',
  hero_subtitle: '',
  hero_media_url: '',
  announcement:  '',
  chatbot_enabled: true,
  content: {},   // overrides de contenu éditables (voir lib/content.js)
  // Mode "disponibilité à confirmer" : ON par défaut (safe) tant que les vraies
  // dispos voitures ne sont pas connues. Les cartes affichent "Sur demande" et
  // le bouton devient "Vérifier la disponibilité" (WhatsApp) au lieu de Réserver.
  // Passer à false (admin) quand les dispos réelles sont gérées (août).
  availability_mode: true,
};

// « Houari » fait partie du nom de la rue (rue Derbouz Draoua Houari) : jamais de virgule avant, sinon
// on croit à un quartier « Houari ». Corrige aussi une adresse saisie ainsi dans l'admin.
export function fixAddress(s) {
  if (typeof s?.address === 'string') s.address = s.address.replace(/Draoua\s*,\s*Houari/i, 'Draoua Houari');
  // 26/12 : adresse changée mais ancien lien Google Maps → le plan suit la nouvelle adresse
  if (s?.address && !/Derbouz/i.test(s.address) && /Derbouz/i.test(s.maps_url || '')) s.maps_url = `https://maps.google.com/maps?q=${encodeURIComponent(s.address)}`;
  return s;
}

/** Adresse affichée : le pays dans la langue du visiteur (la rue ne se traduit pas). */
export const showAddress = (a, lang) => String(a || '').replace(/Alg[ée]rie\s*$/, { en: 'Algeria', es: 'Argelia', ar: 'الجزائر' }[lang] || 'Algérie');

// Fetch settings (client ou server). Retourne defaults si erreur/vide.
export async function getSettings() {
  try {
    if (!supabase) return DEFAULT_SETTINGS;
    const { data } = await supabase.from('site_settings').select('*').eq('id', 1).single();
    const s = fixAddress({ ...DEFAULT_SETTINGS, ...(data || {}) });
    if (typeof s.content?.email2 === 'string') s.email2 = s.content.email2.trim();
    // 06/12 : fiche « Ma société » (rangée par Dzaryx dans content.company) — un numéro ajouté apparaît partout sur le site
    s.company = (s.content?.company && typeof s.content.company === 'object') ? s.content.company : {};
    s.rc = (s.company.rc || s.content?.rc || '').trim();
    s.nif = (s.company.nif || s.content?.nif || '').trim();
    s.phones = cleanPhones(s);
    return s;
  } catch {
    return DEFAULT_SETTINGS;
  }
}

// 28/12 : menu, bas de page, bulle… lisaient chacun les réglages (6 fois la même demande par page) → une seule, partagée 1 min. Une panne n'est pas gardée.
let shared = null, sharedAt = 0;
function sharedSettings() {
  if (!shared || Date.now() - sharedAt > 60000) {
    sharedAt = Date.now();
    shared = getSettings().then((s) => { if (s === DEFAULT_SETTINGS) shared = null; return s; });
  }
  return shared;
}

// Hook client : lit les paramètres du site (numéro WhatsApp, contact...).
// Renvoie toujours un objet utilisable (defaults tant que la DB ne répond pas).
export function useSettings() {
  const [loaded, setSettings] = useState(DEFAULT_SETTINGS);
  useEffect(() => { sharedSettings().then(setSettings); }, []);
  // Page d'une autre ville : son adresse, son plan et son WhatsApp (le numéro de FIK si elle n'en a pas)
  const { agency, rules } = useLang();
  // Avant la réponse de la base : l'adresse déjà connue par la page, pas l'ancienne du code (elle clignotait)
  const home = loaded === DEFAULT_SETTINGS ? rules?.home : null;
  const settings = home ? fixAddress({ ...loaded, ...home }) : loaded;
  const service = serviceOf(useRouter()?.pathname);
  const main = settings.whatsapp;
  if (agency) return { ...settings, main_whatsapp: agency.whatsapp || main, phones: [], address: agency.address, maps_url: agency.maps_url || `https://maps.google.com/maps?q=${encodeURIComponent(agency.address)}`, whatsapp: agency.whatsapp || settings.whatsapp, phone: agency.phone ? phoneShow(agency.phone) : '', ...(agency.email ? { email: agency.email, email2: '' } : {}) };
  // 26/12 : une page de service (vente, importation…) ouvre le WhatsApp de ce service s'il y en a un
  const own = service && settings.phones?.find((p) => p.service === service && p.wa);
  return { ...settings, main_whatsapp: main, ...(own ? { whatsapp: own.number } : {}) };
}

// 26/12 : plusieurs numéros (Dzaryx › Ma société › Autres numéros) : content.phones, plus les deux anciennes cases de l'admin.
export const SERVICES = ['general', 'location', 'vente', 'import', 'immo', 'entreprise'];
export function cleanPhones(s) {
  const raw = [...(Array.isArray(s?.content?.phones) ? s.content.phones : []), ...[s?.whatsapp2, s?.whatsapp3].filter(Boolean).map((n) => ({ number: n, wa: true }))];
  const seen = new Set([String(s?.whatsapp || '').replace(/\D/g, '')]);
  return raw.map((p) => ({ label: String(p?.label || '').trim(), number: String(p?.number || '').replace(/\D/g, ''), wa: p?.wa !== false, call: p?.call === true, service: SERVICES.includes(p?.service) ? p.service : 'general' }))
    .filter((p) => p.number.length >= 8 && !seen.has(p.number) && seen.add(p.number));
}
/** Service d'une page du site (null = pas de service : le numéro principal). */
export function serviceOf(path = '') {
  if (/^\/(cars|reservation|location-|suivi\/)/.test(path)) return 'location';
  if (/^\/(vente-|voiture-occasion)/.test(path)) return 'vente';
  if (/^\/(importation-|commande-vehicule|suivi-import|dedouanement-|voiture-(moins|ccr)|ar\/istirad\/|en\/import\/)/.test(path)) return 'import';
  if (/^\/(immo|proprietaires)/.test(path)) return 'immo';
  return /^\/entreprises/.test(path) ? 'entreprise' : null;
}
const SERVICE_NAME = {
  general: ['Nous joindre', 'للتواصل', 'Contact'], location: ['Location de voiture', 'كراء السيارات', 'Car rental'], vente: ['Vente de véhicules', 'بيع السيارات', 'Car sales'],
  import: ['Importation', 'الاستيراد', 'Vehicle import'], immo: ['Immobilier', 'العقارات', 'Real estate'], entreprise: ['Entreprises', 'الشركات', 'Business'],
};
export function phoneLabel(p, lang) {
  const n = SERVICE_NAME[p.service] || SERVICE_NAME.general;
  return p.label || (lang === 'ar' ? n[1] : lang === 'en' ? n[2] : es(lang, n[0]));
}

// Numéro algérien saisi dans l'admin (« Numéro algérien ») : affichage + lien tel:. null si vide.
export function phoneInfo(settings) {
  const raw = (settings?.phone || '').trim();
  const digits = raw.replace(/[^\d+]/g, '');
  if (digits.replace(/\D/g, '').length < 6) return null;
  const tel = digits.startsWith('+') ? digits : digits.startsWith('00') ? '+' + digits.slice(2) : digits.startsWith('0') ? '+213' + digits.slice(1) : '+' + digits;
  return { display: raw, tel };
}

// « RC … · NIF … » (admin › Paramètres) — '' si rien n'est saisi.
const FORME = { auto_entrepreneur: 'Auto-entrepreneur', eurl: 'EURL', sarl: 'SARL', snc: 'SNC', spa: 'SPA' };
export function legalIds(settings) {
  const c = settings?.company || {};
  const raison = (c.raison || '').trim();
  const forme = FORME[c.status] && !raison.toUpperCase().includes(FORME[c.status].toUpperCase()) ? FORME[c.status] : '';
  return [
    forme, ['eurl', 'sarl', 'spa'].includes(c.status) && c.capital && `capital ${String(c.capital).trim()}`,
    settings?.rc && `RC ${settings.rc}`, settings?.nif && `NIF ${settings.nif}`,
    c.nis && `NIS ${String(c.nis).trim()}`, c.ai && `AI ${String(c.ai).trim()}`, c.carteAE && `Carte AE ${String(c.carteAE).trim()}`,
  ].filter(Boolean).join(' · ');
}
// Nom affiché (raison sociale si elle existe, sinon l'enseigne)
export function companyName(settings) {
  const c = settings?.company || {};
  return (c.raison || c.nomCommercial || 'Fik Conciergerie').trim();
}

// Emails affichés sur le site (principal puis 2e), sans vide ni doublon.
export function siteEmails(settings) {
  return [...new Set([settings?.email, settings?.email2].map(e => (e || '').trim()).filter(Boolean))];
}

// Numéro WhatsApp principal nettoyé (chiffres uniquement) pour wa.me.
export function waNumber(settings) {
  const n = (settings?.whatsapp || DEFAULT_SETTINGS.whatsapp || '').replace(/\D/g, '');
  return n || DEFAULT_SETTINGS.whatsapp;
}

// Construit un lien wa.me complet à partir des settings + texte optionnel.
export function waLink(settings, text) {
  const base = `https://wa.me/${waNumber(settings)}`;
  return text ? `${base}?text=${encodeURIComponent(text)}` : base;
}
