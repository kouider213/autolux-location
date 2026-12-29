// 29/12 (Kouider : « tout modifier sans rien casser ») : corbeille 30 jours et retour en arrière. Côté serveur seulement.
// Chaque changement du site (admin, app, Telegram) appelle /api/refresh : on y compare le site à sa dernière copie.
//   une fiche qui a disparu → corbeille ; un réglage, un texte, une question, une condition ou une page qui a changé → une version de plus.
// Rangé dans app_kv (fermé au public) : site:mirror:<table>, site:trash:<id>, site:ver:<id>.
import { randomBytes } from 'node:crypto';
import { supabaseAdmin } from './supabase';

const DAY = 86_400_000, KEEP = 40, MAX = 1000;
/** Fiches du site, avec leurs photos. `del` : tables que l'admin efface sans passer par /api/refresh (clients : jamais dans une copie). */
export const TABLES = {
  cars: { label: 'Voiture à louer', name: 'name', kind: 'car', child: ['car_photos', 'car_id'] },
  vehicles_for_sale: { label: 'Véhicule à vendre', name: 'name', kind: 'sale', child: ['vehicle_sale_photos', 'vehicle_id'] },
  properties: { label: 'Bien immobilier', name: 'title', kind: 'property', child: ['property_photos', 'property_id'] },
  packs: { label: 'Pack séjour', name: 'title', kind: 'pack', child: ['pack_photos', 'pack_id'] },
  blog_posts: { label: 'Article', name: 'title_fr', kind: 'blog' },
  reviews: { label: 'Avis', name: 'client_name', kind: 'review' },
  client_leads: { label: 'Demande client', name: 'client_name', del: true },
  dossiers: { label: 'Dossier', name: 'client_name', del: true },
  import_orders: { label: 'Importation', name: 'client_name', del: true },
  cash_entries: { label: 'Écriture de comptes', name: 'label', del: true },
};
const nid = (at) => `${at.toString(36)}-${randomBytes(4).toString('hex')}`;
const get = async (a, key) => { const { data, error } = await a.from('app_kv').select('value').eq('key', key).maybeSingle(); if (error) throw new Error(error.message); try { return data ? JSON.parse(data.value) : null; } catch { return null; } };
const put = async (a, key, v, days = 0) => { const { error } = await a.from('app_kv').upsert({ key, value: JSON.stringify(v), expires_at: days ? new Date(Date.now() + days * DAY).toISOString() : null, updated_at: new Date().toISOString() }); if (error) throw new Error(error.message); };
const list = async (a, prefix) => { const { data, error } = await a.from('app_kv').select('key, value').like('key', `${prefix}%`).limit(MAX); if (error) throw new Error(error.message); return (data || []).flatMap((r) => { try { return [{ key: r.key, ...JSON.parse(r.value) }]; } catch { return []; } }); };
const all = async (a, table) => { const { data, error } = await a.from(table).select('*').limit(MAX); if (error) throw new Error(`${table} : ${error.message}`); return data || []; };
const nameOf = (table, r) => String(r[TABLES[table].name] || [r.brand, r.model].filter(Boolean).join(' ') || r.title || r.name || r.ref || r.order_ref || r.description || 'Sans nom').slice(0, 90);

