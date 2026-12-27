// 27/12 : réservations des biens à louer. Une ligne par réservation dans app_kv (« immo:bk:<bien>:<réservation> »), lisible par le serveur seulement.
// Tout passe par ici : site, boutons Telegram, app et Dzaryx. Une demande ne bloque pas les dates, un accord oui.
import crypto from 'crypto';
import { PUBLIC_PROP, isOpen, money } from './listing';
import { badStay, isDay, isRental, lengthTxt, nights, quote, todayDz } from './stay';

const PRE = 'immo:bk:', SITE = 'https://fikconciergerie.com';
export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const HOLDS = ['CONFIRMED', 'BLOCKED'];
export class StayError extends Error { constructor(code, msg, status = 400) { super(msg || code); this.code = code; this.status = status; } }
const oops = (e) => { if (e) throw new StayError('base', 'La base ne répond pas, rien n\'a été changé.', 503); };
const cut = (v, n) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, n) || null;
const fr = (d) => `${d.slice(8, 10)}/${d.slice(5, 7)}/${d.slice(0, 4)}`;

async function rows(admin, like) {
  const data = [];   // par pages : la base ne rend jamais plus de 1000 lignes, une réservation oubliée = deux clients aux mêmes dates
  for (let i = 0; i < 50; i++) {
    const { data: d, error } = await admin.from('app_kv').select('key, value').like('key', like).order('key').range(i * 1000, i * 1000 + 999);
    oops(error); data.push(...(d || [])); if ((d || []).length < 1000) break;
  }
  return data.map((r) => { try { return JSON.parse(r.value); } catch { return null; } }).filter((b) => b?.id);
}
export const listStays = (admin, property) => rows(admin, `${PRE}${property || '%'}${property ? ':%' : ''}`);
export async function getStay(admin, id) { return UUID.test(String(id || '')) ? (await rows(admin, `${PRE}%:${String(id).toLowerCase()}`))[0] || null : null; }
async function save(admin, b) {
  const { error } = await admin.from('app_kv').upsert({ key: `${PRE}${b.property_id}:${b.id}`, value: JSON.stringify(b), expires_at: null, updated_at: new Date().toISOString() });
  oops(error); return b;
}
const spans = (l, not) => l.filter((b) => HOLDS.includes(b.status) && b.id !== not).map((b) => ({ from: b.from, to: b.to }));
/** Dates prises, sans nom ni raison. Un bien → liste ; tous → { bien: liste }. */
export async function busyOf(admin, property) {
  const today = todayDz(), l = (await listStays(admin, property)).filter((b) => b.to > today);
  if (property) return spans(l).sort((a, b) => a.from.localeCompare(b.from));
  const out = {}; for (const b of l) if (HOLDS.includes(b.status)) (out[b.property_id] ??= []).push({ from: b.from, to: b.to });
  return out;
}
async function property(admin, id) {
  if (!UUID.test(String(id || ''))) throw new StayError('bien', 'Bien introuvable', 404);
  const { data, error } = await admin.from('properties').select(PUBLIC_PROP).eq('id', id).maybeSingle();
  oops(error); if (!data) throw new StayError('bien', 'Bien introuvable', 404);
  return data;
}
const phoneKey = (s) => String(s || '').replace(/\D/g, '').slice(-8);

