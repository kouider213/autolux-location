// « Vos dates » (28/12/2026) : accueil et page Location. Le client donne ses dates une fois, chaque voiture affiche le total de SON séjour.
// Mêmes dates gardées que la fiche voiture (useTrip) et même calcul que la réservation. On n'écrit jamais « disponible ».
import Link from 'next/link';
import { ArrowRight, X } from 'lucide-react';
import { fromYMD, toYMD } from '../lib/date';
import { daysTxt } from '../lib/agencies';
import { trackEvent } from '../lib/tracker';

const TXT = {
  fr: { h: 'Quand venez-vous à Oran ?', s: 'Mettez vos dates : chaque voiture affiche le prix total de votre séjour.', from: 'Départ', to: 'Retour', go: 'Voir les prix', all: 'Voir les voitures', on: (d) => `Prix totaux pour ${d}, hors options. On vérifie et on vous confirme sur WhatsApp.`, clear: 'Effacer les dates' },
  en: { h: 'When are you coming to Oran?', s: 'Enter your dates and every car shows the total price of your stay.', from: 'Pick-up', to: 'Return', go: 'See prices', all: 'See the cars', on: (d) => `Total prices for ${d}, options not included. We check and confirm on WhatsApp.`, clear: 'Clear dates' },
  es: { h: '¿Cuándo viene a Orán?', s: 'Indique sus fechas y cada coche muestra el precio total de su estancia.', from: 'Recogida', to: 'Devolución', go: 'Ver precios', all: 'Ver los coches', on: (d) => `Precios totales para ${d}, opciones no incluidas. Lo comprobamos y le confirmamos por WhatsApp.`, clear: 'Borrar fechas' },
  ar: { h: 'متى تأتون إلى وهران؟', s: 'أدخلوا تواريخكم وستعرض كل سيارة السعر الإجمالي لإقامتكم.', from: 'الانطلاق', to: 'العودة', go: 'عرض الأسعار', all: 'عرض السيارات', on: (d) => `السعر الإجمالي لمدة ${d}، دون الخيارات. نتحقق ونؤكد لكم عبر واتساب.`, clear: 'مسح التواريخ' },
};
const next = (ymd) => { const d = fromYMD(ymd); d.setDate(d.getDate() + 1); return toYMD(d); };

export default function DateBar({ trip, lang, home = false }) {
  const x = TXT[lang] || TXT.fr, today = toYMD(new Date());
  const field = (k, label, min) => (
    <label className="min-w-0 block">
      <span className="block text-white/60 text-xs font-body mb-1.5">{label}</span>
      <input type="date" value={trip[k]} min={min} suppressHydrationWarning onChange={(e) => trip.set({ from: trip.from, to: trip.to, [k]: e.target.value })}
        className="block w-full min-w-0 h-12 px-3 rounded-xl bg-white/[0.05] border border-white/[0.12] focus:border-gold-500/60 outline-none text-white text-[16px] font-body" style={{ colorScheme: 'dark', WebkitAppearance: 'none' }} />
    </label>
  );
  return (
    <section aria-label={x.h} className={`rounded-2xl border border-gold-500/25 bg-gradient-to-br from-gold-500/[0.08] to-transparent p-4 md:p-6 md:flex md:items-end md:gap-6 ${home ? '' : 'mb-6'}`}>
      <div className="md:flex-1 mb-4 md:mb-0">
        <h2 className="font-display text-xl md:text-2xl font-bold text-white">{x.h}</h2>
        <p className="text-white/65 text-sm font-body mt-1 leading-relaxed" aria-live="polite">{trip.length > 0 ? x.on(daysTxt(trip.length, lang)) : x.s}</p>
      </div>
      <div className="grid grid-cols-2 gap-3 md:w-[340px]">{field('from', x.from, today)}{field('to', x.to, trip.from ? next(trip.from) : today)}</div>
      {home ? (
        <Link prefetch={false} href="/cars#voitures" onClick={() => trackEvent('date_search', { days: trip.length })} className="btn-gold mt-3 md:mt-0 w-full md:w-auto h-12 px-6 text-sm justify-center whitespace-nowrap">{trip.length > 0 ? x.go : x.all}<ArrowRight size={15} /></Link>
      ) : trip.from && (
        <button type="button" onClick={() => trip.set({ from: '', to: '' })} className="mt-3 md:mt-0 h-11 md:h-12 inline-flex items-center gap-1.5 text-white/60 hover:text-white text-sm font-body whitespace-nowrap"><X size={14} />{x.clear}</button>
      )}
    </section>
  );
}
