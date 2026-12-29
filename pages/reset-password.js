import Head from 'next/head';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import toast from 'react-hot-toast';
import { Lock, Eye, EyeOff, Check } from 'lucide-react';
import { supabase } from '../lib/supabase';

// Lien de l'e-mail envoyé par la base de données (secours) : lu avant que la connexion ne l'efface de l'adresse
const FROM_MAIL = typeof window !== 'undefined' && /type=recovery/.test(window.location.hash);
const inputCls = 'w-full bg-white/[0.05] border border-white/10 focus:border-gold-500/50 rounded-xl ps-10 pe-12 py-3.5 text-white text-base sm:text-sm outline-none';

export default function ResetPasswordPage() {
  const router = useRouter();
  const [mode, setMode] = useState('wait');   // wait | link (notre lien) | session (lien de secours de la base) | none
  const [pwd, setPwd] = useState('');
  const [pwd2, setPwd2] = useState('');
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [err, setErr] = useState('');
  const token = String(router.query.t || '');

  useEffect(() => {
    if (!router.isReady) return undefined;
    if (router.query.t) { setMode('link'); return undefined; }
    // être simplement connecté ne suffit pas : changer son mot de passe se fait alors dans « Mon compte », avec l'actuel
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => { if (event === 'PASSWORD_RECOVERY' || (FROM_MAIL && session)) setMode('session'); });
    const t = setTimeout(() => setMode((m) => (m === 'wait' ? 'none' : m)), 3500);
    return () => { clearTimeout(t); sub.subscription.unsubscribe(); };
  }, [router.isReady, router.query.t]);

  const submit = async (e) => {
    e.preventDefault(); setErr('');
    if (pwd.length < 8) { setErr('8 caractères minimum.'); return; }
    if (pwd !== pwd2) { setErr('Les deux mots de passe ne sont pas identiques.'); return; }
    setLoading(true);
    try {
      if (mode === 'link') {
        const r = await fetch('/api/account', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'reset', token, password: pwd }) });
        const d = await r.json().catch(() => ({}));
        if (!r.ok) { setErr(d.error || 'Erreur, réessayez.'); setLoading(false); return; }
        const { error } = d.access_token ? await supabase.auth.setSession({ access_token: d.access_token, refresh_token: d.refresh_token }) : { error: true };
        setDone(true); setTimeout(() => router.replace(error ? '/login' : '/admin/compte'), 1500);
      } else {
        const { error } = await supabase.auth.updateUser({ password: pwd });
        if (error) { setErr(error.message); setLoading(false); return; }
        setDone(true); setTimeout(() => router.replace('/admin/compte'), 1500);
      }
    } catch { toast.error('Erreur, réessayez'); }
    setLoading(false);
  };

  const field = (label, value, set) => (
    <label className="block">
      <span className="block text-white/60 text-sm font-semibold mb-2">{label}</span>
      <span className="relative block">
        <Lock size={15} className="absolute start-4 top-1/2 -translate-y-1/2 text-white/30" />
        <input type={show ? 'text' : 'password'} value={value} onChange={(e) => set(e.target.value)} required autoComplete="new-password" className={inputCls} />
        <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? 'Cacher le mot de passe' : 'Voir le mot de passe'}
          className="absolute end-1 top-1/2 -translate-y-1/2 w-10 h-10 flex items-center justify-center text-white/40 hover:text-white/70">{show ? <EyeOff size={15} /> : <Eye size={15} />}</button>
      </span>
    </label>
  );

  return (
    <>
      <Head><title>Nouveau mot de passe — Fik Conciergerie</title><meta name="referrer" content="no-referrer" /></Head>
      <div dir="ltr" className="grain min-h-screen bg-[#0e0e0e] flex items-center justify-center px-5">
        <div className="relative w-full max-w-sm z-10">
          <div className="text-center mb-8">
            <img src="/logo.png" alt="Fik Conciergerie" className="w-14 h-14 object-contain mx-auto mb-4" />
            <h1 className="font-display text-2xl font-bold text-white">Nouveau mot de passe</h1>
          </div>
          <form onSubmit={submit} className="bg-[#141414] border border-white/[0.06] rounded-2xl p-6 sm:p-8 space-y-5">
            {done ? (
              <div role="status" className="text-center py-4">
                <div className="w-14 h-14 bg-emerald-500/15 rounded-full flex items-center justify-center mx-auto mb-4"><Check size={26} className="text-emerald-400" /></div>
                <p className="text-white font-semibold">Mot de passe changé</p>
                <p className="text-white/50 text-sm mt-1">Votre compte s’ouvre…</p>
              </div>
            ) : mode === 'wait' ? <p className="text-white/50 text-sm text-center py-4">Vérification du lien…</p>
              : mode === 'none' ? (
              <div className="text-center space-y-4 py-2">
                <p className="text-white/60 text-sm">Cette page s’ouvre avec le lien reçu par e-mail ou sur Telegram.</p>
                <Link href="/login" className="btn-gold w-full py-3.5">Demander un lien</Link>
              </div>
            ) : (
              <>
                {field('Nouveau mot de passe (8 caractères ou plus)', pwd, setPwd)}
                {field('Encore une fois', pwd2, setPwd2)}
                {err && <p role="alert" className="text-amber-400 text-sm">{err}{/lien/.test(err) && <> <Link href="/login" className="underline">Demander un lien</Link></>}</p>}
                <button type="submit" disabled={loading} className="btn-gold w-full py-3.5 disabled:opacity-50">{loading ? 'Enregistrement…' : 'Changer le mot de passe'}</button>
              </>
            )}
          </form>
        </div>
      </div>
    </>
  );
}