/** Met une fiche à la corbeille (30 jours). */
async function bin(a, table, row, photos, by) {
  const old = (await list(a, 'site:trash:')).find((t) => t.table === table && t.row?.id === row.id); if (old) return old.key;
  const at = Date.now(), key = `site:trash:${nid(at)}`;
  await put(a, key, { at, table, by, name: nameOf(table, row), row, photos }, 30);
  return key;
}
/** Avant une suppression faite dans l'admin (demandes, dossiers, comptes) : la fiche est copiée d'abord. */
export async function binBefore(table, ids, by) {
  if (!TABLES[table]?.del && table !== 'reviews') return 0;   // un avis reçu à l'instant n'est pas encore dans la copie
  const a = supabaseAdmin(), { data, error } = await a.from(table).select('*').in('id', ids.slice(0, 50)); if (error) throw new Error(error.message);
  for (const r of data || []) await bin(a, table, r, [], by);
  return (data || []).length;
}
async function mirror(a, table, by) {
  const T = TABLES[table], rows = await all(a, table), kids = T.child ? await all(a, T.child[0]) : [];
  if (rows.length >= MAX || kids.length >= MAX) return 0;   // lecture coupée : on ne peut pas conclure qu'une fiche manque
  const now = Object.fromEntries(rows.map((r) => [r.id, { row: r, photos: kids.filter((k) => k[T.child[1]] === r.id) }]));
  const before = await get(a, `site:mirror:${table}`); let n = 0;
  for (const [id, o] of Object.entries(before || {})) if (!now[id]) { await bin(a, table, o.row, o.photos, by); n++; }
  // photos effacées juste avant la fiche : la copie garde celles d'avant tant que la fiche existe encore sans photo
  for (const [id, o] of Object.entries(now)) if (!o.photos.length && before?.[id]?.photos?.length) o.photos = before[id].photos;
  await put(a, `site:mirror:${table}`, now);
  return n;
}
// ── Réglages, textes, questions, conditions, pages ──
const SKIP = new Set(['id', 'updated_at', 'created_at']);
const strip = (rows) => rows.map((r) => Object.fromEntries(Object.entries(r).filter(([k]) => !SKIP.has(k))));
const sortBy = (rows) => strip(rows).sort((x, y) => (x.sort_order ?? x.position ?? 0) - (y.sort_order ?? y.position ?? 0) || JSON.stringify(x).localeCompare(JSON.stringify(y)));
async function state(a) {
  const [s, faq, cond, legal] = await Promise.all([a.from('site_settings').select('*').eq('id', 1).single(), all(a, 'site_faq'), all(a, 'site_conditions'), all(a, 'legal_pages')]);
  if (s.error) throw new Error(s.error.message);
  const { content, ...row } = s.data, out = {};
  for (const [k, v] of Object.entries(row)) if (!SKIP.has(k)) out[`s:${k}`] = v;
  for (const [k, v] of Object.entries(content || {})) out[`c:${k}`] = v;
  out['t:faq'] = sortBy(faq); out['t:conditions'] = sortBy(cond);
  for (const p of legal) out[`l:${p.slug}`] = strip([p])[0];
  return out;
}
const same = (x, y) => canon(x) === canon(y);
const canon = (v) => JSON.stringify(v ?? null, (_k, x) => (x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort(([p], [q]) => (p < q ? -1 : 1))) : x));
const NAMES = {
  's:whatsapp': 'WhatsApp', 's:whatsapp2': 'WhatsApp 2', 's:whatsapp3': 'WhatsApp 3', 's:email': 'E-mail', 's:phone': 'Téléphone', 's:address': 'Adresse', 's:maps_url': 'Lien Google Maps', 's:announcement': 'Bandeau d’annonce',
  's:hero_title': 'Titre de l’accueil', 's:hero_subtitle': 'Sous-titre de l’accueil', 's:hero_media_url': 'Photo ou vidéo de l’accueil', 's:logo_url': 'Logo', 's:acompte_pct': 'Acompte', 's:stat_clients': 'Nombre de clients', 's:stat_satisfaction': 'Satisfaction',
  's:chatbot_enabled': 'Assistant du site', 's:availability_mode': 'Affichage des disponibilités', 's:instagram': 'Instagram', 's:tiktok': 'TikTok', 's:facebook': 'Facebook',
  'c:rules': 'Règles de location', 'c:import_rules': 'Règles d’importation', 'c:i18n': 'Textes du site', 'c:tx': 'Textes et photos des pages', 'c:email2': '2e e-mail', 'c:company': 'Société', 'c:equip': 'Options', 'c:phones': 'Téléphones', 'c:hours': 'Horaires',
  't:faq': 'Questions fréquentes', 't:conditions': 'Conditions de location', 'l:cgv': 'Page CGV', 'l:a-propos': 'Page À propos', 'l:mentions-legales': 'Mentions légales', 'l:confidentialite': 'Confidentialité',
};
const label = (k) => NAMES[k] || (k.startsWith('l:') ? `Page ${k.slice(2)}` : k.slice(2));
const short = (v) => { if (v === undefined || v === null || v === '' || (Array.isArray(v) && !v.length)) return 'vide'; if (typeof v === 'boolean') return v ? 'oui' : 'non'; if (Array.isArray(v)) return `${v.length} élément${v.length > 1 ? 's' : ''}`; if (typeof v === 'object') return `${Object.keys(v).length} réglage${Object.keys(v).length > 1 ? 's' : ''}`; return String(v).slice(0, 120); };
/** Détail d'un groupe : seulement ce qui change dedans. */
function inside(x, y) {
  if (!x || !y || typeof x !== 'object' || typeof y !== 'object' || Array.isArray(x) || Array.isArray(y)) return [];
  return [...new Set([...Object.keys(x), ...Object.keys(y)])].filter((k) => !same(x[k], y[k])).slice(0, 6).map((k) => ({ what: k.slice(0, 60), from: short(x[k]?.fr ?? x[k]), to: short(y[k]?.fr ?? y[k]) }));
}
const diff = (x, y) => [...new Set([...Object.keys(x), ...Object.keys(y)])].filter((k) => !same(x[k], y[k])).map((k) => ({ key: k, label: label(k), from: short(x[k]), to: short(y[k]), more: inside(x[k], y[k]) }));

