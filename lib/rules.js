// Conditions de location : UN SEUL réglage (18/12/2026), rangé dans site_settings.content.rules et changé depuis Dzaryx
// (PARC › Conditions de location, ou en lui disant). Le site, les messages et les contrats lisent le même.
// Les textes du site restent écrits avec la règle d'origine (35 ans, passeport conservé) et sont adaptés à l'affichage.
import { supabase } from './db';
import { ORIGIN, agencyFor, cleanCond, cleanState, condDiff, condIsOrigin, condLines, condText, extraLines, placeText, withPay } from './agencies';

export const DEFAULT_RULES = { min_age: 35, passport: true, cars: {} };

const ageOk = (v) => { const n = Math.round(Number(v)); return v != null && v !== '' && n >= 18 && n <= 80 ? n : undefined; };
// 20/12 : partners = content.partner_rules, écrit par Dzaryx = conditions des partenaires pour LEURS voitures (offre > partenaire).
// L'exception posée dans PARC (rules.cars) passe toujours avant.
// 26/12 : adresse et email changés dans Dzaryx (MA SOCIÉTÉ) → tous les textes suivent, pas seulement le pied de page. Adresse d'origine = rien ne change.
const homeOf = (s) => {
  const address = String(s?.address || '').trim(), email = String(s?.email || '').trim();
  const h = { ...(address && !/Derbouz Draoua/i.test(address) ? { address } : {}), ...(email && email !== 'contact@fikconciergerie.com' ? { email } : {}) };
  const wa = String(s?.whatsapp || '').replace(/\D/g, ''); if (wa.length >= 8 && wa !== '32466311469') h.whatsapp = wa;   // 29/12 : l'ancien numéro s'affichait une seconde, et restait pour Google
  if (s?.maps_url && h.address && !/Derbouz/i.test(s.maps_url)) h.maps_url = String(s.maps_url);
  return Object.keys(h).length ? h : null;
};
export function homeText(s, h) {
  if (!h || !s) return s;
  let t = s;
  if (h.address) {
    const A = '\u0001';   // l'adresse est posée à la fin : elle n'est jamais retouchée
    t = t
      .replace(/(?:rue|Rue) Derbouz Draoua,? Houari(?:,\s*Hay Badr)?(?:\s*\(Oran\)|,\s*Oran(?: 31300)?)?(?:,\s*(?:Alg[ée]rie|Algeria|Argelia))?/g, A)
      .replace(/شارع دربوز دراوة،? ?[حه]?وّ?اري(?:،(?: حي بدر،)? وهران(?: 31300)?،? ?(?:الجزائر)?)?/g, A)
      .replace(/(agence|agencia) de Hay Badr(?:\s*\(Oran\))?/gi, (_m, w) => `${w} ${/a$/i.test(w) ? 'de Orán' : "d'Oran"}`)
      .replace(/(agence) Hay Badr/gi, "$1 d'Oran").replace(/Hay Badr agency/g, 'Oran agency').replace(/à Hay Badr, Oran/g, 'à Oran').replace(/(وكال(?:ة|ت\S*)) (?:في |ب)?حي بدر(?:\s*\(وهران\)|، وهران)?/g, '$1 في وهران')
      .split(A).join(h.address);
  }
  return h.email ? t.split('contact@fikconciergerie.com').join(h.email) : t;
}
/** Rue pour Google (sans la ville) */
export const streetOf = (r) => (r?.home?.address || 'Rue Derbouz Draoua Houari, Hay Badr').replace(/,\s*Oran(?:\s*31\d{3})?(?:,\s*Alg[ée]rie)?\s*$/i, '');
export function cleanRules(raw, agencies, partners, contact) {
  const r = raw && typeof raw === 'object' ? raw : {};
  const cars = {}, pcond = {};
  for (const [id, c] of Object.entries(partners && typeof partners === 'object' ? partners : {})) {
    const a = ageOk(c?.min_age), p = typeof c?.passport === 'boolean' ? c.passport : undefined, k = cleanCond(c?.cond);
    if (a !== undefined || p !== undefined || Object.keys(k).length) cars[id] = { name: String(c.name || ''), ...(a !== undefined ? { min_age: a } : {}), ...(p !== undefined ? { passport: p } : {}) };
    if (Object.keys(k).length) pcond[id] = k;
  }
  for (const [id, c] of Object.entries(r.cars || {})) {
    const a = ageOk(c?.min_age), p = typeof c?.passport === 'boolean' ? c.passport : undefined, k = cleanCond(c?.cond);   // 27/12 : cond = réglé pour CETTE voiture, passe avant son partenaire
    if (Object.keys(k).length) pcond[id] = { ...pcond[id], ...k };
    if (a !== undefined || p !== undefined || Object.keys(k).length) cars[id] = { ...cars[id], name: String(c.name || cars[id]?.name || ''), ...(a !== undefined ? { min_age: a } : {}), ...(p !== undefined ? { passport: p } : {}) };
  }
  const cond = cleanCond(r.cond);   // conditions générales changées (absent = conditions d'origine)
  const st = cleanState(agencies);   // 19/12 : villes ouvertes (absent = Oran seul, rien ne change)
  const home = homeOf(contact);
  return { min_age: ageOk(r.min_age) ?? 35, passport: r.passport !== false, cars, ...(home ? { home } : {}), ...(Object.keys(cond).length ? { cond } : {}), ...(Object.keys(pcond).length ? { pcond } : {}), ...(st.list.length || st.hidden.length ? { agencies: st } : {}) };
}
export async function getRules(client = supabase) {
  // Base muette : on réessaie une fois, puis on garde les derniers réglages connus (jamais un retour aux anciennes conditions)
  for (let i = 0; i < 2; i++) {
    try {
      const { data, error } = await client.from('site_settings').select('content, address, email, whatsapp, maps_url').eq('id', 1).single();
      if (data && !error) return (last = cleanRules(data.content?.rules, data.content?.agencies, data.content?.partner_rules, data));
    } catch { /* on réessaie */ }
  }
  return last || siteRules() || DEFAULT_RULES;
}
let last = null;
// Réglages posés par _document avant l'affichage (rien tant que tout est d'origine) : même texte sur le serveur et dans le navigateur
export const siteRules = (own) => own || globalThis.__FIK_RULES || undefined;
export const minAgeFor = (r, carId) => (carId ? r.cars[carId]?.min_age ?? agencyFor(r, carId)?.min_age : undefined) ?? r.min_age;
export const passportFor = (r, carId) => (carId ? r.cars[carId]?.passport ?? agencyFor(r, carId)?.passport : undefined) ?? r.passport;
export const minAgeAny = (r) => Math.min(r.min_age, ...Object.values(r.cars).map((c) => c.min_age ?? r.min_age));
// Conditions d'une ville (caution, acompte, durée, kilomètres…). L'Algérie suit les conditions générales, un autre pays jamais.
export const condOf = (r, ag) => withPay({ ...ORIGIN, ...(!ag || ag.country === 'DZ' ? r?.cond : {}), ...ag?.cond });
export const condFor = (r, carId) => withPay({ ...condOf(r, agencyFor(r, carId)), ...(carId ? r?.pcond?.[carId] : null) });
// Textes de la page Conditions pour une ville : les anciennes promesses laissent la place aux siennes.
export function rentalList(items, r, ag, lang) {
  const c = condOf(r, ag), old = [...exceptionLines(r, 'fr').map((text_fr, i) => ({ text_fr, text_ar: exceptionLines(r, 'ar')[i], exact: true }))];
  // 20/12 : la durée minimum était appliquée à la réservation mais écrite nulle part
  const min = items.some((x) => /dur[ée]e minim|minim\w* [^.]*jours?|أقل مدة/i.test(`${x.text_fr || ''} ${x.text_ar || ''}`)) ? [] : [{ text: condLines(c, lang || 'fr')[2] }];
  if (condIsOrigin(c)) return [...items, ...min, ...(ag ? [] : old)];
  const keep = items.filter((x) => !['text_fr', 'text_ar'].some((k) => x[k] && condText(x[k], c) !== x[k]));
  return [...keep, ...condLines(c, lang).map((text) => ({ text })), ...(ag ? [] : old)];
}
export { condIsOrigin, condLines, extraLines };
export const carsForAge = (r, age) => Object.entries(r.cars).filter(([, c]) => (c.min_age ?? r.min_age) <= age).map(([id, c]) => ({ id, ...c }));

