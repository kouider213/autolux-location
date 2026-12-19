// AGENCES FIK (19/12/2026) : les villes où on loue. Réglées dans Dzaryx (page AGENCES), rangées dans site_settings.content.agencies (agences ouvertes seulement).
// Oran = agence d'origine : les textes du site sont écrits pour Oran, placeText() les adapte à la ville de la voiture. Oran seul = rien ne change.
// Fichier fabriqué depuis Dzaryx (backend/src/integrations/agencies-core.ts) : corriger là-bas, pas ici. Seule la fin est propre au site.
// en = « en Espagne », de = « d'Espagne », the = « l'Espagne » ; reg = numéro d'entreprise du pays
export const COUNTRIES = {
    DZ: { name: { fr: 'Algérie', ar: 'الجزائر', en: 'Algeria', es: 'Argelia' }, en: 'en Algérie', de: 'd\'Algérie', the: 'l\'Algérie', tz: 'Africa/Algiers', prefix: '213', reg: 'RC / NIF' },
    ES: { name: { fr: 'Espagne', ar: 'إسبانيا', en: 'Spain', es: 'España' }, en: 'en Espagne', de: 'd\'Espagne', the: 'l\'Espagne', tz: 'Europe/Madrid', prefix: '34', reg: 'NIF (CIF)' },
    FR: { name: { fr: 'France', ar: 'فرنسا', en: 'France', es: 'Francia' }, en: 'en France', de: 'de France', the: 'la France', tz: 'Europe/Paris', prefix: '33', reg: 'SIREN' },
    PT: { name: { fr: 'Portugal', ar: 'البرتغال', en: 'Portugal', es: 'Portugal' }, en: 'au Portugal', de: 'du Portugal', the: 'le Portugal', tz: 'Europe/Lisbon', prefix: '351', reg: 'NIPC' },
    IT: { name: { fr: 'Italie', ar: 'إيطاليا', en: 'Italy', es: 'Italia' }, en: 'en Italie', de: 'd\'Italie', the: 'l\'Italie', tz: 'Europe/Rome', prefix: '39', reg: 'P. IVA' },
    TN: { name: { fr: 'Tunisie', ar: 'تونس', en: 'Tunisia', es: 'Túnez' }, en: 'en Tunisie', de: 'de Tunisie', the: 'la Tunisie', tz: 'Africa/Tunis', prefix: '216', reg: 'Matricule fiscal' },
    MA: { name: { fr: 'Maroc', ar: 'المغرب', en: 'Morocco', es: 'Marruecos' }, en: 'au Maroc', de: 'du Maroc', the: 'le Maroc', tz: 'Africa/Casablanca', prefix: '212', reg: 'ICE' },
    TR: { name: { fr: 'Turquie', ar: 'تركيا', en: 'Turkey', es: 'Turquía' }, en: 'en Turquie', de: 'de Turquie', the: 'la Turquie', tz: 'Europe/Istanbul', prefix: '90', reg: 'VKN' },
};
export const ORAN = 'oran';
/** « d'Alger », « de Barcelone », « du Mans » */
export const deCity = (c) => /^le\s/i.test(c) ? `du ${c.slice(3)}` : /^les\s/i.test(c) ? `des ${c.slice(4)}` : /^[aeiouyhàâéèêëîïôùûœ]/i.test(c) ? `d'${c}` : `de ${c}`;
export const aCity = (c) => /^le\s/i.test(c) ? `au ${c.slice(3)}` : /^les\s/i.test(c) ? `aux ${c.slice(4)}` : `à ${c}`;
const deEs = (c) => `de ${c}`;
/**
 * Adapte un texte écrit pour Oran à une autre agence. Pas d'agence (ou Oran) = texte inchangé, au caractère près.
 * On pose d'abord des marques, remplacées à la fin : une adresse qui contiendrait « Oran » n'est jamais retouchée.
 */
