// Fenêtres de l'admin (remplacent confirm / prompt / alert du navigateur) : const ok = await askOk('…')
import { useEffect, useRef, useState } from 'react';

let show = null;
const ask = (o) => new Promise((done) => { if (show) show({ ...o, done }); else done(o.kind === 'text' ? null : false); });
/** Première ligne = le titre, le reste = le détail. `danger` : bouton rouge. */
export const askOk = (text, { ok = 'Confirmer', danger = false } = {}) => ask({ kind: 'ok', text, ok, danger });
// Tout ce qui passe par la corbeille le dit (abonnés et effacement final : non).
export const askDelete = (text) => askOk(/abonné|pour toujours/.test(text) ? text : `${text}\nGardé 30 jours dans Corbeille & historique.`, { ok: 'Supprimer', danger: true });
/** Renvoie le texte tapé, ou null si annulé. */
export const askText = (text, value = '', { ok = 'Enregistrer', numeric = false } = {}) => ask({ kind: 'text', text, value: String(value ?? ''), ok, numeric });

export default function AdminDialog() {
  const [d, setD] = useState(null);
  const [v, setV] = useState('');
  const box = useRef(null);
  useEffect(() => { show = (o) => { setV(o.value || ''); setD(o); }; return () => { show = null; }; }, []);
  const close = (r) => { d?.done(r); setD(null); };
  const no = () => close(d.kind === 'text' ? null : false);
  useEffect(() => {
    if (!d) return;
    const before = document.activeElement;
    box.current?.querySelector(d.kind === 'text' ? 'input' : '[data-main]')?.focus();
    box.current?.querySelector('input')?.select();
    const key = (e) => {
      if (e.key === 'Escape') { e.stopPropagation(); no(); }
      if (e.key === 'Tab') {   // le focus reste dans la fenêtre
        const f = [...box.current.querySelectorAll('input,button')], i = f.indexOf(document.activeElement);
        e.preventDefault(); f[(i + (e.shiftKey ? f.length - 1 : 1)) % f.length].focus();
      }
    };
    window.addEventListener('keydown', key, true);
    return () => { window.removeEventListener('keydown', key, true); before?.focus?.(); };
  }, [d]);
  if (!d) return null;
  const [title, ...rest] = d.text.split('\n');
  return (
    <div className="fixed inset-0 z-[200] flex items-end sm:items-center justify-center p-4 bg-black/70 backdrop-blur-sm" onMouseDown={(e) => e.target === e.currentTarget && no()}>
      <form ref={box} role="dialog" aria-modal="true" aria-labelledby="adm-dlg" onSubmit={(e) => { e.preventDefault(); close(d.kind === 'text' ? v : true); }}
        className="w-full max-w-sm bg-[#161616] border border-white/10 rounded-2xl p-5 shadow-2xl">
        <p id="adm-dlg" className="text-white font-semibold text-base leading-snug">{title}</p>
        {rest.some(Boolean) && <p className="text-white/55 text-sm mt-2 whitespace-pre-line">{rest.join('\n').trim()}</p>}
        {d.kind === 'text' && <input value={v} onChange={(e) => setV(e.target.value)} inputMode={d.numeric ? 'decimal' : undefined} aria-label={title} className="input-dark w-full mt-4 py-3 text-base" />}
        <div className="grid grid-cols-2 gap-3 mt-5">
          <button type="button" onClick={no} className="py-3 rounded-xl bg-white/[0.06] border border-white/10 text-white/80 text-sm font-semibold hover:bg-white/10">Annuler</button>
          <button type="submit" data-main className={`py-3 rounded-xl text-sm font-bold ${d.danger ? 'bg-red-500/90 text-white hover:bg-red-500' : 'bg-gold-500 text-black hover:bg-gold-400'}`}>{d.ok}</button>
        </div>
      </form>
    </div>
  );
}