// ag = agence de la page (sinon celle de la voiture)
export function ruleText(s, r, carId, ag) {
  if (typeof s !== 'string' || !s || !r) return s;
  const a = ag || agencyFor(r, carId), age = carId ? minAgeFor(r, carId) : a?.min_age ?? r.min_age, keeps = carId ? passportFor(r, carId) : a?.passport ?? r.passport;
  let t = s;
  if (age !== 35) t = t
    .replace(/(^|[^\d.,])35(?=\s*(?:ans|سنة|años|years|-year|or over|minimum|min\b))/gi, `$1${age}`)
    .replace(/((?:\bage|aged|at least|under|âge|edad|السن|عمر)[^\d\n]{0,30}?)35(?!\d)/gi, `$1${age}`);
  if (!keeps) t = t
    .replace(/((?:su|el)\s+)?(pasaporte)\s+(?:se\s+)?conserv[a-zá]+[^.;)\n]*/gi, (_m, art, p) => `${art || ''}${p} ${art ? 'se verifica y se devuelve enseguida' : 'verificado y devuelto enseguida'}`)
    .replace(/((?:le|votre)\s+)?(passeport)(?:\s+physique)?\s+(?:est\s+|sera\s+)?conserv[ée]{1,2}(?![a-zà-ÿ])[^.;)\n]*/gi, (_m, art, p) => `${art || ''}${p} ${art ? 'est ' : ''}vérifié puis rendu tout de suite`)
    .replace(/((?:your|the)\s+)?(passport)\s+(?:is\s+)?kept[^.\n]*/gi, (_m, art, p) => `${art || ''}${p} ${art ? 'is ' : ''}checked and returned right away`)
    .replace(/يُ?حفظ (?:ال)?جواز[^.؛\n]*/g, 'يُرجع الجواز مباشرة بعد التحقق منه');
  t = placeText(condText(t, carId ? condFor(r, carId) : condOf(r, a)), a);
  if (!carId) t = mixText(t, r, a);
  return a ? t : homeText(t, r.home);
}