/** Demande d'un client depuis le site. Envoyée deux fois = une seule réservation. */
export async function requestStay(admin, b) {
  const p = await property(admin, b.property_id);
  if (!isRental(p) || !isOpen(p)) throw new StayError('ferme', 'Ce bien n\'est pas à louer en ce moment', 409);
  const name = cut(b.name, 80), phone = cut(b.phone, 30), email = cut(b.email, 120);
  if (!name || phoneKey(phone).length < 8 || (email && !/^\S+@\S+\.\S+$/.test(email))) throw new StayError('contact', 'Nom et numéro obligatoires');
  const all = await listStays(admin, p.id), why = badStay(p, spans(all), b.from, b.to);
  if (why) throw new StayError(why, why, why === 'pris' ? 409 : 400);
  const mine = all.filter((x) => x.status === 'PENDING' && phoneKey(x.phone) === phoneKey(phone));
  const same = mine.find((x) => x.from === b.from && x.to === b.to);
  if (same) return { stay: same, property: p, again: true };
  if (mine.length >= 5) throw new StayError('trop', 'Trop de demandes en attente', 429);
  const q = quote(p, b.from, b.to), guests = Math.round(Number(b.guests));
  const stay = await save(admin, { id: crypto.randomUUID(), property_id: p.id, title: p.title, status: 'PENDING', from: b.from, to: b.to, unit: q.unit, n: q.n, total: q.total, currency: p.currency || 'DZD',
    name, phone, email, guests: guests > 0 && guests < 60 ? guests : null, notes: String(b.notes || '').trim().slice(0, 1000) || null, lang: ['fr', 'ar', 'en', 'es'].includes(b.lang) ? b.lang : 'fr', source: 'site', created_at: new Date().toISOString() });
  return { stay, property: p, again: false };
}
/** Ajout par Kouider (app, Telegram) : réservation déjà d'accord, ou simple blocage (travaux, propriétaire, loué ailleurs). */
export async function addStay(admin, b, block) {
  const p = await property(admin, b.property_id);
  if (!isRental(p)) throw new StayError('vente', `« ${p.title} » est à vendre, pas à louer.`);
  if (!isDay(b.from) || !isDay(b.to) || b.to <= b.from || nights(b.from, b.to) > 1100 || b.to <= todayDz()) throw new StayError('dates', 'Dates pas bonnes : le départ doit être après l\'arrivée, et pas déjà passé.');
  if (!block && !cut(b.name, 80)) throw new StayError('contact', 'Il me faut le nom du client.');
  await free(admin, p.id, b.from, b.to);
  const q = quote(p, b.from, b.to), exact = q.unit === 'jour' || q.whole, given = b.total == null || b.total === '' ? NaN : Number(b.total);
  const now = new Date().toISOString();
  const s = await hold(admin, { id: crypto.randomUUID(), property_id: p.id, title: p.title, status: block ? 'BLOCKED' : 'CONFIRMED', from: b.from, to: b.to, unit: exact ? q.unit : 'jour', n: exact ? q.n : nights(b.from, b.to),
    total: block ? null : given >= 0 ? given : exact ? q.total : null, currency: b.currency === 'EUR' || b.currency === 'DZD' ? b.currency : p.currency || 'DZD', name: cut(b.name, 80), phone: cut(b.phone, 30), email: null,
    guests: null, notes: cut(b.notes, 300), lang: 'fr', source: cut(b.source, 20) || 'dzaryx', created_at: now, held_at: now });
  return { stay: s, property: p };
}
async function free(admin, pid, from, to, not) {
  const hit = (await listStays(admin, pid)).find((b) => HOLDS.includes(b.status) && b.id !== not && from < b.to && to > b.from);
  if (hit) throw new StayError('pris', `Déjà pris du ${fr(hit.from)} au ${fr(hit.to)}${hit.name ? ` (${hit.name})` : hit.status === 'BLOCKED' ? ' (bloqué)' : ''}. Rien n'a été changé.`, 409);
}
/** Écrit, puis relit : deux accords à la même seconde, seul le premier reste. */
async function hold(admin, b, back) {
  await save(admin, b);
  const rival = (await listStays(admin, b.property_id)).find((x) => x.id !== b.id && HOLDS.includes(x.status) && b.from < x.to && b.to > x.from && `${x.held_at}${x.id}` < `${b.held_at}${b.id}`);
  if (!rival) return b;
  if (back) await save(admin, back); else await admin.from('app_kv').delete().eq('key', `${PRE}${b.property_id}:${b.id}`);
  throw new StayError('pris', `Ces dates viennent d'être prises (du ${fr(rival.from)} au ${fr(rival.to)}). Rien n'a été changé.`, 409);
}
/** accept | refuse | cancel. Déjà fait = on le dit, on ne le refait pas. */
export async function decideStay(admin, id, action) {
  const b = await getStay(admin, id);
  if (!b) throw new StayError('introuvable', 'Réservation introuvable', 404);
  const want = { accept: 'CONFIRMED', refuse: 'REJECTED', cancel: 'CANCELLED' }[action];
  if (!want) throw new StayError('action', 'Action inconnue');
  if (b.status === want) return { stay: b, already: true };
  if (action === 'cancel' ? !['PENDING', 'CONFIRMED', 'BLOCKED'].includes(b.status) : b.status !== 'PENDING') throw new StayError('deja', `Déjà traitée : ${STATUS_FR[b.status] || b.status}`, 409);
  if (action === 'accept') {
    if (b.to <= todayDz()) throw new StayError('dates', 'Ces dates sont déjà passées.');
    await free(admin, b.property_id, b.from, b.to, b.id);
    return { stay: await hold(admin, { ...b, status: want, held_at: new Date().toISOString() }, b), already: false };
  }
  return { stay: await save(admin, { ...b, status: want, closed_at: new Date().toISOString() }), already: false };
}
/** L'agenda répond après quelques secondes : relire avant d'écrire, sinon une annulation faite entre-temps serait effacée. Rend l'état actuel. */
export async function noteEvent(admin, b, event_id) { return save(admin, { ...((await getStay(admin, b.id)) || b), event_id }); }
export const STATUS_FR = { PENDING: 'en attente', CONFIRMED: 'confirmée', BLOCKED: 'bloqué', REJECTED: 'refusée', CANCELLED: 'annulée' };
export const stayLink = (id, lang) => `${SITE}/suivi-sejour/${id}${lang && lang !== 'fr' ? `?lang=${lang}` : ''}`;
export const totalTxt = (b) => (b.total ? money(b.total, b.currency) : null);
export const lenTxt = (b, lang) => lengthTxt(b.n, b.unit, lang);
