import Head from 'next/head';
import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { UserCog, Lock, Mail, Loader2, LifeBuoy, LogOut, User, Eye, EyeOff } from 'lucide-react';
import AdminLayout from '../../components/AdminLayout';
import { supabase } from '../../lib/supabase';
import { adminFetch } from '../../lib/adminFetch';

const inputCls = 'w-full bg-white/[0.04] border border-white/[0.07] focus:border-gold-500/40 rounded-xl px-3 py-3 text-white text-base sm:text-sm placeholder-white/25 outline-none transition-colors';

function Field({ label, type = 'text', value, onChange, auto, ...p }) {
  const [show, setShow] = useState(false), pwd = type === 'password';
  return (
    <label className="block">
      <span className="block text-white/55 text-xs font-semibold mb-1.5">{label}</span>
      <span className="relative block">
        <input {...p} type={pwd && show ? 'text' : type} value={value} onChange={(e) => onChange(e.target.value)} autoComplete={auto} className={`${inputCls} ${pwd ? 'pe-12' : ''}`} />
        {pwd && <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? 'Cacher le mot de passe' : 'Voir le mot de passe'} className="absolute end-1 top-1/2 -translate-y-1/2 w-10 h-10 flex items-center justify-center text-white/40 hover:text-white/70">{show ? <EyeOff size={15} /> : <Eye size={15} />}</button>}
      </span>
    </label>
  );
}
function Card({ icon: Icon, title, text, children, onSubmit }) {
  return (
    <form onSubmit={onSubmit} className="bg-[#141414] border border-white/[0.07] rounded-2xl p-5 space-y-3.5">
      <div><h2 className="text-white font-bold text-base flex items-center gap-2"><Icon size={16} className="text-gold-500" />{title}</h2>
        {text && <p className="text-white/50 text-sm mt-1 leading-relaxed">{text}</p>}</div>
      {children}
    </form>
  );
}
const Go = ({ busy, children }) => <button disabled={busy} className="inline-flex items-center justify-center gap-2 text-sm font-bold bg-gold-500 text-noir-950 rounded-xl px-5 min-h-[44px] disabled:opacity-50">{busy && <Loader2 size={15} className="animate-spin" />}{children}</button>;

