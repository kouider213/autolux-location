// Règles d'importation en Algérie : UN seul endroit. Vérifiées le 27/12/2026 (décret 23-74, article 110 de la loi de finances 2020 modifié,
// loi de finances 2027 signée le 20/12/2026, presse algérienne). Taux = fourchettes prudentes : le chiffrage écrit fait foi.
// 27/12/2026 : Dzaryx suit la loi chaque jour et écrit la règle en vigueur dans site_settings.content.import_rules (backend : integrations/import-law.ts).
// Les pages la relisent toutes les 15 minutes : calculateur, test et textes suivent sans remise en ligne. Fiche absente ou abîmée = règles ci-dessous.
import { supabase } from './db';

export const DEFAULT_RULES = { petit: 50, gros: 20, electrique: 80, cc: 1.8, age: 3, ageCcr: 5, every: 3, diesel: false, open: true, checked: '2026-12-27', log: [], doubt: null };
const NUM = { petit: [0, 100], gros: [0, 100], electrique: [0, 100], cc: [0.8, 3.5], age: [1, 10], ageCcr: [1, 10], every: [1, 10] };
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const good = (k, v) => (NUM[k] ? typeof v === 'number' && v >= NUM[k][0] && v <= NUM[k][1] : (k === 'diesel' || k === 'open') && typeof v === 'boolean');
export function cleanRules(x) {
  const o = x && typeof x === 'object' ? x : {}, r = { ...DEFAULT_RULES };
  for (const k of [...Object.keys(NUM), 'diesel', 'open']) if (good(k, o[k])) r[k] = o[k];
  if (DAY.test(o.checked || '')) r.checked = o.checked;
  r.log = (Array.isArray(o.log) ? o.log : []).filter((l) => l && good(l.key, l.to) && good(l.key, l.from) && DAY.test(l.d || '')).slice(-3).map(({ d, key, from, to }) => ({ d, key, from, to }));
  if (o.doubt && good(o.doubt.key, o.doubt.to)) r.doubt = { key: o.doubt.key, to: o.doubt.to };
  return r;
}
export async function loadImportRules() {
  if (!supabase) return DEFAULT_RULES;
  const { data, error } = await supabase.from('site_settings').select('content').eq('id', 1).single();
  if (error) throw new Error(error.message);   // la dernière page juste reste en ligne
  return cleanRules(data?.content?.import_rules);
}
const BASE = { petit: [19, 22], electrique: [8, 13], gros: [100, 125] };   // % du prix + transport avec les réductions de DEFAULT_RULES
/** Fourchette de douane d'un moteur avec la réduction en vigueur. */
export const rangeOf = (engine, R = DEFAULT_RULES) => { const k = BASE[engine] ? engine : 'petit', f = (100 - R[k]) / (100 - DEFAULT_RULES[k]); return BASE[k].map((n) => (f === 1 ? n : Math.round(n * f))); };