export function placeText(s, a) {
    if (!a || a.id === ORAN || !s)
        return s;
    const keep = [], k = (v) => { keep.push(v); return `\u0001${keep.length - 1}\u0002`; };
    const c = COUNTRIES[a.country] ?? COUNTRIES['DZ'], AIR = '(?:(?:\\s+(?:international\\s+)?(?:d[\'’]Oran|Ahmed Ben Bella|d[\'’]Es-?\\s?S[ée]nia|Es-?\\s?S[ée]nia))|\\s*\\((?:Ahmed Ben Bella|Es-?\\s?S[ée]nia)[^)\\n]*\\))+';
    const addr = a.address || a.city;
    let t = s
        .replace(/https?:\/\/(?:maps\.google\.com|(?:www\.)?google\.[a-z.]+\/maps|maps\.app\.goo\.gl)[^\s"'<>)]*/g, () => k(a.maps_url || `https://maps.google.com/maps?q=${encodeURIComponent(`${addr}, ${c.name.fr}`)}`))
        // adresse de l'agence d'Oran
        .replace(/(?:,?\s*(?:rue|Rue) Derbouz Draoua,? Houari)?,?\s*\(?Hay Badr, Oran(?: 31300)?\)?(?:,\s*(?:Alg[ée]rie|Algeria|Argelia))?/g, m => `${/^,/.test(m) ? ', ' : /^\s/.test(m) ? ' ' : ''}${k(addr)}`)
        .replace(/(?:rue|Rue) Derbouz Draoua,? Houari(?:,\s*Hay Badr)?(?:\s*\(Oran\)|,\s*Oran(?: 31300)?)?(?:,\s*(?:Alg[ée]rie|Algeria|Argelia))?/g, () => k(addr))
        .replace(/Hay Badr agency/g, () => `${k(a.city_en)} agency`).replace(/\bde Hay Badr(?:\s*\(Oran\))?/g, () => k(deCity(a.city))).replace(/[àa] Hay Badr/g, () => k(aCity(a.city))).replace(/Hay Badr/g, () => k(a.city))
        .replace(/شارع دربوز دراوة،? ?ح?وّ?اري،(?: حي بدر،)? وهران(?: 31300)?،? ?(?:الجزائر)?/g, () => k(addr)).replace(/حي بدر/g, () => k(a.city_ar))
        // aéroport
        .replace(new RegExp(`(a[ée]roport)${AIR}`, 'gi'), (_m, w) => `${w} ${k(deCity(a.airport || a.city))}`)
        .replace(/Oran (airport)/gi, (_m, w) => `${k(a.airport_en || a.city_en)} ${w}`).replace(/(aeropuerto) de Or[áa]n/gi, (_m, w) => `${w} ${k(deEs(a.airport_es || a.city_es))}`)
        .replace(/مطار وهران/g, () => `مطار ${k(a.airport_ar || a.city_ar)}`).replace(/\s*\(?Ahmed Ben Bella(?:[,\s]+Es-?\s?S[ée]nia)?\)?/g, '')
        // tribunaux, gentilé
        .replace(/(?:les )?tribunaux d['’]Oran/g, () => k(a.court || `les tribunaux ${deCity(a.city)}`)).replace(/(juridictions comp[ée]tentes) d['’]Oran, Alg[ée]rie/g, (_m, w) => `${w} ${k(`${deCity(a.city)}, ${c.name.fr}`)}`)
        .replace(/\s+oranaise?s?\b/g, '').replace(/كونسيرجري وهرانية محلّية/g, 'كونسيرجري محلّية');
    if (a.country !== 'DZ')
        t = t
            .replace(/\b(?:en|En) Alg[ée]rie/g, m => k(m[0] === 'E' ? c.en[0].toUpperCase() + c.en.slice(1) : c.en)).replace(/d['’]Alg[ée]rie/g, () => k(c.de)).replace(/l['’]Alg[ée]rie/g, () => k(c.the)).replace(/\bAlg[ée]rie\b/g, () => k(c.name.fr))
            .replace(/\bAlgeria\b/g, () => k(c.name.en)).replace(/\bArgelia\b/g, () => k(c.name.es)).replace(/الجزائر/g, () => k(c.name.ar));
    t = t.replace(/\bà Oran\b/g, () => k(aCity(a.city))).replace(/\bÀ Oran\b/g, () => k(aCity(a.city).replace(/^./, x => x.toUpperCase()))).replace(/\bd['’]Oran\b/g, () => k(deCity(a.city)))
        .replace(/\b(in|from|of) Oran\b/g, (_m, w) => `${w} ${k(a.city_en)}`).replace(/\b(de|en|desde) Or[áa]n\b/g, (_m, w) => `${w} ${k(a.city_es)}`)
        .replace(/\bOrán\b/g, () => k(a.city_es)).replace(/\bOran\b/g, () => k(a.city)).replace(/\bORAN\b/g, () => k(a.city.toUpperCase())).replace(/وهران/g, () => k(a.city_ar));
    while (/\u0001\d+\u0002/.test(t))
        t = t.replace(/\u0001(\d+)\u0002/g, (_m, i) => keep[Number(i)] ?? '');
    return t;
}
const str = (v, n = 160) => String(v ?? '').replace(/[\u0000-\u0008]/g, '').trim().slice(0, n);
const ageOk = (v) => { const n = Math.round(Number(v)); return v != null && v !== '' && n >= 18 && n <= 80 ? n : null; };
export function cleanAgency(x) {
    const r = (x && typeof x === 'object' ? x : {}), id = str(r['id'], 60), city = str(r['city'], 60);
    if (!/^[a-z0-9-]+$/.test(id) || id === ORAN || !city)
        return null;
    const country = COUNTRIES[str(r['country'])] ? str(r['country']) : 'DZ';
    const url = str(r['maps_url'], 400);
    return { id, country, city, city_ar: str(r['city_ar'], 60) || city, city_en: str(r['city_en'], 60) || city, city_es: str(r['city_es'], 60) || city,
        airport: str(r['airport'], 60), airport_ar: str(r['airport_ar'], 60), airport_en: str(r['airport_en'], 60), airport_es: str(r['airport_es'], 60), iata: /^[A-Z]{3}$/.test(str(r['iata'])) ? str(r['iata']) : '',
        address: str(r['address'], 200), maps_url: /^https:\/\//.test(url) ? url : '', whatsapp: str(r['whatsapp'], 24).replace(/\D/g, ''), court: str(r['court'], 160),
        min_age: ageOk(r['min_age']), passport: typeof r['passport'] === 'boolean' ? r['passport'] : null };
}
export function cleanState(raw) {
    const r = (raw && typeof raw === 'object' ? raw : {});
    const list = (Array.isArray(r.list) ? r.list : []).map(cleanAgency).filter((a) => !!a), ids = new Set(list.map(a => a.id));
    const cars = Object.fromEntries(Object.entries((r.cars && typeof r.cars === 'object' ? r.cars : {})).filter(([, v]) => ids.has(String(v))).map(([c, v]) => [c, String(v)]));
    return { list, cars, hidden: (Array.isArray(r.hidden) ? r.hidden : []).map(String) };
}

// ── Propre au site ──
const NAMES = { id: ORAN, country: 'DZ', city: 'Oran', city_ar: 'وهران', city_en: 'Oran', city_es: 'Orán' };
/** Agence d'une voiture ; null = Oran. rules = cleanRules(...) */
export const agencyFor = (rules, carId) => { const s = rules?.agencies, id = s && carId ? s.cars[carId] : null; return id ? s.list.find((a) => a.id === id) || null : null; };
/** Toutes les villes ouvertes, Oran en premier. Une seule = le site n'affiche aucun choix de ville. */
export const citiesOf = (rules) => [NAMES, ...(rules?.agencies?.list || [])];
export const cityName = (a, lang) => (a ? (lang === 'ar' ? a.city_ar : lang === 'en' ? a.city_en : lang === 'es' ? a.city_es : a.city) || a.city : '');
export const countryName = (a, lang) => { const n = COUNTRIES[a.country]?.name; return n ? n[lang] || n.fr : ''; };
export const cityIdOf = (rules, carId) => agencyFor(rules, carId)?.id || ORAN;
/** Voitures montrables : sans celles d'une ville en préparation. city_slug sert à l'adresse de la fiche. */
export const visibleCars = (cars, rules) => {
  const s = rules?.agencies; if (!s) return cars;
  return (cars || []).filter((c) => c && !s.hidden.includes(c.id)).map((c) => (s.cars[c.id] ? { ...c, city_slug: s.cars[c.id] } : c));
};
export const cityHref = (a) => (a.id === ORAN ? '/location-voiture-oran' : `/location-voiture/${a.id}`);
