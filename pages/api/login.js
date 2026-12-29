// Connexion par nom d'utilisateur ou e-mail, faite ici : l'adresse e-mail liée à un nom n'est jamais renvoyée (29/12, avant : /api/resolve-login la donnait à tout le monde).
import { tooMany } from '../../lib/lookup';
import { noteLogin } from '../../lib/logins';
import { anon, findAccount, owner, sendLost, sendReset } from '../../lib/accountServer';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Méthode non autorisée' });
  res.setHeader('Cache-Control', 'no-store');
  const ident = String(req.body?.identifier || '').trim().slice(0, 120), password = String(req.body?.password || '');
  // Mot de passe oublié (e-mail) ou plus rien (Telegram + e-mail de secours). Même réponse que le compte existe ou non.
  if (req.body?.forgot) {
    if (tooMany(req, 'oubli', 5)) return res.status(429).json({ error: 'trop d’essais' });
    const lost = req.body.forgot === 'lost';
    if (!ident && !lost) return res.status(400).json({ error: 'identifiant requis' });
    const work = async () => {
      const acc = ident ? await findAccount(ident) : await owner();
      if (acc) { if (lost) await sendLost(acc); else await sendReset(acc); }
    };
    await Promise.all([work().catch((e) => console.error('[login] oubli', e.message)), new Promise((r) => setTimeout(r, 1500))]);   // la durée ne dit pas si le compte existe
    return res.status(200).json({ ok: true });
  }
  if (!ident) return res.status(400).json({ error: 'identifiant requis' });
  if (tooMany(req, 'login', 12)) return res.status(429).json({ error: 'trop d’essais' });
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) return res.status(500).json({ error: 'config serveur' });
  const acc = await findAccount(ident).catch(() => null), email = ident.includes('@') ? ident : acc?.user.email;
  const { data, error } = email && password ? await anon().auth.signInWithPassword({ email, password }) : { error: true };
  if (acc) await noteLogin(req, acc, !error && !!data?.session);
  if (error || !data?.session) return res.status(401).json({ error: 'Identifiant ou mot de passe incorrect' });
  return res.status(200).json({ access_token: data.session.access_token, refresh_token: data.session.refresh_token });
}
