import Head from 'next/head';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { CalendarCheck, Clock, TrendingUp, Banknote, AlertCircle, ArrowRight, ChevronUp, ChevronDown, ArrowRightCircle, ArrowLeftCircle, Car, Phone, AlertTriangle } from 'lucide-react';
import toast from 'react-hot-toast';
import { askOk, askText } from '../../components/AdminDialog';
import AdminLayout from '../../components/AdminLayout';
import { adminFetch } from '../../lib/adminFetch';
import { supabase } from '../../lib/supabase';
import { toYMD, rentalDays, niceRange } from '../../lib/date';

const STATUS = {
  PENDING:   { label: 'En attente',  bg: 'bg-amber-500/15',   text: 'text-amber-400',   dot: 'bg-amber-400' },
  CONFIRMED: { label: 'Confirmée',   bg: 'bg-emerald-500/15', text: 'text-emerald-400', dot: 'bg-emerald-400' },
  ACTIVE:    { label: 'En cours',    bg: 'bg-blue-500/15',    text: 'text-blue-400',    dot: 'bg-blue-400' },
  COMPLETED: { label: 'Terminée',    bg: 'bg-white/[0.08]',   text: 'text-white/40',    dot: 'bg-white/25' },
  REJECTED:  { label: 'Refusée',     bg: 'bg-red-500/15',     text: 'text-red-400',     dot: 'bg-red-400' },
  ACCEPTED:  { label: 'Acceptée',    bg: 'bg-emerald-500/15', text: 'text-emerald-400', dot: 'bg-emerald-400' },
};

function StatusBadge({ status }) {
  const s = STATUS[status] || { label: status, bg: 'bg-white/10', text: 'text-white/40', dot: 'bg-white/30' };
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold ${s.bg} ${s.text}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${s.dot}`} />
      {s.label}
    </span>
  );
}

function Delta({ v }) {
  if (v === null) return null;
  const pos = v >= 0;
  const Icon = pos ? ChevronUp : ChevronDown;
  return (
    <span className={`inline-flex items-center gap-0.5 text-[11px] font-bold px-1.5 py-0.5 rounded-md ${pos ? 'bg-emerald-500/15 text-emerald-400' : 'bg-red-500/15 text-red-400'}`}>
      <Icon size={10} /> {Math.abs(v)}%
    </span>
  );
}

function KpiCard({ label, value, sub, delta, Icon, accentColor }) {
  const c = {
    gold:    { line: 'from-gold-500/0 via-gold-500 to-gold-500/0',          glow: 'bg-gold-500/8',    icon: 'bg-gold-500/15 text-gold-400',    grad: 'from-gold-300 to-gold-500' },
    blue:    { line: 'from-blue-500/0 via-blue-500 to-blue-500/0',          glow: 'bg-blue-500/8',    icon: 'bg-blue-500/15 text-blue-400',    grad: 'from-blue-300 to-blue-400' },
    emerald: { line: 'from-emerald-500/0 via-emerald-500 to-emerald-500/0', glow: 'bg-emerald-500/8', icon: 'bg-emerald-500/15 text-emerald-400', grad: 'from-emerald-300 to-emerald-400' },
    amber:   { line: 'from-amber-500/0 via-amber-500 to-amber-500/0',       glow: 'bg-amber-500/8',   icon: 'bg-amber-500/15 text-amber-400',  grad: 'from-amber-300 to-amber-400' },
  }[accentColor];

  return (
    <div className="relative bg-[#141414] border border-white/[0.07] rounded-2xl p-5 overflow-hidden">
      <div className={`absolute inset-x-0 top-0 h-px bg-gradient-to-r ${c.line}`} />
      <div className={`absolute -top-10 -right-10 w-32 h-32 rounded-full ${c.glow} blur-3xl pointer-events-none`} />
      <div className="relative">
        <div className="flex items-start justify-between mb-4">
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${c.icon}`}>
            <Icon size={18} />
          </div>
          {delta !== undefined && <Delta v={delta} />}
        </div>
        <div className={`font-display text-3xl font-black bg-gradient-to-br ${c.grad} bg-clip-text text-transparent leading-none tabular-nums mb-1.5`}>
          {value}
        </div>
        <div className="text-white/50 text-xs font-semibold">{label}</div>
        {sub && <div className="text-white/25 text-[10px] mt-0.5">{sub}</div>}
      </div>
    </div>
  );
}

