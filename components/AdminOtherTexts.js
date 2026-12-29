import { useEffect, useState } from 'react';
import { Loader2, Save, RotateCcw } from 'lucide-react';
import toast from 'react-hot-toast';
import { adminFetch } from '../lib/adminFetch';

// 29/12 : les phrases et photos écrites directement dans les pages (hors dictionnaire). Même route que Dzaryx (/api/site-texts).
const api = async (body) => { const r = await adminFetch('/api/site-texts', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }); const d = await r.json().catch(() => ({})); if (!r.ok) throw new Error(d.error || `erreur ${r.status}`); return d; };
const refresh = () => adminFetch('/api/refresh', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ kind: 'settings' }) }).catch(() => {});

function Row({ r, onDone }) {
  const [v, setV] = useState(r.fr), [busy, setBusy] = useState(false);
  const send = async (reset) => {
    setBusy(true);
    try {
      const d = await api(reset ? { key: r.key, reset: true } : { key: r.key, fr: v.trim() });
      await refresh();
      toast.success(reset ? 'Texte d’origine remis' : d.missing?.length ? 'Enregistré. Une traduction n’a pas pu se faire : réessaie plus tard.' : 'Enregistré, visible sur le site');
      onDone();
    } catch (e) { toast.error('Pas enregistré : ' + e.message); } finally { setBusy(false); }
  };
  return (
    <div className={`bg-[#141414] border rounded-xl p-4 ${r.changed ? 'border-gold-500/30' : 'border-white/[0.07]'}`}>
      <div className="flex items-center justify-between gap-2 mb-2">
        <span className="text-white/35 text-[11px]">{r.image ? 'Photo' : 'Texte'} · {r.where}</span>
        {r.changed && <button onClick={() => send(true)} disabled={busy} className="flex items-center gap-1 text-[11px] text-red-400/60 hover:text-red-400"><RotateCcw size={11} /> {r.image ? 'Photo' : 'Texte'} d&apos;origine</button>}
      </div>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {r.image && <img src={v} alt="" className="h-28 rounded-lg object-cover mb-2" />}
      <textarea aria-label={r.image ? 'Adresse de la photo' : 'Texte français'} rows={Math.min(6, Math.ceil(v.length / 70) || 1)} value={v} onChange={(e) => setV(e.target.value)}
        className="w-full bg-white/[0.04] border border-white/10 rounded-lg px-3 py-2 text-sm text-white outline-none focus:border-gold-500/40" />
      {v.trim() && v.trim() !== r.fr && (
        <button onClick={() => send(false)} disabled={busy} className="mt-2 inline-flex items-center gap-2 bg-gold-500 hover:bg-gold-400 text-black font-bold text-xs px-4 py-2.5 rounded-lg disabled:opacity-50">
          {busy ? <Loader2 size={13} className="animate-spin" /> : <Save size={13} />} Enregistrer
        </button>
      )}
    </div>
  );
}

export default function OtherTexts({ q }) {
  const [hits, setHits] = useState(null), [n, setN] = useState(0), s = q.trim();
  useEffect(() => {
    if (s.length < 3) { setHits(null); return undefined; }
    let live = true;
    const t = setTimeout(() => api({ q: s }).then((d) => live && setHits((d.hits || []).filter((h) => h.key.startsWith('tx:'))), (e) => { if (live) { setHits([]); toast.error('Recherche impossible : ' + e.message); } }), 450);
    return () => { live = false; clearTimeout(t); };
  }, [s, n]);
  if (s.length < 3) return <p className="text-white/35 text-xs text-center mt-8">Une phrase ou une photo d&apos;une page n&apos;est pas ici ? Écris-la dans la recherche : tout le site se modifie.</p>;
  if (!hits?.length) return null;
  return (
    <section className="mt-8">
      <h2 className="text-white/70 text-sm font-semibold mb-3">Dans les pages du site</h2>
      <div className="space-y-3">{hits.map((r) => <Row key={`${r.key}${r.fr}`} r={r} onDone={() => setN((x) => x + 1)} />)}</div>
    </section>
  );
}