export default function AdminComptePage() {
  const [me, setMe] = useState(null), [fail, setFail] = useState(''), [busy, setBusy] = useState('');
  const [f, setF] = useState({}), set = (k) => (v) => setF((x) => ({ ...x, [k]: v }));

  const call = async (action, body = {}, okText = '') => {
    setBusy(action);
    try {
      const r = await adminFetch('/api/account', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action, ...body }) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.error || 'Erreur, réessayez.');
      if (d.session) await supabase.auth.setSession(d.session);
      else if (action === 'code') await supabase.auth.refreshSession().catch(() => {});
      setMe(d.me); setF((x) => (action === 'me' || d.me.pending ? { ...x, username: d.me.username, name: d.me.name } : { username: d.me.username, name: d.me.name }));
      if (okText) toast.success(okText);
      return d;
    } catch (e) { if (action === 'me') setFail(e.message); else toast.error(e.message); return null; } finally { setBusy(''); }
  };
  useEffect(() => { call('me'); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const on = (fn) => (e) => { e.preventDefault(); fn(); };

  const codeForm = (kind) => me?.pending?.kind === kind && (
    <div className="border border-gold-500/25 bg-gold-500/[0.05] rounded-xl p-4 space-y-3">
      <p className="text-white/75 text-sm">Un code à 6 chiffres est parti à <b className="text-white break-all">{me.pending.email}</b>. Regardez aussi les courriers indésirables.</p>
      <div className="flex gap-2">
        <input inputMode="numeric" autoComplete="one-time-code" maxLength={6} aria-label="Code reçu" placeholder="Code" value={f.code || ''} onChange={(e) => set('code')(e.target.value.replace(/\D/g, ''))} className={`${inputCls} tracking-[0.3em] text-center`} />
        <button type="button" disabled={busy === 'code' || (f.code || '').length !== 6} onClick={() => call('code', { code: f.code }, kind === 'login' ? 'E-mail de connexion changé' : 'E-mail de secours enregistré')} className="shrink-0 text-sm font-bold bg-gold-500 text-noir-950 rounded-xl px-5 disabled:opacity-50">Valider</button>
      </div>
    </div>
  );

  return (
    <AdminLayout title="Mon compte">
      <Head><title>Mon compte — Admin</title></Head>
      <div className="max-w-2xl mx-auto space-y-5">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gold-500/10 flex items-center justify-center"><UserCog size={18} className="text-gold-500" /></div>
          <div className="min-w-0">
            <h1 className="font-display text-xl font-bold text-white">Mon compte</h1>
            <p className="text-white/50 text-sm break-all">{me ? `${me.name}${me.is_super ? ' · administrateur principal' : ''} · ${me.email}` : fail || 'Chargement…'}</p>
          </div>
        </div>
        {fail && <button onClick={() => { setFail(''); call('me'); }} className="text-sm font-bold bg-gold-500 text-noir-950 rounded-xl px-5 min-h-[44px]">Réessayer</button>}

        {me && <>
          {!me.recovery_email && !me.pending && <p className="border border-amber-500/25 bg-amber-500/[0.06] text-amber-200/90 text-sm rounded-xl p-4">Ajoutez un e-mail de secours plus bas : si vous perdez votre boîte mail, il vous rouvre l’accès.</p>}

          <Card icon={Lock} title="Mot de passe" text="Vos autres appareils seront déconnectés." onSubmit={on(() => (f.pwd !== f.pwd2 ? toast.error('Les deux mots de passe ne sont pas identiques.') : call('password', { current: f.cur1, password: f.pwd }, 'Mot de passe changé')))}>
            <Field label="Mot de passe actuel" type="password" value={f.cur1 || ''} onChange={set('cur1')} auto="current-password" required />
            <div className="grid sm:grid-cols-2 gap-3.5">
              <Field label="Nouveau (8 caractères ou plus)" type="password" value={f.pwd || ''} onChange={set('pwd')} auto="new-password" minLength={8} required />
              <Field label="Encore une fois" type="password" value={f.pwd2 || ''} onChange={set('pwd2')} auto="new-password" required />
            </div>
            <Go busy={busy === 'password'}>Changer le mot de passe</Go>
          </Card>

          <Card icon={Mail} title="E-mail de connexion" text={`Actuel : ${me.email}. Un code part à la nouvelle adresse : rien ne change tant qu’il n’est pas tapé ici.`} onSubmit={on(() => call('email', { current: f.cur2, email: f.email }))}>
            {codeForm('login') || <>
              <Field label="Nouvelle adresse e-mail" type="email" value={f.email || ''} onChange={set('email')} auto="email" required />
              <Field label="Mot de passe actuel" type="password" value={f.cur2 || ''} onChange={set('cur2')} auto="current-password" required />
              <Go busy={busy === 'email'}>Recevoir le code</Go></>}
          </Card>

          <Card icon={LifeBuoy} title="Si vous perdez l’accès" text={me.recovery_email ? `E-mail de secours : ${me.recovery_email}` : 'Aucun e-mail de secours pour le moment.'} onSubmit={on(() => call('recovery', { current: f.cur3, email: f.rec }))}>
            <p className="text-white/50 text-sm leading-relaxed">Sur la page de connexion, « Mot de passe ou e-mail oublié ? » envoie un lien à votre e-mail. Sans accès à la boîte mail, le lien part {me.telegram ? 'sur votre Telegram' : 'sur le Telegram du responsable'} et à l’e-mail de secours.</p>
            {codeForm('recovery') || <>
              <Field label={me.recovery_email ? 'Changer l’e-mail de secours' : 'E-mail de secours'} type="email" value={f.rec || ''} onChange={set('rec')} auto="off" />
              <Field label="Mot de passe actuel" type="password" value={f.cur3 || ''} onChange={set('cur3')} auto="current-password" required />
              <div className="flex flex-wrap gap-2">
                <Go busy={busy === 'recovery'}>Recevoir le code</Go>
                {me.recovery_email && <button type="button" onClick={() => call('recovery-off', { current: f.cur3 }, 'E-mail de secours retiré')} className="text-sm text-white/60 hover:text-white border border-white/10 rounded-xl px-4 min-h-[44px]">Retirer</button>}
              </div></>}
          </Card>

          <Card icon={User} title="Nom d’utilisateur" text="Il sert à se connecter à la place de l’e-mail." onSubmit={on(() => call('profile', { current: f.cur4, username: f.username, name: f.name }, 'Enregistré'))}>
            <div className="grid sm:grid-cols-2 gap-3.5">
              <Field label="Nom d’utilisateur" value={f.username || ''} onChange={set('username')} auto="username" autoCapitalize="none" required />
              <Field label="Nom affiché" value={f.name || ''} onChange={set('name')} auto="name" required />
            </div>
            <Field label="Mot de passe actuel" type="password" value={f.cur4 || ''} onChange={set('cur4')} auto="current-password" required />
            <Go busy={busy === 'profile'}>Enregistrer</Go>
          </Card>

          <Card icon={LogOut} title="Déconnecter les autres appareils" text="Téléphone perdu ou ordinateur prêté : seul cet appareil reste connecté." onSubmit={on(() => call('logout-others', { current: f.cur5 }, 'Autres appareils déconnectés'))}>
            <Field label="Mot de passe actuel" type="password" value={f.cur5 || ''} onChange={set('cur5')} auto="current-password" required />
            <Go busy={busy === 'logout-others'}>Déconnecter les autres</Go>
          </Card>
        </>}
      </div>
    </AdminLayout>
  );
}
