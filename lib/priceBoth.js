// 27/12 : deux prix (dinars ET euros) sur les annonces que Kouider a choisies. Le vrai prix reste celui de l'annonce ;
// l'autre est calculé au taux du marché que Dzaryx relève chaque jour. Pas de taux récent = un seul prix, jamais un prix faux.
import { useEffect, useState } from 'react';
import { money } from './listing';

export const MAX_AGE = 10 * 86_400_000;
export const goodRate = (r, now = Date.now()) => { const eur = Number(r?.eur), at = Date.parse(r?.at); return eur >= 150 && eur <= 600 && now - at < MAX_AGE ? eur : null; };
const step = (v, l) => { for (const [max, s] of l) if (v < max) return s; return l[l.length - 1][1]; };
/** Montant dans l'autre monnaie, arrondi comme on parle (218,18 € → 220 €). */
export function convert(n, from, rate) {
  const a = Number(n); if (!(a > 0) || !(rate > 0)) return null;
  const eur = from === 'EUR', v = eur ? a * rate : a / rate;
  const s = eur ? step(v, [[2000, 10], [20_000, 100], [200_000, 500], [2_000_000, 5000], [Infinity, 10_000]]) : step(v, [[10, 0.1], [200, 1], [2000, 5], [10_000, 10], [100_000, 50], [Infinity, 100]]);
  return { n: Math.round(Math.round(v / s) * s * 10) / 10, cur: eur ? 'DZD' : 'EUR' };
}
let data = null, at = 0, wait = null;
function load() {
  if (data && Date.now() - at < 5 * 60_000) return Promise.resolve(data);
  wait ??= fetch('/api/price-both').then((r) => (r.ok ? r.json() : null)).then((d) => { data = d?.rate ? d : { rate: null, ids: [] }; at = Date.now(); return data; }).catch(() => data).finally(() => { wait = null; });
  return wait;
}
/** Renvoie une fonction (annonce, montant, monnaie) → « ≈ 220 € » ou null. */
export function usePriceBoth() {
  const [d, setD] = useState(null);   // rien au premier affichage : même page que celle du serveur
  useEffect(() => { let on = true; load().then((x) => { if (on && x) setD(x); }); return () => { on = false; }; }, []);
  return (id, amount, cur) => { if (!d?.rate || !d.ids.includes(String(id))) return null; const c = convert(amount, cur, d.rate); return c && `≈\u00a0${money(c.n, c.cur)}`; };
}
