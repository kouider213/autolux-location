// Dates (28/12/2026, Kouider : « c'est pas tout le monde qui lit mois, date, année ») : plus de champ du téléphone, qui suit SON format.
// La date est toujours écrite en lettres (10 févr. 2027, mercredi) et se choisit dans notre calendrier. Naissance : jour, mois en lettres, année.
import { useEffect, useRef, useState } from 'react';
import { CalendarDays } from 'lucide-react';
import StayCalendar from './StayCalendar';
import { fromYMD } from '../lib/date';

const LOC = { fr: 'fr-FR', ar: 'ar-DZ', en: 'en-GB', es: 'es-ES' };
const TX = {
  fr: { pick: 'Choisir', tap: 'touchez le jour', d: 'Jour', m: 'Mois', y: 'Année' },
  en: { pick: 'Choose', tap: 'tap the day', d: 'Day', m: 'Month', y: 'Year' },
  es: { pick: 'Elegir', tap: 'toque el día', d: 'Día', m: 'Mes', y: 'Año' },
  ar: { pick: 'اختيار', tap: 'المسوا اليوم', d: 'اليوم', m: 'الشهر', y: 'السنة' },
};
const say = (ymd, lang, o) => fromYMD(ymd).toLocaleDateString(LOC[lang] || LOC.fr, o);

/** Deux cases (début, fin) + calendrier qui s'ouvre dessous. onChange({ from, to }) : « to » vide = le parent peut proposer une fin. */
export function RangeFields({ from, to, onChange, lang, labels, className = '' }) {
  const x = TX[lang] || TX.fr, [open, setOpen] = useState(''), box = useRef(null);   // open = 'from' | 'to' | ''
  useEffect(() => {
    if (!open) return undefined;
    const out = (e) => { if (!box.current?.contains(e.target)) setOpen(''); }, esc = (e) => { if (e.key === 'Escape') setOpen(''); };
    document.addEventListener('pointerdown', out); document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('pointerdown', out); document.removeEventListener('keydown', esc); };
  }, [open]);
  const pick = (d) => {
    if (open === 'to' && from && d > from) { onChange({ from, to: d }); setOpen(''); return; }
    onChange({ from: d, to: open === 'from' && to > d ? to : '' }); setOpen('to');   // un jour avant le début = nouveau début
  };
  const cell = (k, v, label) => (
    <button key={k} type="button" onClick={() => setOpen(open === k ? '' : k === 'to' && !from ? 'from' : k)} aria-expanded={open === k} data-date={k}
      className={`min-w-0 text-start rounded-xl px-3 py-2.5 min-h-[62px] bg-white/[0.05] border transition-colors ${open === k ? 'border-gold-500' : 'border-white/[0.12] hover:border-gold-500/50'}`}>
      <span className="block text-white/60 text-xs font-body">{label}</span>
      {v ? (<>
        <span className="block text-white font-semibold text-[15px] font-body leading-tight mt-0.5 whitespace-nowrap">{say(v, lang, { day: 'numeric', month: 'short', year: 'numeric' })}</span>
        <span className="block text-white/55 text-xs font-body first-letter:uppercase">{say(v, lang, { weekday: 'long' })}</span>
      </>) : <span className="flex items-center gap-1.5 text-gold-300 font-semibold text-[15px] font-body mt-1"><CalendarDays size={15} />{x.pick}</span>}
    </button>
  );
  return (
    <div ref={box} className={className}>
      <div className="grid grid-cols-2 gap-3">{cell('from', from, labels[0])}{cell('to', to, labels[1])}</div>
      {open && (
        <div className="mt-3 rounded-2xl border border-gold-500/25 bg-[#111] p-3 sm:p-4">
          <p className="text-gold-300 text-sm font-semibold font-body text-center mb-3" aria-live="polite">{labels[open === 'to' ? 1 : 0]} : {x.tap}</p>
          <StayCalendar plain busy={[]} from={from} to={to} pick={pick} lang={lang} />
        </div>
      )}
    </div>
  );
}

/** Date de naissance : jour, mois en lettres, année. onChange('AAAA-MM-JJ') quand les trois sont là et que la date existe, sinon ''. */
export function BirthFields({ value, onChange, lang, label }) {
  const x = TX[lang] || TX.fr, cut = (v) => { const [y = '', m = '', d = ''] = String(v || '').split('-'); return { y, m, d }; };
  const [p, setP] = useState(cut(value));
  useEffect(() => { if (value) setP(cut(value)); }, [value]);
  const set = (k) => (e) => {
    const n = { ...p, [k]: e.target.value };
    const max = n.m ? new Date(+(n.y || 2000), +n.m, 0).getDate() : 31;   // 31 février → 28 ou 29
    if (+n.d > max) n.d = '';
    setP(n); onChange(n.y && n.m && n.d ? `${n.y}-${n.m}-${n.d}` : '');
  };
  const two = (i) => String(i).padStart(2, '0'), year = new Date().getFullYear(), days = p.m ? new Date(+(p.y || 2000), +p.m, 0).getDate() : 31;
  const sel = (k, name, auto, opts) => (
    <select value={p[k]} onChange={set(k)} aria-label={`${label} : ${name}`} autoComplete={auto} className="input-dark !px-2.5 min-w-0">
      <option value="">{name}</option>{opts.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
    </select>
  );
  return (
    <div className="grid grid-cols-[1fr_1.6fr_1.2fr] gap-2">
      {sel('d', x.d, 'bday-day', Array.from({ length: days }, (_, i) => [two(i + 1), i + 1]))}
      {sel('m', x.m, 'bday-month', Array.from({ length: 12 }, (_, i) => [two(i + 1), say(`2024-${two(i + 1)}-15`, lang, { month: 'long' })]))}
      {sel('y', x.y, 'bday-year', Array.from({ length: year - 1919 }, (_, i) => [String(year - i), year - i]))}
    </div>
  );
}
