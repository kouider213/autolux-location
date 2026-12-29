import Head from 'next/head';
import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Users, Loader2, Plus, KeyRound, Mail, Trash2, UserCog, Send } from 'lucide-react';
import AdminLayout from '../../components/AdminLayout';
import { askOk } from '../../components/AdminDialog';
import { adminFetch } from '../../lib/adminFetch';

const card = 'bg-[#141414] border border-white/[0.07] rounded-2xl p-5';
const input = 'w-full bg-white/[0.04] border border-white/[0.07] focus:border-gold-500/40 rounded-xl px-3 py-3 text-white text-base sm:text-sm placeholder-white/25 outline-none transition-colors';
const gold = 'inline-flex items-center justify-center gap-2 text-sm font-bold bg-gold-500 text-noir-950 rounded-xl px-5 min-h-[44px] disabled:opacity-50';
const soft = 'inline-flex items-center gap-1.5 text-sm font-semibold text-white/70 border border-white/10 rounded-xl px-3.5 min-h-[44px] hover:text-white disabled:opacity-50';
const F = ({ label, ...p }) => <label className="block"><span className="block text-white/55 text-xs font-semibold mb-1.5">{label}</span><input {...p} className={input} /></label>;
const seen = (d) => { if (!d) return 'Jamais connecté'; const n = Math.floor((Date.now() - Date.parse(d)) / 86_400_000); return n < 1 ? 'Connecté aujourd’hui' : n < 60 ? `Dernière connexion il y a ${n} jour${n > 1 ? 's' : ''}` : `Dernière connexion il y a ${Math.floor(n / 30)} mois`; };
const EMPTY = { name: '', username: '', email: '' };

