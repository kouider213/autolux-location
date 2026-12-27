// Règles d'importation en Algérie : UN seul endroit. Vérifiées le 27/12/2026 (décret 23-74, article 110 de la loi de finances 2020 modifié,
// loi de finances 2027 signée le 20/12/2026, presse algérienne). Taux = fourchettes prudentes : le chiffrage écrit fait foi.
export const RULES_DATE = '2026-12-27';
export const ENGINES = { petit: [19, 22], electrique: [8, 13], gros: [100, 125] };   // % du prix + transport, réduction déjà comptée
export const AGE = { moins3: 3, ccr: 5 };

const num = (v) => { const n = Number(String(v ?? '').replace(/[\s\u00a0\u202f€]/g, '').replace(',', '.')); return Number.isFinite(n) && n > 0 ? n : 0; };
/** Douane estimée, en euros, arrondie à 50 € : une fourchette, jamais un prix ferme. null = pas de prix. */
export function estimate({ price, transport, engine = 'petit', ccr = false }) {
  const p = num(price), t = num(transport); if (!p || p > 1e6) return null;
  const [a, b] = ccr ? [0, 0] : ENGINES[engine] || ENGINES.petit, r = (x) => Math.round(x / 50) * 50, base = p + t;
  return { base, low: r(base * a / 100), high: r(base * b / 100), totalLow: r(base + base * a / 100), totalHigh: r(base + base * b / 100), noTransport: !t };
}
const addM = (iso, m) => { const [y, mo] = iso.split('-').map(Number), d = new Date(Date.UTC(y, mo - 1 + m, 1)); return d.toISOString().slice(0, 7); };
/**
 * Puis-je importer ? who : 'resident' | 'retour' | 'etranger' ; fuel : 'essence' | 'hybride' | 'electrique' | 'diesel' ; reg : 'AAAA-MM' ; done3y : déjà importé depuis moins de 3 ans.
 * Réponse : { level: 'ok' | 'warn' | 'no', codes: [...], limit: 'AAAA-MM' }
 */
export function check({ who, fuel, reg, done3y }, now = new Date()) {
  const codes = []; let level = 'ok'; const no = (c) => { codes.push(c); level = 'no'; }, warn = (c) => { codes.push(c); if (level === 'ok') level = 'warn'; };
  const ccr = who === 'retour', ym = now.toISOString().slice(0, 7);
  if (who === 'etranger') no('abroad');
  if (fuel === 'diesel') (ccr ? warn('dieselCcr') : no('diesel'));
  if (who === 'resident' && done3y) no('done3y');
  let limit = null;
  if (/^\d{4}-\d{2}$/.test(reg || '')) {
    limit = addM(reg, 12 * (ccr ? AGE.ccr : AGE.moins3));
    if (reg > ym) warn('future'); else if (limit <= ym) no('old'); else if (limit < addM(ym, 5)) warn('tight');
  } else warn('noDate');
  if (ccr) codes.push('ccr');
  return { level, codes, limit };
}
