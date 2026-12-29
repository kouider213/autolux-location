import Head from 'next/head';
import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { History, Loader2, RotateCcw, Trash2 } from 'lucide-react';
import AdminLayout from '../../components/AdminLayout';
import { askDelete, askOk } from '../../components/AdminDialog';
import { adminFetch } from '../../lib/adminFetch';

const when = (at) => new Date(at).toLocaleString('fr-FR', { weekday: 'short', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
const card = 'bg-[#141414] border border-white/[0.07] rounded-2xl p-4 sm:p-5';
const gold = 'inline-flex items-center justify-center gap-2 text-sm font-bold bg-gold-500 text-noir-950 rounded-xl px-4 min-h-[44px] disabled:opacity-40';

export default function AdminHistoryPage() {
  const [d, setD] = useState(null), [err, setErr] = useState(''), [busy, setBusy] = useState(''), [tab, setTab] = useState('trash'), [off, setOff] = useState({});
  const call = async (body, ok) => {
    setBusy(body.key || 'list'); setErr('');
    try {
      const r = await adminFetch('/api/admin-history', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }), j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || 'Erreur, réessayez.');
      setD(j); if (ok) toast.success(ok);
    } catch (e) { if (body.action === 'list') setErr(e.message); else toast.error(e.message); }
    setBusy('');
  };
  useEffect(() => { call({ action: 'list' }); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const back = async (v) => {
    const keys = v.changes.map((c) => c.key).filter((k) => !off[v.key + k]);
    if (await askOk(`Remettre comme avant le ${when(v.at)} ?\n\n${v.changes.filter((c) => keys.includes(c.key)).map((c) => c.label).join(', ')}\n\nVous pourrez annuler ce retour ici.`, { ok: 'Remettre' })) call({ action: 'back', key: v.key, keys }, 'Remis comme avant');
  };
  return (
    <AdminLayout title="Corbeille & historique">
      <Head><title>Corbeille & historique — Admin</title></Head>
      <div className="max-w-3xl mx-auto space-y-5">
        <p className="text-white/55 text-sm leading-relaxed">Ce qui est supprimé reste ici 30 jours. Chaque changement du site, fait ici, dans l’app ou par message à Dzaryx, peut être remis comme avant.</p>
        <div role="tablist" className="grid grid-cols-2 gap-2">
          {[['trash', 'Corbeille', Trash2, d?.trash.length], ['versions', 'Changements', History, d?.versions.length]].map(([id, t, Icon, n]) => (
            <button key={id} role="tab" aria-selected={tab === id} onClick={() => setTab(id)} className={`flex items-center justify-center gap-2 min-h-[46px] rounded-xl text-sm font-semibold border ${tab === id ? 'bg-gold-500/10 border-gold-500/40 text-gold-300' : 'bg-white/[0.03] border-white/[0.07] text-white/55'}`}><Icon size={15} />{t}{n ? ` (${n})` : ''}</button>
          ))}
        </div>
        {err ? <div className={`${card} text-center space-y-3`}><p className="text-white/60 text-sm">{err}</p><button onClick={() => call({ action: 'list' })} className={gold}>Réessayer</button></div>
          : !d ? <div className="py-16 flex justify-center"><Loader2 size={24} className="animate-spin text-gold-500" /></div>
          : tab === 'trash' ? (d.trash.length ? d.trash.map((t) => (
            <div key={t.key} className={`${card} flex flex-wrap items-center gap-3`}>
              <div className="flex-1 min-w-[180px]"><p className="text-white font-semibold text-base break-words">{t.name}</p>
                <p className="text-white/50 text-sm mt-0.5">{t.type}{t.photos ? ` · ${t.photos} photo${t.photos > 1 ? 's' : ''}` : ''} · supprimé le {when(t.at)} ({t.by})</p>
                <p className="text-white/35 text-xs mt-0.5">Effacé pour toujours dans {t.days} jour{t.days > 1 ? 's' : ''}</p></div>
              <button disabled={!!busy} onClick={() => call({ action: 'restore', key: t.key }, `${t.name} : remis`)} className={gold}>{busy === t.key ? <Loader2 size={15} className="animate-spin" /> : <RotateCcw size={15} />}Remettre</button>
              <button disabled={!!busy} aria-label={`Effacer ${t.name} pour toujours`} onClick={async () => (await askDelete(`Effacer ${t.name} pour toujours ?`)) && call({ action: 'forget', key: t.key }, 'Effacé')} className="w-11 h-11 rounded-xl bg-white/[0.04] text-white/40 hover:text-red-400 flex items-center justify-center"><Trash2 size={15} /></button>
            </div>)) : <p className={`${card} text-center text-white/50 text-sm`}>La corbeille est vide.</p>)
          : (d.versions.length ? d.versions.map((v) => (
            <div key={v.key} className={`${card} space-y-3`}>
              <p className="text-white font-semibold text-base">{when(v.at)} <span className="text-white/40 font-normal text-sm">· {v.by}</span></p>
              {v.changes.map((c) => (
                <label key={c.key} className="flex gap-3 items-start cursor-pointer">
                  <input type="checkbox" checked={!off[v.key + c.key]} onChange={(e) => setOff((o) => ({ ...o, [v.key + c.key]: !e.target.checked }))} className="mt-1 w-5 h-5 accent-[#e2b614] shrink-0" />
                  <span className="min-w-0 text-sm"><b className="text-white/85">{c.label}</b>
                    {(c.more?.length ? c.more : [c]).map((m, i) => <span key={i} className="block text-white/50 break-words">{m.what ? `${m.what} : ` : ''}<s>{m.from}</s> → {m.to}</span>)}</span>
                </label>))}
              <button disabled={!!busy || v.changes.every((c) => off[v.key + c.key])} onClick={() => back(v)} className={gold}>{busy === v.key ? <Loader2 size={15} className="animate-spin" /> : <RotateCcw size={15} />}Remettre comme avant</button>
            </div>)) : <p className={`${card} text-center text-white/50 text-sm`}>Aucun changement gardé pour le moment. Le prochain apparaîtra ici.</p>)}
      </div>
    </AdminLayout>
  );
}