export default function AdminEquipePage() {
  const [users, setUsers] = useState(null), [err, setErr] = useState(''), [nf, setNf] = useState(EMPTY), [busy, setBusy] = useState('');
  const call = async (action, payload, okText) => {
    setBusy(action + (payload?.id || ''));
    try {
      const r = await adminFetch('/api/admin-users', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action, payload }) }), d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.error || 'Erreur, réessayez.');
      if (okText) toast.success(okText);
      if (action === 'list') setUsers(d.users || []); else await call('list');
      return d;
    } catch (e) { if (action === 'list' && !users) setErr(e.message); else toast.error(e.message); return null; } finally { setBusy(''); }
  };
  useEffect(() => { call('list'); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const create = async (e) => { e.preventDefault(); const d = await call('create', nf); if (d) { setNf(EMPTY); if (d.sent) toast.success('Compte créé, l’invitation est partie par e-mail'); else toast.error('Compte créé, mais l’e-mail n’est pas parti. Appuyez sur « Renvoyer le lien ».', { duration: 9000 }); } };

  return (
    <AdminLayout title="Équipe & accès">
      <Head><title>Équipe — Admin</title></Head>
      <div className="max-w-3xl mx-auto space-y-5">
        {err ? <p className={`${card} text-center text-white/60 text-sm`}>{err}</p> : !users ? <div className="py-20 flex justify-center"><Loader2 size={24} className="animate-spin text-gold-500" /></div> : <>
          <p className="text-white/55 text-sm leading-relaxed">Chaque personne de cette liste peut ouvrir toute l’administration : clients, réservations et chiffres. Supprimez les comptes qui ne servent plus.</p>
          {users.map((u) => <Person key={u.id} u={u} call={call} busy={busy} />)}
          <form onSubmit={create} className={`${card} space-y-3.5`}>
            <div><h2 className="text-white font-bold text-base flex items-center gap-2"><Plus size={16} className="text-gold-500" />Ajouter une personne</h2>
              <p className="text-white/50 text-sm mt-1 leading-relaxed">Elle reçoit un e-mail et choisit elle-même son mot de passe.</p></div>
            <div className="grid sm:grid-cols-3 gap-3">
              <F label="Nom" required value={nf.name} onChange={(e) => setNf({ ...nf, name: e.target.value })} />
              <F label="Nom d’utilisateur" autoCapitalize="none" value={nf.username} onChange={(e) => setNf({ ...nf, username: e.target.value })} />
              <F label="E-mail" type="email" required value={nf.email} onChange={(e) => setNf({ ...nf, email: e.target.value })} />
            </div>
            <button disabled={!!busy} className={gold}>{busy === 'create' ? <Loader2 size={15} className="animate-spin" /> : <Send size={15} />}Inviter</button>
          </form>
        </>}
      </div>
    </AdminLayout>
  );
}

function Person({ u, call, busy }) {
  const [panel, setPanel] = useState(''), [v, setV] = useState({}), open = (p) => { setPanel(panel === p ? '' : p); setV({ email: u.email, name: u.name, username: u.username, password: '' }); };
  const save = async (e) => {
    e.preventDefault();
    const ok = panel === 'pwd' ? await call('reset-password', { id: u.id, password: v.password }, 'Mot de passe changé, ses appareils sont déconnectés')
      : panel === 'mail' ? await call('update-email', { id: u.id, email: v.email.trim() }, 'E-mail changé') : await call('update-profile', { id: u.id, name: v.name.trim(), username: v.username.trim() }, 'Enregistré');
    if (ok) setPanel('');
  };
  const del = async () => { if (await askOk(`Supprimer le compte de ${u.name || u.email} ?\nCette personne ne pourra plus entrer dans l’administration. Les réservations et les clients ne bougent pas. Un compte supprimé ne se récupère pas.`, { ok: 'Supprimer', danger: true })) call('delete', { id: u.id }, 'Compte supprimé'); };
  return (
    <div className={`${card} space-y-4`}>
      <div className="flex items-start gap-3">
        <span className="w-11 h-11 rounded-full bg-gold-500/15 text-gold-300 font-bold flex items-center justify-center shrink-0">{(u.name || u.email)[0].toUpperCase()}</span>
        <div className="min-w-0 flex-1"><p className="text-white font-semibold text-base">{u.name || 'Sans nom'}</p>
          <p className="text-white/55 text-sm break-all">{u.email}</p>
          <p className="text-white/40 text-sm mt-0.5">{u.is_super ? 'Administrateur principal' : 'Administrateur'} · {seen(u.last_sign_in)}</p></div>
      </div>
      {u.is_super ? <a href="/admin/compte" className={soft}><UserCog size={15} />Gérer dans Mon compte</a> : (
        <div className="flex flex-wrap gap-2">
          <button onClick={() => call('send-link', { id: u.id }, 'Lien envoyé par e-mail')} disabled={!!busy} className={soft}><Send size={15} />Renvoyer le lien</button>
          <button onClick={() => open('pwd')} className={soft}><KeyRound size={15} />Mot de passe</button>
          <button onClick={() => open('mail')} className={soft}><Mail size={15} />E-mail</button>
          <button onClick={() => open('name')} className={soft}><Users size={15} />Nom</button>
          <button onClick={del} disabled={!!busy} className={`${soft} !text-red-300 !border-red-500/25`}><Trash2 size={15} />Supprimer</button>
        </div>)}
      {panel && (
        <form onSubmit={save} className="border-t border-white/[0.06] pt-4 space-y-3">
          {panel === 'pwd' && <F label="Nouveau mot de passe (8 caractères ou plus)" autoComplete="new-password" required minLength={8} value={v.password} onChange={(e) => setV({ ...v, password: e.target.value })} />}
          {panel === 'mail' && <F label="Adresse e-mail" type="email" required value={v.email} onChange={(e) => setV({ ...v, email: e.target.value })} />}
          {panel === 'name' && <div className="grid sm:grid-cols-2 gap-3"><F label="Nom" required value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} /><F label="Nom d’utilisateur" autoCapitalize="none" value={v.username} onChange={(e) => setV({ ...v, username: e.target.value })} /></div>}
          <div className="flex gap-2"><button disabled={!!busy} className={gold}>Enregistrer</button><button type="button" onClick={() => setPanel('')} className={soft}>Annuler</button></div>
        </form>)}
    </div>
  );
}