function FinanceCard({ title, rows, accent, accentColor }) {
  const c = {
    gold:    { border: 'border-gold-500/25',    title: 'text-gold-400',    line: 'from-gold-500/0 via-gold-500 to-gold-500/0',          glow: 'bg-gold-500/6',    aB: 'from-gold-500/15 to-gold-600/5',    aBorder: 'border-gold-500/25',    val: 'text-gold-300' },
    blue:    { border: 'border-blue-500/25',    title: 'text-blue-400',    line: 'from-blue-500/0 via-blue-500 to-blue-500/0',          glow: 'bg-blue-500/6',    aB: 'from-blue-500/15 to-blue-600/5',    aBorder: 'border-blue-500/25',    val: 'text-blue-300' },
    emerald: { border: 'border-emerald-500/25', title: 'text-emerald-400', line: 'from-emerald-500/0 via-emerald-500 to-emerald-500/0', glow: 'bg-emerald-500/6', aB: 'from-emerald-500/15 to-emerald-600/5', aBorder: 'border-emerald-500/25', val: 'text-emerald-300' },
  }[accentColor];

  return (
    <div className={`relative bg-[#141414] border ${c.border} rounded-2xl p-5 overflow-hidden flex flex-col gap-4`}>
      <div className={`absolute inset-x-0 top-0 h-px bg-gradient-to-r ${c.line}`} />
      <div className={`absolute -top-12 -right-12 w-36 h-36 rounded-full ${c.glow} blur-3xl pointer-events-none`} />
      <h3 className={`text-[10px] font-black uppercase tracking-[0.15em] ${c.title} relative`}>{title}</h3>
      <div className="space-y-2.5 relative">
        {rows.map(({ label, value, highlight }) => (
          <div key={label} className="flex items-center justify-between">
            <span className="text-white/30 text-xs">{label}</span>
            <span className={`text-sm font-bold tabular-nums ${highlight ? c.title : 'text-white/70'}`}>{value}</span>
          </div>
        ))}
      </div>
      <div className={`bg-gradient-to-br ${c.aB} border ${c.aBorder} rounded-xl px-4 py-3.5 text-center mt-auto relative`}>
        <p className="text-white/25 text-[10px] uppercase tracking-widest mb-1">{accent.label}</p>
        <p className={`font-display font-black text-2xl tabular-nums ${c.val}`}>{accent.value}</p>
      </div>
    </div>
  );
}

const LIVE = ['PENDING', 'ACCEPTED', 'CONFIRMED', 'ACTIVE'];
// 13/11 : tout ce qui commence avant Djillali (29/10) a déjà été récupéré par Kouider cet été
const PROFIT_CUTOFF = '2026-10-29';
const telHref = (p) => `tel:${String(p || '').replace(/[^\d+]/g, '')}`;