// Les textes sont écrits avec les règles du 27/12/2026 ; si la loi change, les chiffres sont remplacés à l'affichage.
const D = DEFAULT_RULES;
/** Phrases qui n'ont plus de sens avec la règle en vigueur (exemple chiffré, « jamais de diesel »). */
const gone = (s, R) => (R.diesel && /diesel|ديزل|diésel/i.test(s)) || (R.petit !== D.petit && /10[ ,.\u00a0]?400|1[ ,.\u00a0]?560|2[ ,.\u00a0]?272|\b416|4[ ,.\u00a0]?248|10[ ,.\u00a0]?000/.test(s));
export function adaptText(s, R) {
  if (typeof s !== 'string' || !R) return s;
  let t = s; const f = (n) => String(n).replace('.', ',');
  if (R.every !== D.every) t = t.replace(/(tous les |every |cada |كل |last |derni[èe]res? |[úu]ltimos |خلال آخر )3 /gi, `$1${R.every} `).replace(/(depuis moins de )3 ans/g, `$1${R.every} ans`);
  if (R.age !== D.age) t = t.replace(/(moins de |limite des |avant les |dépasse |under |past |turns |menos de |límite de |cumple |antes de los |أقل من |الأقل من |حد |بلوغ |تجاوزت السيارة )3( ans| years| años| سنوات|(?= during))/gi, `$1${R.age}$2`);
  if (R.ageCcr !== D.ageCcr) t = t.replace(/(moins de |jusqu[’']à |under |up to |menos de |hasta |أقل من |حتى |عمرها إلى )5( ans| years| años| سنوات)/gi, `$1${R.ageCcr}$2`);
  if (R.cc !== D.cc) t = t.replace(/1,8(?= ?(?:L|litre|litro))/g, f(R.cc)).replace(/1\.8(?= ?(?:L|litre|لتر))/g, String(R.cc));
  for (const k of ['petit', 'gros', 'electrique']) if (R[k] !== D[k]) {
    t = t.replace(new RegExp(`\\b${D[k]}( ?%)`, 'g'), `\u0001${R[k]}$1`);
    const [a, b] = BASE[k], [x, y] = rangeOf(k, R); if (k !== 'gros') t = t.replace(new RegExp(`\\b${a}( (?:à|to|y el|إلى) )${b}( ?%)`, 'g'), `\u0001${x}$1${y}$2`).replace(new RegExp(`\\b${a}( % y el )${b}( ?%)`, 'g'), `\u0001${x}$1${y}$2`);
  }
  return t.replace(/\u0001/g, '');
}
export const changed = (R) => ['petit', 'gros', 'electrique', 'cc', 'age', 'ageCcr', 'every', 'diesel', 'open'].some((k) => R[k] !== D[k]);
/** Tous les textes d'une page avec la règle en vigueur. */
export function adaptAll(v, R) {
  if (!changed(R)) return v;
  if (typeof v === 'string') return adaptText(v, R);
  if (Array.isArray(v)) return v.filter((x) => !(typeof x === 'string' && gone(x, R)) && !(x && typeof x === 'object' && typeof x.p === 'string' && gone(x.p, R)) && !(x && typeof x === 'object' && typeof x.a === 'string' && gone(x.a, R))).map((x) => adaptAll(x, R));
  return v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, k === 'href' || k === 'slug' ? x : adaptAll(x, R)])) : v;
}

const num = (v) => { const n = Number(String(v ?? '').replace(/[\s\u00a0\u202f€]/g, '').replace(',', '.')); return Number.isFinite(n) && n > 0 ? n : 0; };
/** 27/12 : notre prix comprend le transport et les papiers. Le transport ne sert donc qu'au calcul de la douane (1 200 €, repère), jamais au total montré au client. */
const TRANSPORT = 1200;
/** Douane estimée, en euros, arrondie à 50 € : une fourchette, jamais un prix ferme. null = pas de prix. */
export function estimate({ price, engine = 'petit', ccr = false }, R = DEFAULT_RULES) {
  const p = num(price); if (!p || p > 1e6) return null;
  const [a, b] = ccr ? [0, 0] : rangeOf(engine, R), r = (x) => Math.round(x / 50) * 50, base = p + TRANSPORT;
  return { base, low: r(base * a / 100), high: r(base * b / 100), totalLow: r(p + base * a / 100), totalHigh: r(p + base * b / 100) };
}
const addM = (iso, m) => { const [y, mo] = iso.split('-').map(Number), d = new Date(Date.UTC(y, mo - 1 + m, 1)); return d.toISOString().slice(0, 7); };
/**
 * Puis-je importer ? who : 'resident' | 'retour' | 'etranger' ; fuel : 'essence' | 'hybride' | 'electrique' | 'diesel' ; reg : 'AAAA-MM' ; done3y : déjà importé depuis moins de 3 ans.
 * Réponse : { level: 'ok' | 'warn' | 'no', codes: [...], limit: 'AAAA-MM' }
 */
export function check({ who, fuel, reg, done3y }, now = new Date(), R = DEFAULT_RULES) {
  const codes = []; let level = 'ok'; const no = (c) => { codes.push(c); level = 'no'; }, warn = (c) => { codes.push(c); if (level === 'ok') level = 'warn'; };
  const ccr = who === 'retour', ym = now.toISOString().slice(0, 7);
  if (who === 'etranger') no('abroad');
  if (!ccr && !R.open) no('closed');
  if (fuel === 'diesel' && !R.diesel) (ccr ? warn('dieselCcr') : no('diesel'));
  if (who === 'resident' && done3y) no('done3y');
  let limit = null;
  if (/^\d{4}-\d{2}$/.test(reg || '')) {
    limit = addM(reg, 12 * (ccr ? R.ageCcr : R.age));
    if (reg > ym) warn('future'); else if (limit <= ym) no('old'); else if (limit < addM(ym, 5)) warn('tight');
  } else warn('noDate');
  if (ccr) codes.push('ccr');
  return { level, codes, limit };
}
