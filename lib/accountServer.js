// 29/12 : accès à l'administration. Lien de secours, changement de mot de passe, d'e-mail et de nom d'utilisateur (côté serveur seulement).
import { createHash, randomInt, timingSafeEqual } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';
import { supabaseAdmin } from './supabase';
import { likeSafe } from './lookup';
import { sendEmail, accountEmail } from './email';
import { notifyTelegram } from './telegramNotify';

const SITE = 'https://fikconciergerie.com';
export const EMAIL_RE = /^[^@\s<>"']+@[^@\s<>"']+\.[^@\s<>"']{2,}$/;
export const PWD_MIN = 8;
/** null = bon, sinon la raison, dite simplement. */
export function badPassword(p, ...own) {
  const s = String(p || '');
  if (s.length < PWD_MIN) return `Mot de passe trop court : ${PWD_MIN} caractères minimum.`;
  if (s.length > 72) return 'Mot de passe trop long : 72 caractères maximum.';
  if (/^(.)\1+$/.test(s) || /^(?:12345678\d*|password\d*|motdepasse\d*|azertyui\w*|qwertyui\w*)$/i.test(s) || own.some((o) => o && s.toLowerCase() === String(o).toLowerCase())) return 'Mot de passe trop facile à deviner, choisissez-en un autre.';
  return null;
}
export const anon = () => createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Compte admin par nom d'utilisateur ou e-mail. null si ce n'est pas un compte de l'administration. */
export async function findAccount(ident) {
  const admin = supabaseAdmin(), id = String(ident || '').trim(); if (!admin || !id) return null;
  if (id.includes('@')) {
    const { data: profs } = await admin.from('profiles').select('id, name, username, is_super');
    for (const p of profs || []) { const { data } = await admin.auth.admin.getUserById(p.id); if (data?.user?.email?.toLowerCase() === id.toLowerCase()) return { ...p, user: data.user }; }
    return null;
  }
  const { data: p } = await admin.from('profiles').select('id, name, username, is_super').ilike('username', likeSafe(id)).maybeSingle();
  if (!p) return null;
  const { data } = await admin.auth.admin.getUserById(p.id);
  return data?.user ? { ...p, user: data.user } : null;
}
export async function owner() {
  const { data } = await supabaseAdmin().from('profiles').select('id, name, username, is_super').eq('is_super', true).limit(1);
  if (!data?.[0]) return null;
  const { data: u } = await supabaseAdmin().auth.admin.getUserById(data[0].id);
  return u?.user ? { ...data[0], user: u.user } : null;
}
/** Lien de secours : une seule utilisation. La page ne s'en sert qu'au moment d'enregistrer (un antivirus de messagerie qui ouvre le lien ne l'use pas). */
async function resetLink(email) {
  const { data, error } = await supabaseAdmin().auth.admin.generateLink({ type: 'recovery', email });
  const t = data?.properties?.hashed_token;
  if (error || !t) { console.error('[compte] lien', error?.message); return null; }
  return `${SITE}/reset-password?t=${encodeURIComponent(t)}`;
}
/** Mot de passe oublié → vrai e-mail. Si notre envoi tombe, l'e-mail de la base de données prend le relais. */
export async function sendReset(acc) {
  const url = await resetLink(acc.user.email);
  if (url) { const r = await sendEmail(acc.user.email, ...accountEmail('reset', { name: acc.name, url })); if (r.ok) return true; }
  const { error } = await anon().auth.resetPasswordForEmail(acc.user.email, { redirectTo: `${SITE}/reset-password` });
  if (error) console.error('[compte] secours', error.message);
  return !error;
}
/** Plus d'accès à la boîte mail, ou tout oublié → Telegram privé de Kouider + e-mail de secours s'il existe. */
export async function sendLost(acc) {
  const url = await resetLink(acc.user.email); if (!url) return false;
  const back = acc.user.app_metadata?.recovery_email;
  const [tg, ml] = await Promise.all([
    notifyTelegram(`🔐 <b>Accès à l'admin du site</b>\nQuelqu'un demande à récupérer le compte de ${esc(acc.name || acc.username)}.\n\n👤 Nom d'utilisateur : ${esc(acc.username || '—')}\n✉️ E-mail de connexion : ${esc(acc.user.email)}\n\nLe bouton ouvre la page pour choisir un nouveau mot de passe. Il marche une fois, pendant 1 heure environ.\nCe n'est pas toi ? Ne touche à rien, ton mot de passe ne change pas.`, [[{ text: '🔑 Choisir un nouveau mot de passe', url }]]),
    back ? sendEmail(back, ...accountEmail('reset', { name: acc.name, url, login: acc.username })) : null,
  ]);
  return !!(tg?.ok || ml?.ok);
}
/** Prévenu à chaque changement important : si ce n'est pas lui, il le sait tout de suite. */
export async function tellChange(acc, what, extraMail) {
  const when = new Date().toLocaleString('fr-FR', { timeZone: 'Europe/Paris', dateStyle: 'long', timeStyle: 'short' });
  await Promise.all([
    notifyTelegram(`🔐 <b>Admin du site</b> · compte de ${esc(acc.name || acc.username)}\n${esc(what)}\n${when}\n\nCe n'est pas toi ? Page de connexion → « Mot de passe oublié ».`),
    ...[...new Set([acc.user.email, extraMail].filter(Boolean))].map((to) => sendEmail(to, ...accountEmail('changed', { name: acc.name, what, when }))),
  ]).catch(() => {});
}
// ── Code à 6 chiffres envoyé à la nouvelle adresse : une faute de frappe ne peut plus enfermer dehors ──
const hash = (id, email, code) => createHash('sha256').update(`${id}|${email}|${code}|${process.env.SUPABASE_SERVICE_ROLE_KEY || ''}`).digest('hex');
export async function startCode(acc, kind, email) {
  const code = String(randomInt(100000, 1000000));
  const { error } = await supabaseAdmin().auth.admin.updateUserById(acc.id, { app_metadata: { pending: { kind, email, hash: hash(acc.id, email, code), exp: Date.now() + 20 * 60_000, tries: 0 } } });
  if (error) return false;
  const r = await sendEmail(email, ...accountEmail('code', { name: acc.name, code }));
  return !!r.ok;
}
export async function checkCode(acc, code) {
  const p = acc.user.app_metadata?.pending, set = (pending) => supabaseAdmin().auth.admin.updateUserById(acc.id, { app_metadata: { pending } });
  if (!p?.hash || p.exp < Date.now()) return { error: 'Code expiré, demandez-en un nouveau.' };
  if (p.tries >= 5) { await set(null); return { error: 'Trop d’essais, demandez un nouveau code.' }; }
  await set({ ...p, tries: p.tries + 1 });
  const a = Buffer.from(p.hash), b = Buffer.from(hash(acc.id, p.email, String(code || '').replace(/\D/g, '')));
  if (a.length !== b.length || !timingSafeEqual(a, b)) return { error: 'Code incorrect.' };
  return { kind: p.kind, email: p.email };
}
