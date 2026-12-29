import Head from 'next/head';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Activity, AlertCircle, Check, ChevronRight, ListChecks, Loader2, LogIn, X } from 'lucide-react';
import AdminLayout from '../../components/AdminLayout';
import { adminFetch } from '../../lib/adminFetch';

const card = 'bg-[#141414] border border-white/[0.07] rounded-2xl';
const DOT = { high: 'bg-red-400', mid: 'bg-gold-400', low: 'bg-white/30' };
const post = (action) => adminFetch('/api/admin-state', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action }) }).then(async (r) => { const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || 'Erreur, réessayez.'); return j; });
const Title = ({ icon: Icon, children }) => <h2 className="text-white font-bold text-base flex items-center gap-2 mb-3"><Icon size={16} className="text-gold-500" />{children}</h2>;

export default function AdminEtatPage() {
  const [d, setD] = useState(null), [err, setErr] = useState(''), [busy, setBusy] = useState('');
  const load = () => { setErr(''); setD(null); post('state').then(setD).catch((e) => setErr(e.message)); };
  useEffect(load, []);
  const tryIt = async (id) => {
    setBusy(id);
    try { const r = await post(id); toast.success(id === 'mail' ? `E-mail parti à ${r.to}. Regardez aussi les indésirables.` : 'Message parti sur Telegram'); } catch (e) { toast.error(e.message); }
    setBusy('');
  };
  return (
    <AdminLayout title="État du site">
      <Head><title>État du site — Admin</title></Head>
      <div className="max-w-3xl mx-auto space-y-7">
        {err ? <div className={`${card} p-6 text-center space-y-3`}><p className="text-white/60 text-sm">{err}</p><button onClick={load} className="text-sm font-bold bg-gold-500 text-noir-950 rounded-xl px-5 min-h-[44px]">Réessayer</button></div>
          : !d ? <div className="py-20 flex justify-center"><Loader2 size={24} className="animate-spin text-gold-500" /></div> : <>
          <section><Title icon={ListChecks}>À régler</Title>
            <div className={`${card} divide-y divide-white/[0.06]`}>
              {d.unread > 0 && <p className="p-4 text-sm text-amber-300 flex gap-2"><AlertCircle size={16} className="shrink-0 mt-0.5" />Une partie n’a pas pu être lue : la liste est peut-être incomplète.</p>}
              {d.todo.map((t) => (
                <Link key={t.text} href={t.href} className="flex items-center gap-3 p-4 min-h-[52px] hover:bg-white/[0.03]"><span className={`w-2 h-2 rounded-full shrink-0 ${DOT[t.level]}`} /><span className="flex-1 text-white/80 text-sm leading-relaxed">{t.text}</span><ChevronRight size={16} className="text-white/25 shrink-0" /></Link>))}
              {!d.todo.length && !d.unread && <p className="p-5 text-sm text-white/60">Rien à régler, tout est en ordre.</p>}
            </div></section>
          <section><Title icon={Activity}>Ce qui marche</Title>
            <div className={`${card} divide-y divide-white/[0.06]`}>
              {d.works.map((w) => { const can = w.ok && (w.id === 'mail' || w.id === 'telegram'); return (
                <div key={w.id} className="flex items-center gap-3 p-4">
                  <span className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${w.ok ? 'bg-emerald-500/15 text-emerald-400' : 'bg-red-500/15 text-red-400'}`}>{w.ok ? <Check size={14} /> : <X size={14} />}</span>
                  <span className="flex-1 min-w-0"><b className="block text-white text-sm">{w.label}</b><span className="text-white/50 text-sm">{w.text}</span></span>
                  {can && <button disabled={!!busy} onClick={() => tryIt(w.id)} aria-label={`Essayer : ${w.label}`} className="shrink-0 text-sm font-semibold text-gold-300 border border-gold-500/30 rounded-xl px-4 min-h-[44px] disabled:opacity-50">{busy === w.id ? <Loader2 size={15} className="animate-spin" /> : 'Essayer'}</button>}
                </div>); })}
            </div></section>
          <section><Title icon={LogIn}>Dernières connexions</Title>
            <div className={`${card} divide-y divide-white/[0.06]`}>
              {(d.logins || []).map((l, i) => (
                <div key={i} className="p-4 text-sm"><p className={l.ok ? 'text-white/85' : 'text-red-300'}>{l.name} · {l.device}{l.ok ? '' : ' · mauvais mot de passe'}</p>
                  <p className="text-white/45 mt-0.5">{new Date(l.at).toLocaleString('fr-FR', { weekday: 'short', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}{l.place ? ` · ${l.place}` : ''}</p></div>))}
              {d.logins === null && <p className="p-5 text-sm text-amber-300">La liste n’a pas pu être lue.</p>}
              {d.logins?.length === 0 && <p className="p-5 text-sm text-white/50">La prochaine connexion apparaîtra ici.</p>}
            </div>
            <p className="text-white/45 text-sm mt-3 leading-relaxed">Un appareil jamais vu vous est signalé sur Telegram. Si ce n’est pas vous, changez le mot de passe dans <Link href="/admin/compte" className="text-gold-400 underline">Mon compte</Link>.</p></section>
        </>}
      </div>
    </AdminLayout>
  );
}
