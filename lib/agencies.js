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
export const ORIGIN = { deposit: 0, advance: 3, min_days: 4, km_day: 0, km_extra: 0, airport_fee: 0, insurance: 'full', licence_years: 0, cur: 'EUR', pay: '', note: '', note_ar: '', note_en: '', note_es: '' };
const LIMITS = { deposit: [0, 1000000, false], advance: [0, 30, true], min_days: [1, 60, true], km_day: [0, 2000, true], km_extra: [0, 1000, false], airport_fee: [0, 100000, false], licence_years: [0, 20, true] };
/** Ne garde que les conditions valables et vraiment réglées (le reste suit la règle du dessus). */
export function cleanCond(x) {
    const r = (x && typeof x === 'object' ? x : {}), o = {};
    for (const [k, [min, max, int]] of Object.entries(LIMITS)) {
        const v = r[k];
        if (v == null || v === '' || typeof v === 'boolean')
            continue;
        const n = Number(v);
        if (Number.isFinite(n) && n >= min && n <= max)
            o[k] = int ? Math.round(n) : Math.round(n * 100) / 100;
    }
    if (['full', 'basic', 'none'].includes(String(r['insurance'])))
        o['insurance'] = r['insurance'];
    if (r['pay'] === 'free')
        o['pay'] = 'free';
    if (r['cur'] === 'EUR' || r['cur'] === 'DZD')
        o['cur'] = r['cur'];
    for (const k of ['note', 'note_ar', 'note_en', 'note_es']) {
        const v = String(r[k] ?? '').replace(/[\u0000-\u0008]/g, '').trim().slice(0, 400);
        if (v)
            o[k] = v;
    }
    return o;
}
// 29/12 : paiement libre, un seul interrupteur dans Dzaryx (pay = 'free') → plus aucun acompte obligatoire
export const FREE_PAY = { fr: ['Paiement au choix : en espèces à l\'arrivée ou par virement instantané', 'vous payez comme vous voulez, en espèces à l\'arrivée ou par virement instantané'], en: ['Pay as you like: in cash on arrival or by instant bank transfer', 'you pay as you like, in cash on arrival or by instant bank transfer'], es: ['Pago a elegir: en efectivo al llegar o por transferencia instantánea', 'paga como prefiera, en efectivo al llegar o por transferencia instantánea'], ar: ['الدفع كما تحب: كاش عند الوصول أو بتحويل بنكي فوري', 'تدفع كما تحب، كاش عند الوصول أو بتحويل بنكي فوري'] };
export const withPay = (c) => c.pay === 'free' ? { ...c, advance: 0 } : c;
export const condIsOrigin = (c) => Object.keys(ORIGIN).every(k => k === 'cur' || c[k] === ORIGIN[k]);
const numTxt = (n, l) => { const [a, b] = String(n).split('.'); return a.replace(/\B(?=(\d{3})+(?!\d))/g, l === 'en' ? ',' : l === 'es' ? '.' : ' ') + (b ? (l === 'en' ? '.' : ',') + b.padEnd(2, '0') : ''); };
export const money = (n, cur, l = 'fr') => { const v = numTxt(n, l); return cur === 'DZD' ? (l === 'ar' ? `${v} دج` : `${v} DA`) : l === 'en' ? `€${v}` : l === 'ar' ? `${v} يورو` : `${v} €`; };
export const daysTxt = (n, l = 'fr') => l === 'fr' ? `${n} jour${n > 1 ? 's' : ''}` : l === 'en' ? `${n} day${n > 1 ? 's' : ''}` : l === 'es' ? `${n} día${n > 1 ? 's' : ''}` : n === 1 ? 'يوم واحد' : n === 2 ? 'يومين' : n <= 10 ? `${n} أيام` : `${n} يوماً`;
const up = (s) => s.replace(/^./, x => x.toUpperCase());
/** Les conditions d'une ville, en lignes claires (page conditions, page de la ville, cerveaux, contrat). */
export function condLines(c, l = 'fr') {
    const m = (n) => money(n, c.cur, l), d = daysTxt(c.advance, l), k = c.km_day, x = c.km_extra;
    const T = {
        fr: [c.deposit ? `Caution de ${m(c.deposit)}, rendue au retour du véhicule.` : 'Aucune caution demandée.', c.advance ? `Acompte de ${d} de location pour confirmer, déduit du total.` : c.pay === 'free' ? `${FREE_PAY.fr[0]}.` : 'Aucun acompte demandé.', `Durée minimum : ${daysTxt(c.min_days, l)}.`,
            k ? `${numTxt(k, l)} km par jour inclus${x ? `, puis ${m(x)} par kilomètre en plus` : ''}.` : 'Kilométrage illimité.', c.airport_fee ? `Remise ou retour à l'aéroport : ${m(c.airport_fee)} par trajet.` : 'Remise et retour à l\'aéroport offerts.',
            { full: 'Assurance tous risques incluse.', basic: 'Assurance au tiers incluse.', none: 'Assurance en supplément.' }[c.insurance]],
        en: [c.deposit ? `Security deposit of ${m(c.deposit)}, refunded when the car is returned.` : 'No security deposit.', c.advance ? `Advance payment of ${d} of rental to confirm, deducted from the total.` : c.pay === 'free' ? `${FREE_PAY.en[0]}.` : 'No advance payment.', `Minimum rental: ${daysTxt(c.min_days, l)}.`,
            k ? `${numTxt(k, l)} km per day included${x ? `, then ${m(x)} per extra kilometre` : ''}.` : 'Unlimited mileage.', c.airport_fee ? `Airport pick-up or return: ${m(c.airport_fee)} per trip.` : 'Free airport pick-up and return.',
            { full: 'Comprehensive insurance included.', basic: 'Third-party insurance included.', none: 'Insurance at extra cost.' }[c.insurance]],
        es: [c.deposit ? `Fianza de ${m(c.deposit)}, devuelta al entregar el vehículo.` : 'Sin fianza.', c.advance ? `Anticipo de ${d} de alquiler para confirmar, descontado del total.` : c.pay === 'free' ? `${FREE_PAY.es[0]}.` : 'Sin anticipo.', `Duración mínima: ${daysTxt(c.min_days, l)}.`,
            k ? `${numTxt(k, l)} km al día incluidos${x ? `, después ${m(x)} por kilómetro adicional` : ''}.` : 'Kilometraje ilimitado.', c.airport_fee ? `Entrega o devolución en el aeropuerto: ${m(c.airport_fee)} por trayecto.` : 'Entrega y devolución en el aeropuerto gratis.',
            { full: 'Seguro a todo riesgo incluido.', basic: 'Seguro a terceros incluido.', none: 'Seguro con suplemento.' }[c.insurance]],
        ar: [c.deposit ? `كفالة ${m(c.deposit)} تُرجع عند إعادة السيارة.` : 'بدون كفالة.', c.advance ? `تسبيق ${d} كراء للتأكيد، يُخصم من المجموع.` : c.pay === 'free' ? `${FREE_PAY.ar[0]}.` : 'بدون تسبيق.', `أقل مدة للكراء: ${daysTxt(c.min_days, l)}.`,
            k ? `${k} كم في اليوم مشمولة${x ? `، ثم ${m(x)} لكل كيلومتر إضافي` : ''}.` : 'كيلومتراج غير محدود.', c.airport_fee ? `التسليم أو الإرجاع في المطار: ${m(c.airport_fee)} لكل مرة.` : 'التسليم والإرجاع في المطار مجاناً.',
            { full: 'تأمين شامل مشمول.', basic: 'تأمين ضد الغير مشمول.', none: 'التأمين بمبلغ إضافي.' }[c.insurance]],
    };
    return [...T[l], ...extraLines(c, l)];
}
/** Conditions en plus (aucun texte d'origine n'en parle) : à ajouter aux listes et au contrat. [] à l'origine. */
export function extraLines(c, l = 'fr') {
    const y = c.licence_years, note = (l === 'fr' ? c.note : c[`note_${l}`]) || c.note;
    return [...(y ? [{ fr: `Permis de conduire obtenu depuis au moins ${y} an${y > 1 ? 's' : ''}.`, en: `Driving licence held for at least ${y} year${y > 1 ? 's' : ''}.`, es: `Carné de conducir con al menos ${y} año${y > 1 ? 's' : ''} de antigüedad.`, ar: `رخصة سياقة منذ ${y === 1 ? 'سنة' : y === 2 ? 'سنتين' : y <= 10 ? `${y} سنوات` : `${y} سنة`} على الأقل.` }[l]] : []),
        ...(note ? [/[.!?؟]$/.test(note) ? note : `${note}.`] : [])];
}
/** 27/12 : ce qui change pour UNE voiture par rapport à la règle de sa ville, en lignes claires. [] = pareil. */
export function condDiff(c, base, l = 'fr') {
    const a = condLines({ ...c, licence_years: 0, note: '', note_ar: '', note_en: '', note_es: '' }, l), b = condLines({ ...base, licence_years: 0, note: '', note_ar: '', note_en: '', note_es: '' }, l), x = extraLines(base, l);
    return [...a.filter((t, i) => t !== b[i]), ...extraLines(c, l).filter(t => !x.includes(t)), ...(base.licence_years && !c.licence_years ? [{ fr: "Pas d'ancienneté de permis demandée.", en: 'No minimum licence age.', es: 'Sin antigüedad mínima del carné.', ar: 'بدون شرط أقدمية الرخصة.' }[l]] : [])];
}
const SPLIT = /((?:[.!?؟;؛]+(?=\s|$)|[\n•·|]|\s[—–]\s)\s*)/;
/** Remplace phrase par phrase : f renvoie la phrase changée, null = phrase enlevée. */
function bySentence(t, f) {
    const p = t.split(SPLIT);
    let out = '';
    for (let i = 0; i < p.length; i += 2) {
        const s = p[i], r = s.trim() ? f(s) : s;
        if (r === null) {
            out = out.replace(/\s[—–]\s*$/, p[i + 1]?.trim() || '');
            if (p[i + 1]?.includes('\n') && !out.endsWith('\n'))
                out += '\n';
            continue;
        }
        out += r + (p[i + 1] ?? '');
    }
    return out;
}
// 29/12 : « Non, aucune caution… Un acompte de 3 jours suffit » devenait « Oui, aucune caution » ; « Ce montant est déduit » restait tout seul ; la règle d'annulation était écrasée
const ADV_FIRST = /^(?![^.!?\n]*(?:caution|fianza|no (?:security )?deposit|كفالة))[^.!?\n]*(?:acompte|avance|advance|deposit|anticipo|تسبيق|تسبقة|عربون)/i;
const DEDUCTED = /^\s*(?:Ce montant est d[ée]duit|This amount is deducted|Ese importe se descuenta|يُ?خصم هذا المبلغ|[-✅•\s]*Solde ?: le reste du paiement)/i, CANCEL = /annul|cancel|إلغاء|الغاء/i;
/** Oui ↔ non au début d'une réponse quand la condition s'inverse (« Non, le kilométrage est illimité » → « Oui, … »). */
const FLIP = { non: 'Oui', NON: 'OUI', Non: 'Oui', Oui: 'Non', OUI: 'NON', No: 'Yes', Yes: 'No', 'لا': 'نعم', 'نعم': 'لا', 'Sí': 'No' };
const FLIPRE = /(^|→\s*|»\s*)(NON|Non|OUI|Oui|No|Yes|Sí|لا|نعم)(?=\s*[,.،:—])/;
export const condText = (s, c) => !c || !s || condIsOrigin(c) ? s : s.split('\n').map(l => condLine(l, c)).join('\n'); // ligne par ligne : une question et sa réponse restent ensemble
function condLine(s, c) {
    if (!s.trim() || /^\s*هل[^؟]*؟\s*$/.test(s))
        return s;
    const isEs = /[¿¡ñ]|\b(?:alquiler|fianza|coche|anticipo|kilometraje|seguro|días|entrega|años|pasaporte|aeropuerto)\b/i.test(s);
    const flip = (x) => x.replace(FLIPRE, (_m, a, w) => a + (w === 'No' && isEs ? 'Sí' : FLIP[w] ?? w));
    let t = s;
    if (c.deposit > 0) {
        const M = (l) => money(c.deposit, c.cur, l);
        const full = { fr: `caution de ${M('fr')}, rendue au retour`, en: `security deposit of ${M('en')}, refunded on return`, es: `fianza de ${M('es')}, devuelta al final`, ar: `كفالة ${M('ar')} تُرجع عند إعادة السيارة` };
        const short = { fr: `caution de ${M('fr')}`, en: `${M('en')} security deposit`, es: `fianza de ${M('es')}`, ar: `كفالة ${M('ar')}` };
        const hasNo = /\b(?:sans|aucune?|z[ée]ro|pas de|ni)\b[^.\n]{0,25}\b(?:caution|d[ée]p[ôo]t|garantie)\b|aucun argent bloqu|aucune somme bloqu|\bno[- ](?:security )?deposit|\bwithout (?:a |any )?(?:security )?deposit|zero deposit|no money blocked|\bsin (?:ninguna )?fianza|ning[uú]n(?:a)? (?:fianza|dep[óo]sito|dinero bloqueado)|cero dep[óo]sito|no pedimos[^.]*fianza|no hay fianza|بدون (?:أي )?(?:كفالة|ضمان)|لا (?:نطلب )?(?:أي )?(?:كفالة|وديعة|ضمان)|لا تُ?حجز أي كفالة|لا (?:توجد|كاين) كفالة|ما ?كانش كفالة|صفر (?:كفالة|ضمان)|لا يوجد ضمان|لا مبلغ محجوز|بلا (?:كفالة|ضمان)/i;
        if (hasNo.test(t)) {
            let said = false;
            t = flip(t);
            t = bySentence(t, x => {
                if (/(?:contrairement|la (?:plupart|majorit[ée]) des (?:agences|loueurs)|unlike most|a diferencia|خلافاً|على عكس)/i.test(x))
                    return said ? null : (said = true, up(full[/[\u0600-\u06ff]/.test(x) ? 'ar' : /unlike/i.test(x) ? 'en' : /diferencia/i.test(x) ? 'es' : 'fr']));
                if (!hasNo.test(x))
                    return x;
                let y = x
                    .replace(/\b[Aa]ucune caution(?=\s+n['’])/g, '\u0003').replace(/(\b[Aa]ucune caution|\b[Pp]as de caution|\b[Ss]ans (?:aucune )?caution|\b[Zz]éro caution)(?:\s+(?:exig[ée]e|demand[ée]e|requise|bloqu[ée]e(?: sur votre (?:compte|carte))?|à verser|à bloquer))?/g, (_m, w, i) => { const cap = /^[A-Z]/.test(w), head = i === 0 || /[,:(]\s*$/.test(x.slice(0, i)); return /sans/i.test(w) && !head ? `avec une ${short.fr}` : /pas|aucune|z/i.test(w) && !head && /\bn['’e]/.test(x.slice(0, i)) ? '\u0003' : cap ? up(short.fr) : short.fr; })
                    .replace(/\b([Nn])o[- ]deposit (car rentals?|rentals?)/g, (_m, _n, w) => `${w} with a ${short.en}`)
                    .replace(/\bwith no deposit/g, `with a ${short.en}`).replace(/(\b[Nn]o (?:security )?deposit|\b[Ww]ithout (?:a |any )?(?:security )?deposit)(?:\s+(?:required|asked|needed|blocked))?/g, (_m, _w, i) => i === 0 || /[,:(]\s*$/.test(x.slice(0, i)) ? short.en : /\b(?:for|ask|is|there)\s*$/.test(x.slice(0, i)) ? '\u0003' : `with a ${short.en}`)
                    .replace(/(\b[Ss]in (?:ninguna )?fianza)/g, (_m, _a, i) => i === 0 ? up(short.es) : /[,:(]\s*$/.test(x.slice(0, i)) ? short.es : `con ${short.es}`)
                    .replace(/بدون (?:أي )?(?:كفالة|ضمان)/g, (_w, i) => i === 0 || /[،:(]\s*$/.test(x.slice(0, i)) ? short.ar : `ب${short.ar}`);
                if (!/\u0003/.test(y) && !hasNo.test(y)) {
                    if (y !== x && y.trim().length <= short.fr.length + 12 && said)
                        return null;
                    said = true;
                    return y;
                }
                if (said)
                    return null;
                said = true;
                const l = /[\u0600-\u06ff]/.test(x) ? 'ar' : isEs ? 'es' : /\b(?:the|deposit|we|your|no money)\b/i.test(x) ? 'en' : 'fr', lead = x.match(/^\s*(?:[-✅❓•]\s*|(?:❓[^→]*→\s*)?(?:OUI|NON|Oui|Non|Yes|No|Sí|نعم|لا)[,،:]\s*)/)?.[0] ?? '';
                y = lead + (lead.trim().endsWith(',') || lead.trim().endsWith('،') ? full[l] : up(full[l]));
                return y;
            });
        }
    }
    if (c.km_day > 0) {
        const n = c.km_day, F = { fr: `${numTxt(n, 'fr')} km par jour inclus`, en: `${numTxt(n, 'en')} km per day included`, es: `${numTxt(n, 'es')} km al día incluidos`, ar: `${n} كم في اليوم مشمولة` };
        const unl = /(?:kilom[ée]trages?|\bkm)\s+(?:est\s+)?illimit|illimit[ée][^.\n]{0,20}kilom|pas de limite de kilom|unlimited (?:mileage|km)|mileage is unlimited|kilometraje (?:es )?ilimitado|km ilimitados|(?:كيلومتراج|كيلومترات|المسافة|الكيلومتراج|الكيلومترات)[^.،\n]{0,12}غير محدودة?/i;
        if (unl.test(t)) {
            t = flip(t).replace(/\s*[—–-]\s*pas de limite de kilom[èe]tres(?:,\s*aucun suppl[ée]ment(?: kilom[ée]trique)?)?/gi, '').replace(/(kilom[ée]trages? (?:est )?(?:illimit[ée]s?)),?\s*aucun suppl[ée]ment(?: kilom[ée]trique)?/gi, '$1')
                .replace(/kilom[ée]trage est illimit[ée]/gi, () => `kilométrage est limité à ${numTxt(n, 'fr')} km par jour`).replace(/kilom[ée]trages? illimit[ée]s?(?: (?:compris|inclus))?|\bkm illimit[ée]s?/gi, () => F.fr)
                .replace(/mileage is unlimited/gi, `mileage is limited to ${n} km per day`).replace(/unlimited (?:mileage|km)(?: included)?/gi, F.en)
                .replace(/kilometraje es ilimitado/gi, `kilometraje está limitado a ${n} km al día`).replace(/kilometraje ilimitado(?: incluido)?|km ilimitados/gi, F.es)
                .replace(/(المسافة|الكيلومتراج|الكيلومترات) غير محدودة?/g, `$1 محدودة بـ ${n} كم في اليوم`).replace(/(?:كيلومتراج|كيلومترات) غير محدودة?/g, F.ar);
        }
    }
    if (c.advance !== 3) {
        const n = c.advance, adv = /acompte|avance|\bd[ée]duit|deposit|advance|anticipo|señal|تسبيق|تسبقة|عربون/i;
        const none = c.pay === 'free' ? { fr: FREE_PAY.fr[0], en: FREE_PAY.en[0], es: FREE_PAY.es[0], ar: FREE_PAY.ar[0] } : { fr: 'Aucun acompte demandé', en: 'No advance payment', es: 'Sin anticipo', ar: 'بدون تسبيق' };
        const three = /(?<![\d.,])3(?=[\s-]*(?:j\b|jours?|rental days?|days?|day\b|d[íi]as?|أيام))/;
        if (adv.test(t) && three.test(t)) {
            if (!n && ADV_FIRST.test(t)) t = flip(t);
      t = bySentence(t, x => !n && DEDUCTED.test(x) ? null : CANCEL.test(x) ? x : !adv.test(t) || !three.test(x) || (!adv.test(x) && !/location|rental|كراء|alquiler/i.test(x)) ? x
                : !n ? `${x.match(/^\s*(?:[-✅•]\s*|(?:❓[^→]*→\s*)?(?:OUI|NON|Oui|Non|Yes|No)[,:]\s*)?/)?.[0] ?? ''}${none[/[\u0600-\u06ff]/.test(x) ? 'ar' : isEs ? 'es' : /rental|day/i.test(x) ? 'en' : 'fr']}`
                    : x.replace(/(?<![\d.,])3 أيام/g, daysTxt(n, 'ar')).replace(/(?<![\d.,])3-day/g, `${n}-day`).replace(/(?<![\d.,])3(\s*)(jours?|rental days?|days?|d[íi]as?)/g, (_m, sp, w) => `${n}${sp}${w.replace(/s$/, '')}${n > 1 ? 's' : ''}`).replace(/(?<![\d.,])3(?= ?j\b)/g, String(n)));
        }
        if (!n) {
            const lb = (l) => none[l].split(/\s*[:：]/)[0];
            t = t.replace(/^Acompte (?:requis|n[ée]cessaire|obligatoire)$/i, lb('fr')).replace(/^Anticipo necesario$/i, lb('es')).replace(/^Deposit required$/i, lb('en')).replace(/^تسبيق مطلوب$/, lb('ar'));
        }
    }
  // 29/12 : paiement libre → les textes qui parlent d'acompte sans dire « 3 jours » (FAQ, PDF, assistant)
  if (c.pay === 'free') t = t
    .replace(/un acompte bloque la r[ée]servation, le reste à la prise/gi, FREE_PAY.fr[1]).replace(/an? (?:advance payment|advance|deposit) (?:secures|locks|holds|reserves|confirms) (?:the|your) (?:booking|reservation|rental),? (?:and )?the (?:rest|balance)[^.]*/gi, FREE_PAY.en[1])
    .replace(/un anticipo (?:bloquea|asegura|confirma) la reserva,? y? ?el resto[^.]*/gi, FREE_PAY.es[1]).replace(/التسبقة تحجز،? والباقي عند الاستلام/g, FREE_PAY.ar[1])
    .replace(/Un acompte est demandé pour bloquer le véhicule/g, FREE_PAY.fr[0]).replace(/^\s*[-✅•]?\s*Solde ?: le reste du paiement.*$/i, '✅ Pour confirmer : on vérifie, puis on vous écrit sur WhatsApp').replace(/(passeport \+ permis), acompte\)/g, '$1)').replace(/(جواز \+ رخصة)، (?:تسبيق|تسبقة|عربون)\)/g, '$1)');
    if (c.min_days !== 4) {
        const n = c.min_days, min = /minim|partir de|at least|from|desde|أقل|الأدنى|ابتداء|على الأقل/i;
        t = bySentence(t, x => !min.test(x) ? x : x.replace(/(?<![\d.,])4 أيام/g, daysTxt(n, 'ar')).replace(/(?<![\d.,])4 (jours?|days?|d[íi]as?)/g, (_m, w) => `${n} ${w.replace(/s$/, '')}${n > 1 ? 's' : ''}`));
    }
    if (c.airport_fee > 0) {
        const f = (l) => money(c.airport_fee, c.cur, l), site = /a[ée]roport|livraison|airport|aeropuerto|entrega|مطار|توصيل/i;
        t = bySentence(t, x => !site.test(x) ? x : (/si[èe]ge|rehausseur|baby seat|silla|مقعد/i.test(x) ? x : x.replace(/\((?:gratuite?|offerte?)\)/gi, `(${f('fr')} par trajet)`))
            .replace(/\b(livraison|remise)( est)? (?:gratuite|offerte)/gi, (_m, w, e = '') => `${w}${e} payante (${f('fr')} par trajet)`).replace(/(a[ée]roport d['’]Oran) offerte?/gi, `$1 (${f('fr')} par trajet)`).replace(/(livraison[^.\n]{0,60}?)\b(?:gratuite|offerte)\b/gi, `$1payante (${f('fr')} par trajet)`)
            .replace(/\bfree(?= (?:airport )?(?:delivery|pick-?up|handover))/gi, w => `${w[0] === 'F' ? 'Paid' : 'paid'} (${f('en')} per trip)`).replace(/(delivery|airport)([^.\n]{0,20}?) (?:is |for )free/gi, `$1$2 costs ${f('en')} per trip`)
            .replace(/(entrega)( es)? (?:gratis|gratuita)/gi, `$1$2 de pago (${f('es')} por trayecto)`).replace(/(aeropuerto[^.\n]{0,30}?) gratis/gi, `$1: ${f('es')} por trayecto`)
            .replace(/(التوصيل|التسليم) مجاني?اً?/g, `$1 بـ ${f('ar')} لكل مرة`).replace(/\(?(?:ال)?مجان(?:ي|اً|ا)\)?/g, `(${f('ar')} لكل مرة)`));
    }
    if (c.insurance !== 'full') {
        const b = c.insurance === 'basic';
        t = t.replace(/assurance tous risques( incluse| comprise)?/gi, (m, i = '') => `${m[0]}ssurance ${b ? `au tiers${i}` : 'en supplément'}`).replace(/\btous risques\b/gi, b ? 'au tiers' : 'assurance en supplément')
            .replace(/\b(comprehensive) insurance( included)?/gi, (m, _w, i = '') => b ? `${m[0] === 'C' ? 'T' : 't'}hird-party insurance${i}` : `${m[0] === 'C' ? 'I' : 'i'}nsurance at extra cost`).replace(/\bfully insured\b/gi, b ? 'Third-party insured' : 'Insurance at extra cost')
            .replace(/seguro a todo riesgo( incluido)?/gi, (m, i = '') => `${m[0]}eguro ${b ? `a terceros${i}` : 'con suplemento'}`).replace(/\ba todo riesgo\b/gi, b ? 'a terceros' : 'con suplemento').replace(/تأمين شامل(?: مشمول)?/g, b ? 'تأمين ضد الغير مشمول' : 'التأمين بمبلغ إضافي');
        if (!b)
            t = t.replace(/(assurance)( est)? (?:incluse|comprise)(?: dans le prix(?: de location)?)?(?:\s*[,—–-]+\s*(?:pas de|aucun) suppl[ée]ment(?: assurance)?)?/gi, '$1$2 en supplément').replace(/insurance (?:is )?included/gi, m => `${m[0]}nsurance at extra cost`).replace(/seguro incluido/gi, m => `${m[0]}eguro con suplemento`).replace(/(?:ال)?تأمين (?:ال)?مشمولا?/g, 'التأمين بمبلغ إضافي');
    }
    return t.replace(/[\u0003]/g, '').replace(/ {2,}/g, m => (s.includes(m) ? m : ' '));
}
/** Numéro de téléphone saisi comme il vient → chiffres internationaux (« 0551 23 45 67 » à Alger → 213551234567). '' = vide, null = pas un vrai numéro. */
const NATIONAL = { DZ: [8, 9], ES: [9, 9], FR: [9, 9], PT: [9, 9], IT: [8, 11], TN: [8, 8], MA: [9, 9], TR: [10, 10] };
export function phoneDigits(raw, country) {
    const s = String(raw ?? '').trim();
    if (!s)
        return '';
    if (/[a-z\u0600-\u065f\u066e-\u06ef]/i.test(s))
        return null;
    const intl = /^\s*(?:\+|00)/.test(s), d = s.replace(/\(0\)/g, '').replace(/\D/g, '').replace(/^00/, ''), p = COUNTRIES[country]?.prefix ?? '213', [min, max] = NATIONAL[country] ?? [7, 12];
    const good = (x) => { const c = Object.entries(COUNTRIES).find(([, v]) => x.startsWith(v.prefix)); if (!c)
        return x.length >= 9 && x.length <= 15; const n = x.length - c[1].prefix.length, [a, b] = NATIONAL[c[0]]; return n >= a && n <= b; };
    if (intl)
        return good(d) ? d : null;
    const loc = country === 'IT' ? d : d.replace(/^0/, '');
    if (loc.length >= min && loc.length <= max && (d.startsWith('0') || !d.startsWith(p) || loc.length < p.length + min))
        return p + loc;
    return d.length >= 10 && !d.startsWith('0') && good(d) ? d : null;
}
/** 213551234567 → +213 551 23 45 67 */
export function phoneShow(d) {
    const p = [...Object.values(COUNTRIES).map(c => c.prefix), '32', '44', '49', '41', '1'].sort((a, b) => b.length - a.length).find(x => d.startsWith(x));
    if (!d)
        return '';
    if (!p)
        return `+${d}`;
    const n = d.slice(p.length);
    return `+${p} ${n.length === 9 && (p === '33') ? n.replace(/^(\d)(\d\d)(\d\d)(\d\d)(\d\d)$/, '$1 $2 $3 $4 $5') : n.length === 8 ? n.replace(/(\d\d)(?=\d)/g, '$1 ') : n.replace(/^(\d{3})(?=\d)/, '$1 ').replace(/(\d\d)(?=(\d\d)+$)/g, '$1 ').replace(/\s+/g, ' ')}`;
}
export const emailOk = (s) => /^[^\s@<>"']+@[^\s@<>"']+\.[a-z]{2,}$/i.test(s);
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
        address: str(r['address'], 200), maps_url: /^https:\/\//.test(url) ? url : '', whatsapp: phoneDigits(str(r['whatsapp'], 30), country) ?? '', phone: phoneDigits(str(r['phone'], 30), country) ?? '', email: emailOk(str(r['email'], 120)) ? str(r['email'], 120) : '', court: str(r['court'], 160),
        min_age: ageOk(r['min_age']), passport: typeof r['passport'] === 'boolean' ? r['passport'] : null, cond: cleanCond(r['cond']) };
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
