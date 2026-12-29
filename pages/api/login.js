// Connexion par nom d'utilisateur ou e-mail, faite ici : l'adresse e-mail liée à un nom n'est jamais renvoyée (29/12, avant : /api/resolve-login la donnait à tout le monde).
import { createClient } from '@supabase/supabase-js';
import { supabaseAdmin } from '../../lib/supabase';
import { likeSafe, tooMany } from '../../lib/lookup';

async function emailOf(ident) {
  if (ident.includes('@')) return ident;
  const admin = supabaseAdmin(); if (!admin) return null;
  const { data: prof } = await admin.from('profiles').select('id').ilike('username', likeSafe(ident)).maybeSingle();
  if (!prof) return null;
  const { data: u } = await admin.auth.admin.getUserById(prof.id);
  return u?.user?.email || null;
}
export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Méthode non autorisée' });
  res.setHeader('Cache-Control', 'no-store');
  const ident = String(req.body?.identifier || '').trim().slice(0, 120), password = String(req.body?.password || '');
  if (!ident) return res.status(400).json({ error: 'identifiant requis' });
  if (tooMany(req, 'login', 12)) return res.status(429).json({ error: 'trop d’essais' });
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return res.status(500).json({ error: 'config serveur' });
  const sb = createClient(url, key, { auth: { persistSession: false } }), email = await emailOf(ident).catch(() => null);
  if (req.body?.forgot) {   // même réponse que le compte existe ou non
    if (email) await sb.auth.resetPasswordForEmail(email, { redirectTo: 'https://fikconciergerie.com/reset-password' }).catch(() => {});
    return res.status(200).json({ ok: true });
  }
  const { data, error } = email && password ? await sb.auth.signInWithPassword({ email, password }) : { error: true };
  if (error || !data?.session) return res.status(401).json({ error: 'Identifiant ou mot de passe incorrect' });
  return res.status(200).json({ access_token: data.session.access_token, refresh_token: data.session.refresh_token });
}