async function version(a, by) {
  const now = await state(a), last = await get(a, 'site:last');
  if (last && !diff(last, now).length) return 0;
  if (last) {   // on garde l'état D'AVANT : c'est lui qu'on remet
    const at = Date.now();
    await put(a, `site:ver:${nid(at)}`, { at, by, before: Object.fromEntries(diff(last, now).map((d) => [d.key, last[d.key] ?? null])), changes: diff(last, now) }, 180);
    const old = (await list(a, 'site:ver:')).sort((p, q) => q.at - p.at).slice(KEEP); if (old.length) await a.from('app_kv').delete().in('key', old.map((o) => o.key));
  }
  await put(a, 'site:last', now);
  return 1;
}
let queue = Promise.resolve();
/** Appelé après chaque changement du site. `kind` vide = tout regarder. Jamais bloquant pour l'appelant. */
export function record(kind, by = 'Admin') {
  const run = async () => {
    const a = supabaseAdmin(); if (!a) return null;
    for (const [t, T] of Object.entries(TABLES)) if (!T.del && (!kind || T.kind === kind)) await mirror(a, t, by).catch((e) => console.error('[historique]', e.message));
    if (!kind || kind === 'settings') await version(a, by).catch((e) => console.error('[historique]', e.message));
    return true;
  };
  queue = queue.then(run, run); return queue;
}
export async function overview() {
  const a = supabaseAdmin(), now = Date.now();
  const [trash, vers] = await Promise.all([list(a, 'site:trash:'), list(a, 'site:ver:')]);
  const old = trash.filter((t) => now - t.at > 30 * DAY); if (old.length) await a.from('app_kv').delete().in('key', old.map((o) => o.key));
  return {
    trash: trash.filter((t) => now - t.at <= 30 * DAY).sort((x, y) => y.at - x.at).map((t) => ({ key: t.key, at: t.at, by: t.by, name: t.name, type: TABLES[t.table]?.label || t.table, photos: t.photos?.length || 0, days: Math.max(1, Math.ceil(30 - (now - t.at) / DAY)) })),
    versions: vers.sort((x, y) => y.at - x.at).map((v) => ({ key: v.key, at: v.at, by: v.by, changes: v.changes })),
  };
}
/** Remet une fiche. Une colonne disparue depuis est ignorée ; une fiche déjà revenue n'est jamais écrasée. */
export async function restoreRow(key) {
  const a = supabaseAdmin(), t = await get(a, key), T = t && TABLES[t.table]; if (!T) throw new Error('Cette fiche n’est plus dans la corbeille.');
  const { data: there, error: e0 } = await a.from(t.table).select('id').eq('id', t.row.id).maybeSingle(); if (e0) throw new Error(e0.message);
  if (!there) {
    const row = { ...t.row };
    for (const [k, target] of [['car_id', 'cars'], ['property_id', 'properties'], ['booking_id', 'bookings']]) if (row[k]) { const { data } = await a.from(target).select('id').eq('id', row[k]).maybeSingle(); if (!data) row[k] = null; }
    const { error } = await a.from(t.table).insert(row); if (error) throw new Error(error.message);
    if (T.child && t.photos?.length) { const { error: e2 } = await a.from(T.child[0]).insert(t.photos); if (e2) console.error('[historique] photos', e2.message); }
  }
  await a.from('app_kv').delete().eq('key', key);
  return { kind: T.kind || null, name: t.name };
}
/** Remet les éléments choisis d'une version. L'état actuel est gardé avant : un retour en arrière s'annule aussi. */
export async function restoreVersion(key, keys, by) {
  const a = supabaseAdmin(), v = await get(a, key); if (!v) throw new Error('Cette version n’existe plus.');
  const want = keys.filter((k) => Object.hasOwn(v.before, k)); if (!want.length) throw new Error('Choisissez au moins une ligne.');
  await version(a, by);
  const { data: cur, error } = await a.from('site_settings').select('*').eq('id', 1).single(); if (error) throw new Error(error.message);
  const patch = {}, content = { ...(cur.content || {}) }; let c = false;
  for (const k of want) {
    const id = k.slice(2), x = v.before[k];
    if (k.startsWith('s:')) { if (id in cur) patch[id] = x; }
    else if (k.startsWith('c:')) { c = true; if (x === null) delete content[id]; else content[id] = x; }
    else if (k.startsWith('l:')) { const r = x ? await a.from('legal_pages').upsert({ ...x, slug: id, updated_at: new Date().toISOString() }, { onConflict: 'slug' }) : await a.from('legal_pages').delete().eq('slug', id); if (r.error) throw new Error(r.error.message); }
    else {   // questions, conditions : on écrit les anciennes, puis on enlève les actuelles
      const table = id === 'faq' ? 'site_faq' : 'site_conditions', now = await all(a, table);
      if (!x?.length) throw new Error('Cette liste était vide : rien à remettre.');
      const ins = await a.from(table).insert(x); if (ins.error) throw new Error(ins.error.message);
      if (now.length) { const del = await a.from(table).delete().in('id', now.map((r) => r.id)); if (del.error) throw new Error(del.error.message); }
    }
  }
  if (c) patch.content = content;
  if (Object.keys(patch).length) { const r = await a.from('site_settings').update({ ...patch, updated_at: new Date().toISOString() }).eq('id', 1); if (r.error) throw new Error(r.error.message); }
  await version(a, `${by} (retour en arrière)`);
  return want.map(label);
}
export async function forget(key) { if (!/^site:trash:/.test(key)) throw new Error('Introuvable'); const { error } = await supabaseAdmin().from('app_kv').delete().eq('key', key); if (error) throw new Error(error.message); }