// 29/12 : un partenaire demande une caution pour SON véhicule → les textes généraux (« Sans caution ») ne promettent plus à tout le monde.
const harder = { deposit: (x, b) => x > b, km_day: (x, b) => x > 0 && (!b || x < b), airport_fee: (x, b) => x > b, insurance: (x, b) => ['full', 'basic', 'none'].indexOf(x) > ['full', 'basic', 'none'].indexOf(b), advance: (x, b) => x > b, min_days: (x, b) => x > b };
const SAUF = { fr: '(sauf indication sur la fiche)', en: '(unless stated on the vehicle page)', es: '(salvo indicación en la ficha)', ar: '(إلا ما ذُكر في صفحة المركبة)' };
const CERTAINS = { fr: 'Certains véhicules ont leurs propres conditions, indiquées sur leur fiche.', en: 'Some vehicles have their own terms, shown on their page.', es: 'Algunos vehículos tienen condiciones propias, indicadas en su ficha.', ar: 'بعض المركبات لها شروط خاصة مذكورة في صفحتها.' };
const PROMISE = /(?:sans caution|kilom[ée]trage illimit[ée]|(?:with )?no[ -]deposit|unlimited mileage|sin fianza|kilometraje ilimitado|بدون كفالة|كيلومتر(?:اج|ات) غير محدودة?)/i;
function mixText(t, r, a) {
  if (!r.pcond || !t.trim() || Object.values(SAUF).some((x) => t.includes(x)) || Object.values(CERTAINS).some((x) => t.includes(x))) return t;
  const base = condOf(r, a), hidden = r.agencies?.hidden || [];
  const conds = Object.keys(r.pcond).filter((id) => !hidden.includes(id) && (agencyFor(r, id)?.id || null) === (a?.id || null)).map((id) => condFor(r, id));
  // cette phrase promet-elle quelque chose qui change pour l'un d'eux ?
  const hit = conds.some((c) => Object.keys(harder).some((k) => harder[k](c[k], base[k]) && condText(t, { ...base, [k]: c[k], cur: c.cur }) !== condText(t, base)));
  if (!hit) return t;
  const l = /[\u0600-\u06ff]/.test(t) ? 'ar' : /[¿¡ñ]|\b(?:fianza|kilometraje|alquiler|seguro)\b/i.test(t) ? 'es' : /\b(?:the|with|deposit|mileage|insurance|included|rental|your)\b/i.test(t) ? 'en' : 'fr';
  if (/[.!?؟](?:\s|$)/.test(t)) return `${t.trimEnd()} ${CERTAINS[l]}`;
  return PROMISE.test(t) && !t.includes(' · ') ? t.replace(PROMISE, (m) => `${m} ${SAUF[l]}`) : `${t.trimEnd()} ${SAUF[l]}`;
}
/** Case « Caution » de l'accueil : calculée sur les véhicules affichés, jamais écrite en dur. */
export function depositStat(r, cars) {
  const c = (cars || []).map((x) => condFor(r, x.id)), list = c.length ? c : [condOf(r)], paid = list.filter((x) => x.deposit > 0);
  if (!paid.length) return { val: 0, cur: 'EUR', kind: 'none' };
  if (paid.length < list.length) return { val: 0, cur: 'EUR', kind: 'some', free: list.length - paid.length, total: list.length };
  const cur = paid[0].cur, same = paid.every((x) => x.cur === cur);
  if (!same) return { val: null, kind: 'varies' };
  const min = Math.min(...paid.map((x) => x.deposit));
  return { val: min, cur, kind: paid.every((x) => x.deposit === min) ? 'all' : 'from' };
}

