// Mon compte (admin connecté) et nouveau mot de passe par lien de secours. Voir lib/accountServer.js.
import { supabaseAdmin } from '../../lib/supabase';
import { likeSafe, tooMany } from '../../lib/lookup';
import { EMAIL_RE, anon, badPassword, checkCode, startCode, tellChange } from '../../lib/accountServer';

const no = (res, status, error) => res.status(status).json({ error });
export default async function handler(req, res) {
  if (req.method !== 'POST') return no(res, 405, 'Méthode non autorisée');
  res.setHeader('Cache-Control', 'no-store');
  const admin = supabaseAdmin(); if (!admin) return no(res, 500, 'Configuration du serveur manquante');
  const { action, ...b } = req.body || {};
  try {
    // ── Lien de secours reçu par e-mail ou Telegram ──
    if (action === 'reset') {
      if (tooMany(req, 'reset', 15)) return no(res, 429, 'Trop d’essais. Réessayez dans 10 minutes.');
      const bad = badPassword(b.password); if (bad) return no(res, 400, bad);   // avant d'utiliser le lien, qui ne marche qu'une fois
      const { data, error } = await anon().auth.verifyOtp({ token_hash: String(b.token || ''), type: 'recovery' });
      if (error || !data?.user) return no(res, 400, 'Ce lien a déjà servi ou il est trop vieux. Demandez-en un nouveau.');
      const { data: p } = await admin.from('profiles').select('id, name, username, is_super').eq('id', data.user.id).maybeSingle();
      if (!p) return no(res, 403, 'Ce compte n’a pas accès à l’administration.');
      const { error: e2 } = await admin.auth.admin.updateUserById(p.id, { password: b.password });
      if (e2) return no(res, 400, e2.message);
      if (data.session) await admin.auth.admin.signOut(data.session.access_token, 'global').catch(() => {});   // partout ailleurs : déconnecté
      await tellChange({ ...p, user: data.user }, 'Mot de passe changé avec un lien de secours.');
      const { data: s } = await anon().auth.signInWithPassword({ email: data.user.email, password: b.password });
      return res.status(200).json({ ok: true, access_token: s?.session?.access_token, refresh_token: s?.session?.refresh_token });
    }

    // ── Connecté ──
    const token = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '');
    const { data: u } = token ? await anon().auth.getUser(token) : { data: null };
    if (!u?.user) return no(res, 401, 'Session expirée, reconnectez-vous.');
    const { data: full } = await admin.auth.admin.getUserById(u.user.id);
    const { data: p } = await admin.from('profiles').select('id, name, username, role, is_super').eq('id', u.user.id).maybeSingle();
    if (!p || !full?.user) return no(res, 403, 'Ce compte n’a pas accès à l’administration.');
    const acc = { ...p, user: full.user }, meta = full.user.app_metadata || {};
    const view = (x = {}) => ({ ok: true, me: { email: acc.user.email, name: acc.name, username: acc.username || '', is_super: !!acc.is_super, recovery_email: meta.recovery_email || '', telegram: !!acc.is_super, people: ['Kouider', 'Houari'], pending: meta.pending && meta.pending.exp > Date.now() ? { kind: meta.pending.kind, email: meta.pending.email } : null, ...x } });
    if (action === 'me') return res.status(200).json(view());

    if (action === 'code') {
      const r = await checkCode(acc, b.code); if (r.error) return no(res, 400, r.error);
      if (r.kind === 'login') {
        const old = acc.user.email;
        const { error } = await admin.auth.admin.updateUserById(acc.id, { email: r.email, email_confirm: true, app_metadata: { pending: null } });
        if (error) return no(res, 400, /already|exist|registered/i.test(error.message) ? 'Cette adresse sert déjà à un autre compte.' : error.message);
        acc.user = { ...acc.user, email: r.email };
        await tellChange(acc, `E-mail de connexion changé : ${r.email}`, old);
        return res.status(200).json(view({ pending: null }));
      }
      const { error } = await admin.auth.admin.updateUserById(acc.id, { app_metadata: { pending: null, recovery_email: r.email } });
      if (error) return no(res, 400, error.message);
      await tellChange(acc, `E-mail de secours enregistré : ${r.email}`);
      return res.status(200).json(view({ pending: null, recovery_email: r.email }));
    }

    // Tout le reste demande le mot de passe actuel
    if (!['password', 'email', 'recovery', 'recovery-off', 'profile', 'logout-others'].includes(action)) return no(res, 400, 'Action inconnue');
    if (tooMany(req, `compte-${acc.id}`, 12)) return no(res, 429, 'Trop d’essais. Réessayez dans 10 minutes.');
    const { data: ok } = await anon().auth.signInWithPassword({ email: acc.user.email, password: String(b.current || '') });
    if (!ok?.session) return no(res, 400, 'Mot de passe actuel incorrect.');
    await admin.auth.admin.signOut(ok.session.access_token, 'local').catch(() => {});   // la connexion de contrôle ne reste pas ouverte

    if (action === 'password') {
      const bad = badPassword(b.password, acc.user.email, acc.username); if (bad) return no(res, 400, bad);
      if (b.password === b.current) return no(res, 400, 'C’est déjà votre mot de passe actuel.');
      const { error } = await admin.auth.admin.updateUserById(acc.id, { password: b.password });
      if (error) return no(res, 400, error.message);
      // changer le mot de passe ferme toutes les connexions : on en rouvre une seule, pour cet appareil
      const { data: s } = await anon().auth.signInWithPassword({ email: acc.user.email, password: b.password });
      if (s?.session) await admin.auth.admin.signOut(s.session.access_token, 'others').catch(() => {});
      await tellChange(acc, 'Mot de passe changé depuis « Mon compte ».');
      return res.status(200).json({ ...view(), session: s?.session ? { access_token: s.session.access_token, refresh_token: s.session.refresh_token } : null });
    }
    if (action === 'logout-others') { const { error } = await admin.auth.admin.signOut(token, 'others'); return error ? no(res, 400, error.message) : res.status(200).json(view()); }
    if (action === 'recovery-off') {
      const { error } = await admin.auth.admin.updateUserById(acc.id, { app_metadata: { recovery_email: null } }); if (error) return no(res, 400, error.message);
      await tellChange(acc, 'E-mail de secours retiré.');
      return res.status(200).json(view({ recovery_email: '' }));
    }
    if (action === 'profile') {
      const username = String(b.username || '').trim(), name = String(b.name || '').trim().slice(0, 60);
      if (!name) return no(res, 400, 'Le nom est vide.');
      if (!/^[\p{L}\d._-]{3,30}$/u.test(username)) return no(res, 400, 'Nom d’utilisateur : 3 à 30 lettres ou chiffres, sans espace.');
      const { data: other } = await admin.from('profiles').select('id').ilike('username', likeSafe(username)).neq('id', acc.id).limit(1);
      if (other?.length) return no(res, 400, 'Ce nom d’utilisateur est déjà pris.');
      const { error } = await admin.from('profiles').update({ username, name }).eq('id', acc.id); if (error) return no(res, 400, error.message);
      if (username !== acc.username) await tellChange(acc, `Nom d'utilisateur changé : ${username}`);
      return res.status(200).json(view({ username, name }));
    }
    // email (connexion) ou recovery (secours) : un code part à la nouvelle adresse
    const email = String(b.email || '').trim().toLowerCase(), kind = action === 'email' ? 'login' : 'recovery';
    if (!EMAIL_RE.test(email)) return no(res, 400, 'Adresse e-mail invalide.');
    if (email === acc.user.email?.toLowerCase()) return no(res, 400, kind === 'login' ? 'C’est déjà votre adresse actuelle.' : 'Choisissez une autre adresse que celle de connexion.');
    if (!await startCode(acc, kind, email)) return no(res, 502, 'Le code n’est pas parti. Vérifiez l’adresse et réessayez.');
    return res.status(200).json(view({ pending: { kind, email } }));
  } catch (e) { console.error('[compte]', e.message); return no(res, 500, 'Erreur du serveur, réessayez.'); }
}
