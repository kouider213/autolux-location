// 29/12 : caution et durée minimum d'UN véhicule réglées depuis sa fiche de l'admin. Même endroit que Dzaryx (site_settings.content.rules.cars) :
// changé ici = changé dans Dzaryx, les contrats et les réponses aux clients, et l'inverse.
import { must } from './adminSave';
import { cleanCond } from './agencies';
const read = async (db) => (await must(db.from('site_settings').select('content').eq('id', 1).single())) || {};
const row = (r) => (r && 'data' in r ? r.data : r) || {};
export async function loadCarConds(db) { return row(await read(db)).content?.rules?.cars || {}; }
/** patch : { deposit, min_days } ; '' ou null = comme les autres véhicules. name sert aux exceptions affichées. */
export async function saveCarCond(db, id, name, patch) {
  const content = row(await read(db)).content || {}, rules = content.rules || {}, cars = { ...(rules.cars || {}) }, old = cars[id] || {}, cond = { ...(old.cond || {}) };
  for (const [k, v] of Object.entries(patch)) { if (v === '' || v == null) delete cond[k]; else { const c = cleanCond({ [k]: v }); if (!(k in c)) throw new Error('valeur impossible'); cond[k] = c[k]; } }
  const next = { ...old, name, ...(Object.keys(cond).length ? { cond } : {}) }; if (!Object.keys(cond).length) delete next.cond;
  if (next.cond || next.min_age != null || next.passport != null) cars[id] = next; else delete cars[id];
  if (JSON.stringify(cars) === JSON.stringify(rules.cars || {})) return;
  await must(db.from('site_settings').update({ content: { ...content, rules: { ...rules, cars } } }).eq('id', 1));
}
/** Véhicule supprimé : ses conditions partent avec lui (sinon le site annoncerait l'exception d'un véhicule qui n'existe plus). */
export async function forgetCarCond(db, id) {
  const content = row(await read(db)).content || {}, cars = { ...(content.rules?.cars || {}) }, equip = { ...(content.equip || {}) };
  if (!cars[id] && !equip[id]) return;
  delete cars[id]; delete equip[id];
  await must(db.from('site_settings').update({ content: { ...content, ...(content.rules ? { rules: { ...content.rules, cars } } : {}), ...(content.equip ? { equip } : {}) } }).eq('id', 1));
}
