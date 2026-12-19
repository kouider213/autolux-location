// Conditions de location : UN SEUL réglage (18/12/2026), rangé dans site_settings.content.rules et changé depuis Dzaryx
// (PARC › Conditions de location, ou en lui disant). Le site, les messages et les contrats lisent le même.
// Les textes du site restent écrits avec la règle d'origine (35 ans, passeport conservé) et sont adaptés à l'affichage.
import { supabase } from './supabase';
import { agencyFor, cleanState, placeText } from './agencies';

export const DEFAULT_RULES = { min_age: 35, passport: true, cars: {} };

const ageOk = (v) => { const n = Math.round(Number(v)); return v != null && v !== '' && n >= 18 && n <= 80 ? n : undefined; };
export function cleanRules(raw, agencies) {
  const r = raw && typeof raw === 'object' ? raw : {};
  const cars = {};
  for (const [id, c] of Object.entries(r.cars || {})) {
    const a = ageOk(c?.min_age), p = typeof c?.passport === 'boolean' ? c.passport : undefined;
    if (a !== undefined || p !== undefined) cars[id] = { name: String(c.name || ''), ...(a !== undefined ? { min_age: a } : {}), ...(p !== undefined ? { passport: p } : {}) };
  }
  const st = cleanState(agencies);   // 19/12 : villes ouvertes (absent = Oran seul, rien ne change)
  return { min_age: ageOk(r.min_age) ?? 35, passport: r.passport !== false, cars, ...(st.list.length || st.hidden.length ? { agencies: st } : {}) };
}
export async function getRules(client = supabase) {
  try {
    const { data } = await client.from('site_settings').select('content').eq('id', 1).single();
    return cleanRules(data?.content?.rules, data?.content?.agencies);
  } catch { return DEFAULT_RULES; }
}
export const minAgeFor = (r, carId) => (carId ? r.cars[carId]?.min_age ?? agencyFor(r, carId)?.min_age : undefined) ?? r.min_age;
export const passportFor = (r, carId) => (carId ? r.cars[carId]?.passport ?? agencyFor(r, carId)?.passport : undefined) ?? r.passport;
export const minAgeAny = (r) => Math.min(r.min_age, ...Object.values(r.cars).map((c) => c.min_age ?? r.min_age));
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
  return placeText(t, a);
}

// « Clio 4 : dès 25 ans (passeport conservé…) » — [] s'il n'y a pas d'exception
export function exceptionLines(r, lang = 'fr') {
  return Object.values(r.cars).filter((c) => c.name && ((c.min_age ?? r.min_age) !== r.min_age || (c.passport ?? r.passport) !== r.passport))
    .map((c) => {
      const a = c.min_age ?? r.min_age, p = c.passport ?? r.passport;
      return lang === 'ar' ? `${c.name}: ابتداءً من ${a} سنة (${p ? 'يُحفظ الجواز خلال الكراء' : 'يُرجع الجواز بعد التحقق'}).`
        : lang === 'es' ? `${c.name}: desde ${a} años (pasaporte ${p ? 'conservado durante el alquiler' : 'verificado y devuelto'}).`
        : lang === 'en' ? `${c.name}: from age ${a} (passport ${p ? 'kept during the rental' : 'checked and returned'}).`
          : `${c.name} : dès ${a} ans (passeport ${p ? 'conservé pendant la location' : 'vérifié puis rendu'}).`;
    });
}