// Ce qui se passe aujourd'hui/demain : départs, retours, voitures dehors, retards
function TodayPanel({ bookings }) {
  const today = toYMD(new Date());
  const tomorrow = toYMD(new Date(Date.now() + 86400000));
  const live = bookings.filter(b => LIVE.includes(b.status));
  const cols = [
    { key: 'dep', title: 'Départs', Icon: ArrowRightCircle, tone: 'text-emerald-400',
      rows: live.filter(b => b.start_date === today || b.start_date === tomorrow).sort((a, b) => a.start_date.localeCompare(b.start_date)),
      when: b => (b.start_date === today ? "Aujourd'hui" : 'Demain') },
    { key: 'ret', title: 'Retours', Icon: ArrowLeftCircle, tone: 'text-blue-400',
      rows: live.filter(b => b.status !== 'PENDING' && (b.end_date === today || b.end_date === tomorrow)).sort((a, b) => a.end_date.localeCompare(b.end_date)),
      when: b => (b.end_date === today ? "Aujourd'hui" : 'Demain') },
    { key: 'out', title: 'Voitures dehors', Icon: Car, tone: 'text-gold-400',
      rows: live.filter(b => b.status !== 'PENDING' && b.start_date <= today && b.end_date > today),
      when: b => `retour ${b.end_date.slice(8, 10)}/${b.end_date.slice(5, 7)}` },
  ];
  const late = live.filter(b => b.status === 'ACTIVE' && b.end_date && b.end_date < today);

  return (
    <div>
      <div className="flex items-center gap-3 mb-4">
        <div className="h-px w-6 bg-gradient-to-r from-gold-500/40 to-transparent" />
        <span className="text-white/30 text-[10px] font-black uppercase tracking-[0.15em]">Aujourd'hui & demain</span>
        <Link href="/admin/planning" className="ml-auto flex items-center gap-1 text-gold-500/50 hover:text-gold-400 text-xs font-semibold transition-colors">
          Planning <ArrowRight size={11} />
        </Link>
      </div>
      {late.length > 0 && (
        <div className="mb-3 flex items-start gap-2.5 bg-red-500/10 border border-red-500/25 rounded-xl px-4 py-3 text-sm text-red-300">
          <AlertTriangle size={16} className="mt-0.5 flex-shrink-0" />
          <span><b>{late.length} retour{late.length > 1 ? 's' : ''} en retard</b> (toujours « En cours ») : {late.map(b => `${b.client_name} — ${b.cars?.name || '?'}`).join(' · ')}</span>
        </div>
      )}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {cols.map(({ key, title, Icon, tone, rows, when }) => (
          <div key={key} className="bg-[#141414] border border-white/[0.07] rounded-2xl p-4">
            <div className="flex items-center gap-2 mb-3">
              <Icon size={15} className={tone} />
              <span className="text-white/70 text-sm font-semibold">{title}</span>
              <span className={`ml-auto text-xs font-black tabular-nums ${rows.length ? tone : 'text-white/20'}`}>{rows.length}</span>
            </div>
            {rows.length === 0 ? (
              <p className="text-white/20 text-xs py-3 text-center">Rien de prévu</p>
            ) : (
              <ul className="space-y-2">
                {rows.slice(0, 6).map(b => (
                  <li key={b.id} className="flex items-center gap-2.5 bg-white/[0.03] rounded-xl px-3 py-2">
                    <div className="min-w-0 flex-1">
                      <p className="text-white text-xs font-semibold truncate">{b.client_name}{b.status === 'PENDING' && <span className="ml-1.5 text-amber-400 font-normal">· à confirmer</span>}</p>
                      <p className="text-white/30 text-[11px] truncate">{b.cars?.name || '—'} · {when(b)}</p>
                    </div>
                    {b.client_phone && (
                      <a href={telHref(b.client_phone)} aria-label={`Appeler ${b.client_name}`}
                        className="w-7 h-7 flex-shrink-0 flex items-center justify-center rounded-lg bg-white/[0.05] text-white/40 hover:text-gold-400 transition-colors">
                        <Phone size={12} />
                      </a>
                    )}
                  </li>
                ))}
                {rows.length > 6 && <li className="text-white/25 text-[11px] text-center">+ {rows.length - 6} autres</li>}
              </ul>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

export default function AdminDashboard() {
  const [profile, setProfile]       = useState(null);
  const [recentBookings, setRecent] = useState([]);
  const [allBookings, setAll]       = useState([]);
  const [loading, setLoading]       = useState(true);
  // 13/11 Kouider : bénéfice réel par location (en DA ou €) + « déjà récupéré » — gardé à part (/api/admin-profit), jamais dans les réglages publics
  const [profitOk, setProfitOk]     = useState(false);
  const [pcfg, setPcfg]             = useState({ rate: 275, cutoff: PROFIT_CUTOFF, items: {} });

  useEffect(() => {
    loadData();
    const sub = supabase.channel('bookings-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'bookings' }, loadData)
      .subscribe();
    return () => supabase.removeChannel(sub);
  }, []);

  const loadData = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return;
    const { data: prof } = await supabase.from('profiles').select('*').eq('id', session.user.id).single();
    setProfile(prof);
    const { data: bookings } = await supabase
      .from('bookings')
      .select('*, cars(name, base_price, resale_price, category)')
      .order('created_at', { ascending: false });
    if (!bookings) { setLoading(false); return; }
    setAll(bookings);
    setRecent(bookings.slice(0, 8));
    const pr = await adminFetch('/api/admin-profit').then(r => (r.ok ? r.json() : null)).then(j => j?.profit).catch(() => null);
    setProfitOk(!!pr);
    if (pr) setPcfg({ rate: Number(pr.rate) || 275, cutoff: pr.cutoff || PROFIT_CUTOFF, items: pr.items || {} });
    setLoading(false);
  };

  const accepted = allBookings.filter(b => ['ACCEPTED','CONFIRMED','ACTIVE','COMPLETED'].includes(b.status));
  const pending  = allBookings.filter(b => b.status === 'PENDING');

  const getNbDays = (b) => {
    if (b.nb_days && Number(b.nb_days) > 0) return Number(b.nb_days);
    return rentalDays(b.start_date, b.end_date) || 1;
  };

  const getPrixHouariJour = (b) => {
    if (b.owner_price_per_day && Number(b.owner_price_per_day) > 0) return Number(b.owner_price_per_day);
    return Number(b.cars?.base_price || 0);
  };

  const getPartHouari = (b) => {
    const brute = getPrixHouariJour(b) * getNbDays(b);
    const fp    = Number(b.final_price || 0);
    return brute > fp ? fp : brute;
  };

  // Bénéfice réel : celui noté à la main (DA → € au taux noté, ou €) sinon prix client − part Houari
  const profitOf = (b) => {
    const o = pcfg.items[b.id];
    if (o && o.da != null && o.da !== '') return Number(o.da) / (Number(pcfg.rate) || 275);
    if (o && o.eur != null && o.eur !== '') return Number(o.eur);
    return Number(b.final_price || 0) - getPartHouari(b);
  };
  const isCollected = (b) => { const o = pcfg.items[b.id]; return o && typeof o.collected === 'boolean' ? o.collected : String(b.start_date || '') < pcfg.cutoff; };
  const totalRevenue  = accepted.reduce((s, b) => s + Number(b.final_price || 0), 0);
  const houariRevenue = accepted.reduce((s, b) => s + getPartHouari(b), 0);
  const kouiderProfit = accepted.reduce((s, b) => s + profitOf(b), 0);
  const toCollect     = accepted.filter(b => !isCollected(b)).sort((a, b) => String(a.start_date).localeCompare(String(b.start_date)));
  const toCollectSum  = toCollect.reduce((s, b) => s + profitOf(b), 0);
  const collectedSum  = kouiderProfit - toCollectSum;

  const saveProfit = async (patch) => {
    if (!profitOk) { toast.error('Les bénéfices n\'ont pas pu être lus. Recharge la page avant de modifier.'); return; }
    const next = { ...pcfg, ...patch, items: { ...pcfg.items, ...(patch.items || {}) } };
    setPcfg(next);
    const r = await adminFetch('/api/admin-profit', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ profit: next }) }).catch(() => null);
    if (!r?.ok) toast.error('Erreur : pas enregistré, réessaie.');
  };
  const editProfit = async (b) => {
    const o = pcfg.items[b.id] || {};
    const cur = o.da ? `${o.da} DA` : `${Math.round(profitOf(b))} €`;
    const v = await askText(`Bénéfice réel — ${b.client_name} (${b.cars?.name || ''})\nEn dinars : 15000 DA (ou 1500000 en centimes)\nEn euros : 54 €\nVide = calcul automatique`, cur);
    if (v === null) return;
    const t = v.trim().toLowerCase().replace(/\s/g, '');
    if (!t) { saveProfit({ items: { [b.id]: { collected: o.collected } } }); return; }
    const n = Number(t.replace(/[^\d.,]/g, '').replace(',', '.'));
    if (!(n >= 0)) return;
    const isEur = /€|eur/.test(t) || (!/da|dinar|cts|centime/.test(t) && n < 1000);
    const da = /cts|centime/.test(t) || (!isEur && n >= 200000) ? n / 100 : n;   // « 1 500 000 » = centimes → 15 000 DA
    saveProfit({ items: { [b.id]: isEur ? { ...o, eur: n, da: undefined } : { ...o, da, eur: undefined } } });
  };
  const editRate = async () => { const v = await askText('Taux du marché (DA pour 1 €) :', String(pcfg.rate)); const n = Number(String(v || '').replace(',', '.')); if (n > 50) saveProfit({ rate: n }); };
  const fmtDA = (n) => `${Math.round(n).toLocaleString('fr-FR')} DA`;

  const now            = new Date();
  const thisMonthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
  const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1).toISOString();
  const lastMonthEnd   = thisMonthStart;
  const thisMonth = accepted.filter(b => b.created_at >= thisMonthStart);
  const lastMonth = accepted.filter(b => b.created_at >= lastMonthStart && b.created_at < lastMonthEnd);
  const thisCA    = thisMonth.reduce((s, b) => s + Number(b.final_price || 0), 0);
  const lastCA    = lastMonth.reduce((s, b) => s + Number(b.final_price || 0), 0);
  const thisBen   = thisMonth.reduce((s, b) => s + profitOf(b), 0);
  const lastBen   = lastMonth.reduce((s, b) => s + profitOf(b), 0);
  const caDelta   = lastCA  > 0 ? Math.round(((thisCA  - lastCA)  / lastCA)  * 100) : null;
  const benDelta  = lastBen > 0 ? Math.round(((thisBen - lastBen) / lastBen) * 100) : null;

  const fmt = (n) => `${Math.round(n).toLocaleString('fr-FR')} €`;

  return (
    <>
      <Head><title>Tableau de bord — FIK Admin</title></Head>
      <AdminLayout>
        {loading ? (
          <div className="flex items-center justify-center h-64">
            <div className="flex flex-col items-center gap-3">
              <div className="w-8 h-8 border-2 border-gold-500 border-t-transparent rounded-full animate-spin" />
              <span className="text-white/30 text-sm">Chargement...</span>
            </div>
          </div>
        ) : (
          <div className="space-y-7">

            {/* En-tête */}
            <div className="flex items-start justify-between">
              <div>
                <h1 className="font-display text-2xl font-bold text-white">
                  Bonjour{profile?.name ? ',' : ''}{' '}
                  <span className="bg-gradient-to-r from-gold-300 to-gold-500 bg-clip-text text-transparent">
                    {profile?.name}
                  </span>
                </h1>
                <p className="text-white/30 text-sm mt-0.5">
                  {new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}
                </p>
              </div>
              {pending.length > 0 && (
                <Link href="/admin/bookings"
                  className="flex items-center gap-2 bg-amber-500/10 border border-amber-500/25 rounded-xl px-3 py-2 text-amber-400 text-xs font-bold hover:bg-amber-500/15 transition-all">
                  <AlertCircle size={13} className="animate-pulse" />
                  {pending.length} en attente
                </Link>
              )}
            </div>

            <TodayPanel bookings={allBookings} />

            {/* KPIs */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <KpiCard Icon={CalendarCheck} accentColor="blue"    label="Réservations"   value={allBookings.length} sub={`${thisMonth.length} ce mois`} />
              <KpiCard Icon={Clock}         accentColor="amber"   label="En attente"     value={pending.length}    sub="À confirmer" />
              <KpiCard Icon={Banknote}      accentColor="gold"    label="CA ce mois"     value={fmt(thisCA)}       sub={`vs ${fmt(lastCA)}`} delta={caDelta} />
              <KpiCard Icon={TrendingUp}    accentColor="emerald" label="Bénéfice mois"  value={fmt(thisBen)}      sub={`vs ${fmt(lastBen)}`} delta={benDelta} />
            </div>

            {/* Répartition financière */}
            <div>
              <div className="flex items-center gap-3 mb-4">
                <div className="h-px flex-1 bg-gradient-to-r from-gold-500/30 to-transparent" />
                <span className="text-white/30 text-[10px] font-black uppercase tracking-[0.15em]">Répartition financière</span>
                <div className="h-px flex-1 bg-gradient-to-l from-gold-500/30 to-transparent" />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <FinanceCard
                  title="Kouider — Bénéfice" accentColor="gold"
                  rows={[
                    { label: 'CA total clients',    value: fmt(totalRevenue) },
                    { label: 'Payé à Houari',       value: `−${fmt(houariRevenue)}` },
                    { label: 'Bénéfice net (réel)', value: `+${fmt(kouiderProfit)}` },
                    { label: 'Déjà récupéré',       value: fmt(collectedSum) },
                    { label: 'À récupérer',         value: fmt(toCollectSum), highlight: true },
                    { label: 'Locations gérées',    value: accepted.length },
                  ]}
                  accent={{ label: 'À récupérer (Kouider)', value: `${fmt(toCollectSum)} · ${fmtDA(toCollectSum * pcfg.rate)}` }}
                />
                <FinanceCard
                  title="Houari — Propriétaire" accentColor="blue"
                  rows={[
                    { label: 'Part propriétaire',   value: fmt(houariRevenue), highlight: true },
                    { label: 'Locations',           value: accepted.length },
                    { label: 'En attente',          value: pending.length },
                    { label: '% du CA',             value: `${totalRevenue > 0 ? Math.round((houariRevenue / totalRevenue) * 100) : 0}%` },
                  ]}
                  accent={{ label: 'Revenu total Houari', value: fmt(houariRevenue) }}
                />
                <FinanceCard
                  title="Total combiné" accentColor="emerald"
                  rows={[
                    { label: 'CA total',            value: fmt(totalRevenue), highlight: true },
                    { label: 'Bénéfice Kouider',    value: fmt(kouiderProfit) },
                    { label: 'Part Houari',         value: fmt(houariRevenue) },
                    { label: 'Réservations',        value: accepted.length },
                  ]}
                  accent={{ label: "Chiffre d'affaires", value: fmt(totalRevenue) }}
                />
              </div>
            </div>

            {/* 13/11 : bénéfice à récupérer, location par location */}
            <div className="bg-[#141414] border border-gold-500/25 rounded-2xl p-5">
              <div className="flex items-center justify-between gap-2 mb-3">
                <h3 className="text-[10px] font-black uppercase tracking-[0.15em] text-gold-400">Mon bénéfice</h3>
                <button onClick={editRate} className="text-white/40 text-[11px] underline decoration-dotted">1 € = {pcfg.rate} DA</button>
              </div>
              {/* 13/11 Kouider : une case « tout depuis le début » + une case qui repart à zéro à chaque récupération */}
              <div className="grid grid-cols-2 gap-3 mb-4">
                <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3 text-center">
                  <p className="text-white/40 text-[10px] uppercase tracking-widest">Gagné depuis le début</p>
                  <p className="font-display font-black text-xl text-white tabular-nums mt-1">{fmt(kouiderProfit)}</p>
                  <p className="text-white/35 text-[11px] tabular-nums">{fmtDA(kouiderProfit * pcfg.rate)} · {accepted.length} loc.</p>
                </div>
                <div className="rounded-xl border border-gold-500/30 bg-gold-500/10 p-3 text-center">
                  <p className="text-gold-400/80 text-[10px] uppercase tracking-widest">À récupérer</p>
                  <p className="font-display font-black text-xl text-gold-300 tabular-nums mt-1">{fmt(toCollectSum)}</p>
                  <p className="text-gold-400/60 text-[11px] tabular-nums">{fmtDA(toCollectSum * pcfg.rate)} · {toCollect.length} loc.</p>
                </div>
              </div>
              {toCollect.length > 0 && <button onClick={async () => { if ((await askOk(`Tu as récupéré ${fmt(toCollectSum)} (${fmtDA(toCollectSum * pcfg.rate)}) ?\nLa case « À récupérer » repart à zéro.`))) saveProfit({ items: Object.fromEntries(toCollect.map(b => [b.id, { ...(pcfg.items[b.id] || {}), collected: true }])) }); }} className="mb-3 w-full py-2.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-sm font-bold">💰 J'ai récupéré cet argent → remettre à zéro</button>}
              {toCollect.length === 0 ? <p className="text-white/40 text-sm text-center">Tout est récupéré ✅ — la case repart de zéro avec la prochaine location.</p> : toCollect.map(b => { const o = pcfg.items[b.id] || {}; const manual = (o.da != null && o.da !== '') || (o.eur != null && o.eur !== ''); return (
                <div key={b.id} className="flex items-center gap-2 py-2.5 border-b border-white/[0.06] last:border-0">
                  <div className="flex-1 min-w-0">
                    <p className="text-white text-sm font-semibold truncate">{b.client_name} · {b.cars?.name || '—'}</p>
                    <p className="text-white/35 text-[11px]">{niceRange(b.start_date, b.end_date)} · {manual ? 'noté à la main' : 'calculé'}</p>
                  </div>
                  <button onClick={() => editProfit(b)} className="text-right">
                    <p className="text-gold-300 text-sm font-bold tabular-nums">{fmt(profitOf(b))}</p>
                    <p className="text-white/40 text-[11px] tabular-nums">{o.da ? fmtDA(o.da) : fmtDA(profitOf(b) * pcfg.rate)} ✏️</p>
                  </button>
                  <button onClick={() => saveProfit({ items: { [b.id]: { ...o, collected: true } } })} className="ml-1 px-2.5 py-2 rounded-lg bg-emerald-500/15 text-emerald-400 text-xs font-bold">✓ Récupéré</button>
                </div>); })}
              {accepted.some(isCollected) && <details className="mt-3"><summary className="text-white/35 text-[11px] cursor-pointer">Déjà récupéré ({accepted.filter(isCollected).length}) — toucher pour annuler</summary>
                {accepted.filter(isCollected).map(b => <div key={b.id} className="flex items-center justify-between py-1.5 text-xs text-white/50"><span className="truncate">{b.client_name} · {niceRange(b.start_date, b.end_date)}</span><span className="flex items-center gap-2"><span className="tabular-nums">{fmt(profitOf(b))}</span><button onClick={() => saveProfit({ items: { [b.id]: { ...(pcfg.items[b.id] || {}), collected: false } } })} aria-label="Remettre à encaisser" title="Remettre à encaisser" className="text-amber-400 px-2 py-1.5">↺</button></span></div>)}
              </details>}
            </div>

            {/* Réservations récentes */}
            <div>
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="h-px w-6 bg-gradient-to-r from-gold-500/40 to-transparent" />
                  <span className="text-white/30 text-[10px] font-black uppercase tracking-[0.15em]">Réservations récentes</span>
                </div>
                <Link href="/admin/bookings"
                  className="flex items-center gap-1 text-gold-500/50 hover:text-gold-400 text-xs font-semibold transition-colors">
                  Voir tout <ArrowRight size={11} />
                </Link>
              </div>

              <div className="relative bg-[#141414] border border-white/[0.07] rounded-2xl overflow-hidden">
                <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/10 to-transparent" />
                {recentBookings.length === 0 ? (
                  <div className="py-16 text-center">
                    <CalendarCheck size={32} className="text-white/10 mx-auto mb-3" />
                    <p className="text-white/25 text-sm">Aucune réservation pour l'instant</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="border-b border-white/[0.05]">
                          <th className="px-5 py-3 text-white/20 text-[10px] font-black uppercase tracking-widest text-left">Client</th>
                          <th className="px-5 py-3 text-white/20 text-[10px] font-black uppercase tracking-widest text-left hidden md:table-cell">Véhicule</th>
                          <th className="px-5 py-3 text-white/20 text-[10px] font-black uppercase tracking-widest text-left hidden lg:table-cell">Dates</th>
                          <th className="px-5 py-3 text-white/20 text-[10px] font-black uppercase tracking-widest text-right">Montant</th>
                          <th className="px-5 py-3 text-white/20 text-[10px] font-black uppercase tracking-widest text-right">Statut</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/[0.04]">
                        {recentBookings.map((b) => {
                          const total = Number(b.final_price || 0);
                          return (
                            <tr key={b.id} className="hover:bg-white/[0.02] transition-colors">
                              <td className="px-5 py-3.5">
                                <p className="text-white text-sm font-semibold leading-tight">{b.client_name}</p>
                                <p className="text-white/20 text-xs mt-0.5">{b.client_phone}</p>
                              </td>
                              <td className="px-5 py-3.5 hidden md:table-cell">
                                <span className="text-white/45 text-sm">{b.cars?.name || '—'}</span>
                              </td>
                              <td className="px-5 py-3.5 hidden lg:table-cell">
                                <span className="text-white/25 text-xs tabular-nums">{niceRange(b.start_date, b.end_date)}</span>
                              </td>
                              <td className="px-5 py-3.5 text-right">
                                <span className="bg-gradient-to-r from-gold-300 to-gold-500 bg-clip-text text-transparent font-black text-sm tabular-nums">
                                  {Math.round(total).toLocaleString('fr-FR')} €
                                </span>
                              </td>
                              <td className="px-5 py-3.5 text-right">
                                <StatusBadge status={b.status} />
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>

          </div>
        )}
      </AdminLayout>
    </>
  );
}
