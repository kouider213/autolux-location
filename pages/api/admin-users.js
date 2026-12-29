// Gestion des comptes admin — réservé à l'admin SUPRÊME (is_super).
// Actions: list | create | send-link | reset-password | update-email | update-profile | delete.
// Les mots de passe ne sont JAMAIS lisibles (chiffrés) — on peut seulement en définir un nouveau.
import { createClient } from '@supabase/supabase-js';
import { randomBytes } from 'node:crypto';
import { EMAIL_RE, badPassword, sendReset } from '../../lib/accountServer';
import { likeSafe } from '../../lib/lookup';
import { supabaseAdmin } from '../../lib/supabase';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Méthode non autorisée' });

  const admin = supabaseAdmin();
  if (!admin) return res.status(500).json({ error: 'config serveur manquante' });

  // 1) Authentifie l'appelant
  const token = (req.headers.authorization || '').replace('Bearer ', '');
  if (!token) return res.status(401).json({ error: 'non autorisé' });
  const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
  const { data: u } = await sb.auth.getUser(token);
  if (!u?.user) return res.status(401).json({ error: 'non autorisé' });

  // 2) Vérifie qu'il est admin suprême
  const { data: me } = await admin.from('profiles').select('is_super, role').eq('id', u.user.id).single();
  if (!me?.is_super) return res.status(403).json({ error: 'Réservé à l’administrateur principal.' });

  const { action, payload = {} } = req.body || {};

  try {
    if (action === 'list') {
      const { data: list } = await admin.auth.admin.listUsers({ page: 1, perPage: 200 });
      const { data: profs } = await admin.from('profiles').select('id, name, role, username, is_super');
      const byId = Object.fromEntries((profs || []).map(p => [p.id, p]));
      const users = (list?.users || []).map(usr => {
        const p = byId[usr.id] || {};
        return { id: usr.id, email: usr.email, name: p.name || '', role: p.role || 'admin', username: p.username || '', is_super: !!p.is_super, last_sign_in: usr.last_sign_in_at };
      }).filter(x => byId[x.id]); // uniquement les comptes admin (présents dans profiles)
      return res.status(200).json({ ok: true, users });
    }

    const { id } = payload, no = (error) => res.status(400).json({ error });
    const name = payload.name === undefined ? undefined : String(payload.name).trim().slice(0, 60), username = payload.username === undefined ? undefined : String(payload.username || '').trim().slice(0, 40);
    if (username) {   // deux comptes au même nom : plus personne ne pourrait entrer avec
      if (/[@\s]/.test(username)) return no('Nom d’utilisateur : sans espace ni @.');
      const { data: same } = await admin.from('profiles').select('id').ilike('username', likeSafe(username)); if ((same || []).some((x) => x.id !== id)) return no('Ce nom d’utilisateur est déjà pris.');
    }
    const email = payload.email === undefined ? undefined : String(payload.email).trim().toLowerCase();
    if (email !== undefined && !EMAIL_RE.test(email)) return no('Cette adresse e-mail n’est pas valable.');
    const said = (e) => (/already|exist|registered/i.test(e.message) ? 'Cette adresse sert déjà à un autre compte.' : e.message);

    // La personne choisit son mot de passe avec le lien reçu : il ne circule jamais.
    if (action === 'create') {
      if (!email || !name) return no('Nom et e-mail obligatoires.');
      const { data: created, error } = await admin.auth.admin.createUser({ email, password: randomBytes(24).toString('base64url'), email_confirm: true });
      if (error) return no(said(error));
      const { error: pe } = await admin.from('profiles').insert({ id: created.user.id, name, role: 'admin', username: username || null, is_super: false });
      if (pe) { await admin.auth.admin.deleteUser(created.user.id); return no(pe.message); }
      const sent = await sendReset({ id: created.user.id, name, username, user: created.user }).catch(() => false);
      return res.status(200).json({ ok: true, id: created.user.id, sent });
    }

    // Tout le reste vise un compte de l'équipe, jamais l'admin principal (lui passe par « Mon compte », avec son mot de passe).
    if (['send-link', 'reset-password', 'update-email', 'update-profile', 'delete'].includes(action)) {
      const { data: t } = id ? await admin.from('profiles').select('id, name, username, is_super').eq('id', id).maybeSingle() : { data: null };
      if (!t) return no('Ce compte n’existe plus.');
      if (t.is_super) return no('Le compte principal se gère dans « Mon compte ».');
      let error = null;
      if (action === 'send-link') { const { data: g } = await admin.auth.admin.getUserById(id); if (!g?.user || !(await sendReset({ ...t, user: g.user }))) return no('L’e-mail n’est pas parti. Vérifiez l’adresse.'); }
      if (action === 'reset-password') { const bad = badPassword(payload.password, t.username); if (bad) return no(bad); ({ error } = await admin.auth.admin.updateUserById(id, { password: payload.password })); }
      if (action === 'update-email') { if (!email) return no('E-mail obligatoire.'); ({ error } = await admin.auth.admin.updateUserById(id, { email, email_confirm: true })); }
      if (action === 'update-profile') {
        const patch = { ...(name ? { name } : {}), ...(username !== undefined ? { username: username || null } : {}) };
        if (!Object.keys(patch).length) return no('Rien à modifier.');
        ({ error } = await admin.from('profiles').update(patch).eq('id', id));
      }
      if (action === 'delete') {   // l'accès est coupé d'abord (sans profil, plus aucune page ne s'ouvre), puis le compte part
        ({ error } = await admin.from('profiles').delete().eq('id', id));
        if (!error) ({ error } = await admin.auth.admin.deleteUser(id));
      }
      return error ? no(said(error)) : res.status(200).json({ ok: true });
    }

    return res.status(400).json({ error: 'action inconnue' });
  } catch (e) {
    return res.status(500).json({ error: e.message });
  }
}
