// Calendrier d'un bien à louer : jours libres, jours pris (barrés), séjour choisi. Utilisable au doigt et au clavier.
import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { addMonths, nightTaken, todayDz } from '../lib/stay';

const LOC = { fr: 'fr-FR', ar: 'ar-DZ', en: 'en-GB', es: 'es-ES' };
const TX = {
  fr: { free: 'Libre', taken: 'Pris', you: 'Votre séjour', prev: 'Mois précédent', next: 'Mois suivant', from: 'arrivée', to: 'départ' },
  ar: { free: 'متاح', taken: 'محجوز', you: 'إقامتكم', prev: 'الشهر السابق', next: 'الشهر التالي', from: 'الوصول', to: 'المغادرة' },
  en: { free: 'Free', taken: 'Taken', you: 'Your stay', prev: 'Previous month', next: 'Next month', from: 'arrival', to: 'departure' },
  es: { free: 'Libre', taken: 'Ocupado', you: 'Su estancia', prev: 'Mes anterior', next: 'Mes siguiente', from: 'llegada', to: 'salida' },
};
const at = (d) => new Date(`${d}T12:00:00Z`), show = (d, lang, o) => at(d).toLocaleDateString(LOC[lang] || LOC.fr, { timeZone: 'UTC', ...o });

/** pick(jour) : le parent décide si c'est l'arrivée ou le départ. canEnd(jour) : un jour pris peut quand même être un départ. */
export default function StayCalendar({ busy, from, to, pick, canEnd, lang, start, plain }) {
  const x = TX[lang] || TX.fr, today = todayDz(), [month, setMonth] = useState(`${(from || start || today).slice(0, 7)}-01`);
  useEffect(() => { if (from) setMonth(`${from.slice(0, 7)}-01`); }, [from]);
  const first = `${today.slice(0, 7)}-01`, lead = (at(month).getUTCDay() + 6) % 7, count = new Date(Date.UTC(+month.slice(0, 4), +month.slice(5, 7), 0)).getUTCDate();
  const days = Array.from({ length: count }, (_, i) => `${month.slice(0, 8)}${String(i + 1).padStart(2, '0')}`);
  const nav = 'w-11 h-11 rounded-full flex items-center justify-center text-white/80 border border-white/[0.12] hover:border-gold-500/50 hover:text-gold-300 disabled:opacity-25 disabled:pointer-events-none transition-colors';
  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <button type="button" className={nav} disabled={month <= first} onClick={() => setMonth(addMonths(month, -1))} aria-label={x.prev}><ChevronLeft size={18} className="rtl:rotate-180" /></button>
        <p className="text-white font-semibold text-base first-letter:uppercase" aria-live="polite">{show(month, lang, { month: 'long', year: 'numeric' })}</p>
        <button type="button" className={nav} disabled={month >= addMonths(first, 23)} onClick={() => setMonth(addMonths(month, 1))} aria-label={x.next}><ChevronRight size={18} className="rtl:rotate-180" /></button>
      </div>
      <div className="grid grid-cols-7 text-center text-white/45 text-[11px] font-medium mb-1" aria-hidden="true">
        {Array.from({ length: 7 }, (_, i) => <span key={i} className="py-1">{show(`2024-01-0${i + 1}`, lang, { weekday: 'short' }).replace('.', '')}</span>)}
      </div>
      <div className="grid grid-cols-7 gap-y-1">
        {Array.from({ length: lead }, (_, i) => <span key={`v${i}`} />)}
        {days.map((d) => {
          const past = d < today, taken = nightTaken(busy, d), end = !!canEnd?.(d), off = past || (taken && !end), edge = d === from || d === to, mid = from && to && d > from && d < to;
          const state = plain ? '' : d === from ? x.from : d === to ? x.to : mid ? x.you : taken ? x.taken : past || plain ? '' : x.free;
          return (
            <span key={d} className={`flex justify-center ${mid ? 'bg-gold-500/15' : ''} ${d === from && to ? 'bg-gradient-to-r from-transparent from-50% to-gold-500/15 to-50% rtl:bg-gradient-to-l' : ''} ${d === to ? 'bg-gradient-to-l from-transparent from-50% to-gold-500/15 to-50% rtl:bg-gradient-to-r' : ''}`}>
              <button type="button" disabled={off} onClick={() => pick(d)} aria-pressed={edge || undefined}
                aria-label={`${show(d, lang, { day: 'numeric', month: 'long', year: 'numeric' })}${state ? `, ${state}` : ''}`}
                className={`w-full max-w-[44px] h-11 rounded-full text-sm tabular-nums transition-colors ${edge ? 'bg-gold-500 text-noir-950 font-bold' : past ? 'text-white/20' : taken ? `text-white/35 line-through decoration-red-400/80 decoration-2 ${end ? 'border border-dashed border-white/25' : 'bg-red-500/[0.08]'}` : 'text-white font-medium hover:bg-white/10'} ${d === today && !edge ? 'ring-1 ring-white/25' : ''}`}>
                {Number(d.slice(8))}
              </button>
            </span>
          );
        })}
      </div>
      {!plain && <div className="flex flex-wrap gap-x-5 gap-y-2 mt-4 text-white/65 text-xs" aria-hidden="true">
        <span className="inline-flex items-center gap-2"><i className="w-3.5 h-3.5 rounded-full border border-white/50" />{x.free}</span>
        <span className="inline-flex items-center gap-2"><i className="w-3.5 h-3.5 rounded-full bg-red-500/25 border border-red-400/60" />{x.taken}</span>
        <span className="inline-flex items-center gap-2"><i className="w-3.5 h-3.5 rounded-full bg-gold-500" />{x.you}</span>
      </div>}
    </div>
  );
}
