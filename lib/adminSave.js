// 28/12 : remplacer une liste (photos, questions, conditions) sans jamais pouvoir la perdre.
// Avant : tout effacer PUIS réécrire — une coupure entre les deux vidait la liste, et l'écran disait quand même « enregistré ».
// Maintenant : on écrit les nouvelles lignes, et seulement si c'est réussi on enlève les anciennes.
import { supabase } from './supabase';

export async function replaceRows(table, rows, filter = null) {
  const only = (q) => (filter ? q.eq(filter[0], filter[1]) : q);
  const old = await only(supabase.from(table).select('id'));
  if (old.error) throw new Error(old.error.message);
  if (rows.length) { const ins = await supabase.from(table).insert(rows); if (ins.error) throw new Error(ins.error.message); }
  const ids = (old.data || []).map((x) => x.id);
  if (ids.length) { const del = await supabase.from(table).delete().in('id', ids); if (del.error) throw new Error(del.error.message); }
}
/** Une écriture simple : lève une vraie erreur au lieu de laisser croire que c'est fait. */
export async function must(q) { const r = await q; if (r.error) throw new Error(r.error.message); return r.data; }
