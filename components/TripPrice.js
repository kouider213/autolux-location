// Fiche voiture : le client choisit ses dates et voit le prix de SON séjour ; la réservation s'ouvre avec ces dates (27/12/2026).
// Même calcul que la réservation (blocs de 24 h, durée minimum de la voiture). On n'écrit jamais « disponible ».
import AltPrice from './AltPrice';
import { useEffect, useState } from 'react';
import { rentalDays, toYMD, fromYMD } from '../lib/date';
import { daysTxt } from '../lib/agencies';

const KEY = 'fik:dates', isYmd = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s || '');
const plus = (ymd, n) => { const d = fromYMD(ymd); d.setDate(d.getDate() + n); return toYMD(d); };

const TXT = {
  fr: { h: 'Le prix de votre séjour', from: 'Départ', to: 'Retour', out: 'Hors options. On vérifie et on vous confirme sur WhatsApp.', min: (d) => `Location de ${d} minimum : choisissez un retour plus tard.`, taken: 'Cette voiture est déjà prise à ces dates. Changez les dates ou regardez les autres voitures plus bas.' },
  en: { h: 'The price of your stay', from: 'Pick-up', to: 'Return', out: 'Options not included. We check and confirm on WhatsApp.', min: (d) => `Minimum rental: ${d}. Please choose a later return.`, taken: 'This car is already booked on these dates. Change the dates or see the other cars below.' },
  es: { h: 'El precio de su estancia', from: 'Recogida', to: 'Devolución', out: 'Opciones no incluidas. Lo comprobamos y le confirmamos por WhatsApp.', min: (d) => `Alquiler mínimo: ${d}. Elija una devolución más tarde.`, taken: 'Este coche ya está reservado en esas fechas. Cambie las fechas o vea los otros coches más abajo.' },
  ar: { h: 'سعر إقامتكم', from: 'الانطلاق', to: 'العودة', out: 'دون الخيارات. نتحقق ونؤكد لكم عبر واتساب.', min: (d) => `الحد الأدنى للكراء ${d}: اختاروا تاريخ عودة لاحقا.`, taken: 'هذه السيارة محجوزة في هذه التواريخ. غيّروا التواريخ أو شاهدوا السيارات الأخرى في الأسفل.' },
};

/** Dates gardées d'une voiture à l'autre (cet onglet seulement). days = 0 tant que ce n'est pas un vrai séjour. */
export function useTrip(minDays, carId) {
  const [d, setD] = useState({ from: '', to: '' }), [busy, setBusy] = useState([]);
  useEffect(() => { try { const s = JSON.parse(sessionStorage.getItem(KEY) || 'null'); if (isYmd(s?.from) && isYmd(s?.to) && s.from >= toYMD(new Date()) && s.to > s.from) setD({ from: s.from, to: s.to }); } catch { /* navigation privée */ } }, []);
  useEffect(() => { let on = true; setBusy([]); if (d.from && carId) fetch(`/api/busy?car=${encodeURIComponent(carId)}`).then((r) => (r.ok ? r.json() : [])).then((b) => { if (on) setBusy(Array.isArray(b) ? b : []); }).catch(() => {}); return () => { on = false; }; }, [carId, !!d.from]); // eslint-disable-line react-hooks/exhaustive-deps
  const set = (n) => {
    if (n.from && !(n.to > n.from)) n = { ...n, to: plus(n.from, Math.max(1, minDays)) };   // un départ suffit pour voir un prix
    setD(n); try { sessionStorage.setItem(KEY, JSON.stringify(n)); } catch { /* navigation privée */ }
  };
  const ok = isYmd(d.from) && isYmd(d.to) && d.to > d.from && d.from >= toYMD(new Date()), n = ok ? rentalDays(d.from, d.to) : 0;
  const short = ok && n < minDays, taken = ok && busy.some((b) => String(b.start_date).slice(0, 10) <= d.to && String(b.end_date).slice(0, 10) >= d.from);
  return { ...d, set, length: n, days: short ? 0 : n, short, taken, query: ok && !short && !taken ? `&from=${d.from}&to=${d.to}` : '' };
}

export default function TripPrice({ trip, minDays, price, cur, id, currency, lang }) {
  const x = TXT[lang] || TXT.fr, today = toYMD(new Date()), f = (n) => Number(n).toLocaleString('fr-FR');
  const field = (k, label, min) => (
    <label className="min-w-0 block">
      <span className="block text-white/60 text-xs font-body mb-1.5">{label}</span>
      <input type="date" value={trip[k]} min={min} onChange={(e) => trip.set({ from: trip.from, to: trip.to, [k]: e.target.value })}
        className="block w-full min-w-0 h-12 px-3 rounded-xl bg-white/[0.05] border border-white/[0.12] focus:border-gold-500/60 outline-none text-white text-[16px] font-body" style={{ colorScheme: 'dark', WebkitAppearance: 'none' }} />
    </label>
  );
  return (
    <section className="rounded-2xl border border-gold-500/25 bg-gold-500/[0.05] p-5" aria-label={x.h}>
      <h2 className="text-white font-semibold text-base font-body mb-4">{x.h}</h2>
      <div className="grid grid-cols-2 gap-3">{field('from', x.from, today)}{field('to', x.to, trip.from ? plus(trip.from, 1) : today)}</div>
      <div aria-live="polite">
        {trip.short && <p className="mt-4 text-amber-300/90 text-sm font-body">{x.min(daysTxt(minDays, lang))}</p>}
        {trip.taken && !trip.short && <p className="mt-4 text-amber-300/90 text-sm font-body leading-relaxed">{x.taken}</p>}
        {trip.days > 0 && !trip.taken && (<>
          <div className="mt-4 flex items-end justify-between gap-3">
            <span className="text-white/70 text-sm font-body pb-1">{daysTxt(trip.days, lang)} × {f(price)} {cur}</span>
            <span className="font-body font-bold text-gold-400 text-3xl leading-none tabular-nums">{f(price * trip.days)} {cur}</span>
          </div>
          <AltPrice id={id} amount={price * trip.days} currency={currency} className="block text-end text-white/70 text-sm mt-1.5" />
          <p className="mt-3 text-white/55 text-xs font-body">{x.out}</p>
        </>)}
      </div>
    </section>
  );
}
