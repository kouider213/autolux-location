import Head from 'next/head';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import toast from 'react-hot-toast';
import { Eye, EyeOff, Lock, User, LogIn } from 'lucide-react';
import { supabase } from '../lib/supabase';

export default function LoginPage() {
  const router                      = useRouter();
  const [identifier, setIdentifier] = useState('');   // email OU nom d'utilisateur
  const [password, setPassword]     = useState('');
  const [showPwd, setShowPwd]       = useState(false);
  const [loading, setLoading]       = useState(false);
  const [forgot, setForgot]         = useState('');     // '' | 'mail' (mot de passe oublié) | 'lost' (plus d'accès à la boîte mail, ou tout oublié)
  const [sent, setSent]             = useState('');
  const nextPath = () => { const n = String(router.query.next || ''); return n.startsWith('/admin') ? n : '/admin'; };
  // Déjà connecté (session gardée) → directement à la page demandée
  useEffect(() => { if (!router.isReady) return; supabase?.auth.getSession().then(({ data }) => { if (data?.session) router.replace(nextPath()); }); }, [router.isReady]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const r = await fetch('/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ identifier, password }) });
      const d = await r.json().catch(() => ({}));
      const { error } = r.ok && d.access_token ? await supabase.auth.setSession(d) : { error: true };
      if (error) { toast.error(r.status === 429 ? 'Trop d’essais. Réessayez dans 10 minutes.' : r.status >= 500 ? 'Erreur, réessayez' : 'Identifiant ou mot de passe incorrect'); setLoading(false); return; }
      toast.success('Connexion réussie');
      router.replace(nextPath());
    } catch { toast.error('Erreur, réessayez'); setLoading(false); }
  };

  // Mot de passe oublié : envoie un lien de réinitialisation par email
  const handleForgot = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (forgot === 'mail' && !identifier.trim()) { toast.error('Entrez votre email ou nom d\'utilisateur'); setLoading(false); return; }
      const r = await fetch('/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ identifier, forgot }) });
      if (r.ok) setSent(forgot); else toast.error(r.status === 429 ? 'Trop d’essais. Réessayez dans 10 minutes.' : 'Erreur, réessayez');
    } catch { toast.error('Erreur, réessayez'); }
    setLoading(false);
  };

  return (
    <>
      <Head>
        <title>Connexion — Fik Conciergerie</title>
      </Head>

      <div dir="ltr" className="grain relative overflow-hidden min-h-screen bg-[#0e0e0e] flex items-center justify-center px-5">
        {/* Background elements */}
        <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-gold-500/20 to-transparent" />
        <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-gold-500/[0.05] rounded-full blur-[100px] pointer-events-none" />
        <div className="absolute bottom-1/4 end-1/4 w-64 h-64 bg-gold-600/[0.04] rounded-full blur-[80px] pointer-events-none" />

        <div className="relative w-full max-w-sm z-10">
          {/* Logo */}
          <div className="text-center mb-10">
            <div className="relative inline-block mb-6">
              <div className="absolute inset-0 bg-gold-500/20 rounded-2xl blur-xl" />
              <img
                src="/logo.png"
                alt="Fik Conciergerie"
                className="relative w-16 h-16 object-contain drop-shadow-[0_4px_16px_rgba(226,182,20,0.5)]"
              />
            </div>
            <h1 className="font-display text-3xl font-bold text-white mb-1">
              Fik <span className="text-gold-500">Conciergerie</span>
            </h1>
            <p className="text-white/30 text-sm">Espace administration</p>
          </div>

          {/* Card */}
          <div className="relative">
            {/* Outer glow border */}
            <div className="absolute -inset-px rounded-2xl bg-gradient-to-b from-gold-500/15 via-white/[0.04] to-transparent" />
            <form
              onSubmit={forgot ? handleForgot : handleLogin}
              className="relative bg-[#141414] border border-white/[0.06] rounded-2xl p-8 space-y-5"
            >
              <div className="mb-2">
                <h2 className="text-white font-semibold text-lg">{forgot === 'lost' ? 'Récupérer mon accès' : forgot ? 'Mot de passe oublié' : 'Connexion'}</h2>
                <p className="text-white/30 text-sm mt-0.5">{forgot === 'lost' ? 'Un lien et votre e-mail de connexion partent sur le Telegram du responsable, et sur l’e-mail de secours s’il existe.' : forgot ? 'Vous recevez un lien par e-mail pour en choisir un nouveau.' : 'Accès réservé aux administrateurs'}</p>
              </div>

              {sent ? (
                <div role="status" className="text-center py-3 space-y-2">
                  <p className="text-white font-semibold">{sent === 'lost' ? 'Demande envoyée' : 'Regardez vos e-mails'}</p>
                  <p className="text-white/55 text-sm leading-relaxed">{sent === 'lost' ? 'Si le compte existe, ouvrez Telegram ou votre e-mail de secours et appuyez sur le bouton.' : 'Si ce compte existe, un lien vient de partir. Regardez aussi dans les courriers indésirables.'}</p>
                </div>
              ) : (<>
              {/* Identifiant (email ou nom d'utilisateur) */}
              <div>
                <label className="block text-white/50 text-xs font-semibold tracking-widest uppercase mb-2">Email ou nom d'utilisateur{forgot === 'lost' ? ' (si vous vous en souvenez)' : ''}</label>
                <div className="relative">
                  <User size={15} className="absolute start-4 top-1/2 -translate-y-1/2 text-white/30 pointer-events-none" />
                  <input aria-label="E-mail ou nom d'utilisateur" autoComplete="username"
                    type="text"
                    value={identifier}
                    onChange={e => setIdentifier(e.target.value)}
                    placeholder="Nom ou adresse e-mail"
                    required={forgot !== 'lost'}
                    autoCapitalize="none"
                    className="w-full bg-white/[0.05] border border-white/10 focus:border-gold-500/50 rounded-xl ps-10 pe-4 py-3.5 text-white text-sm placeholder:text-white/20 outline-none transition-colors"
                  />
                </div>
              </div>

              {/* Password */}
              {!forgot && (
              <div>
                <label className="block text-white/50 text-xs font-semibold tracking-widest uppercase mb-2">Mot de passe</label>
                <div className="relative">
                  <Lock size={15} className="absolute start-4 top-1/2 -translate-y-1/2 text-white/30 pointer-events-none" />
                  <input aria-label="Mot de passe" autoComplete="current-password"
                    type={showPwd ? 'text' : 'password'}
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    placeholder="••••••••"
                    required
                    className="w-full bg-white/[0.05] border border-white/10 focus:border-gold-500/50 rounded-xl ps-10 pe-11 py-3.5 text-white text-sm placeholder:text-white/20 outline-none transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPwd(v => !v)}
                    aria-label={showPwd ? 'Cacher le mot de passe' : 'Voir le mot de passe'}
                    className="absolute end-1 top-1/2 -translate-y-1/2 w-10 h-10 flex items-center justify-center text-white/40 hover:text-white/70 transition-colors"
                  >
                    {showPwd ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
              </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="btn-gold w-full py-3.5 mt-2 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:translate-y-0 disabled:hover:shadow-none"
              >
                {loading ? (
                  <span className="flex items-center justify-center gap-2">
                    <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                    {forgot ? 'Envoi...' : 'Connexion...'}
                  </span>
                ) : (
                  <>
                    <LogIn size={16} />
                    {forgot ? 'Envoyer le lien' : 'Se connecter'}
                  </>
                )}
              </button>

              </>)}
              <div className="space-y-1">
                {forgot !== 'lost' && (
                  <button type="button" onClick={() => { setSent(''); setForgot(forgot === 'mail' ? 'lost' : 'mail'); }}
                    className="block w-full min-h-[40px] text-center text-white/50 hover:text-gold-400 text-sm transition-colors">
                    {forgot === 'mail' ? 'Je n’ai plus accès à ma boîte mail' : 'Mot de passe ou e-mail oublié ?'}
                  </button>
                )}
                {forgot && (
                  <button type="button" onClick={() => { setSent(''); setForgot(''); }}
                    className="block w-full min-h-[40px] text-center text-white/50 hover:text-gold-400 text-sm transition-colors">← Retour à la connexion</button>
                )}
              </div>
            </form>
          </div>

          <p className="text-center text-white/15 text-xs mt-6">
            Fik Conciergerie — Oran, Algérie
          </p>
        </div>
      </div>
    </>
  );
}