// « Clio 4 : dès 25 ans (passeport conservé…) » — [] s'il n'y a pas d'exception
export function exceptionLines(r, lang = 'fr') {
  const diff = (id) => condDiff(condFor(r, id), condOf(r, agencyFor(r, id)), lang).map((l) => l.replace(/\.$/, '')).join(lang === 'ar' ? '، ' : ', ');
  return Object.entries(r.cars).map(([id, c]) => ({ ...c, diff: r.pcond?.[id] ? diff(id) : '' })).filter((c) => c.name && ((c.min_age ?? r.min_age) !== r.min_age || (c.passport ?? r.passport) !== r.passport || c.diff))
    .map((c) => {
      const a = c.min_age ?? r.min_age, p = c.passport ?? r.passport;
      if (a === r.min_age && p === r.passport) return `${c.name}${lang === 'fr' ? ' :' : ':'} ${c.diff}.`;
      const more = c.diff ? `${lang === 'ar' ? '، ' : ', '}${c.diff}` : '';
      return lang === 'ar' ? `${c.name}: ابتداءً من ${a} سنة (${p ? 'يُحفظ الجواز خلال الكراء' : 'يُرجع الجواز بعد التحقق'})${more}.`
        : lang === 'es' ? `${c.name}: desde ${a} años (pasaporte ${p ? 'conservado durante el alquiler' : 'verificado y devuelto'})${more}.`
        : lang === 'en' ? `${c.name}: from age ${a} (passport ${p ? 'kept during the rental' : 'checked and returned'})${more}.`
          : `${c.name} : dès ${a} ans (passeport ${p ? 'conservé pendant la location' : 'vérifié puis rendu'})${more}.`;
    });
}
