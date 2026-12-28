// « Vos dates » (28/12/2026) : accueil et page Location. Le client donne ses dates une fois, chaque voiture affiche le total de SON séjour.
// Mêmes dates gardées que la fiche voiture (useTrip) et même calcul que la réservation. On n'écrit jamais « disponible ».
import Link from 'next/link';
import { ArrowRight, X } from 'lucide-react';
import { RangeFields } from './DateFields';
import { daysTxt } from '../lib/agencies';
import { trackEvent } from '../lib/tracker';

const TXT = {
  fr: { h: 'Quand venez-vous à Oran ?', s: 'Mettez vos dates : chaque voiture affiche le prix total de votre séjour.', from: 'Départ', to: 'Retour', go: 'Voir les prix', all: 'Voir les voitures', on: (d) => `Prix totaux pour ${d}, hors options. On vérifie et on vous confirme sur WhatsApp.`, clear: 'Effacer les dates' },
  en: { h: 'When are you coming to Oran?', s: 'Enter your dates and every car shows the total price of your stay.', from: 'Pick-up', to: 'Return', go: 'See prices', all: 'See the cars', on: (d) => `Total prices for ${d}, options not included. We check and confirm on WhatsApp.`, clear: 'Clear dates' },
  es: { h: '¿Cuándo viene a Orán?', s: 'Indique sus fechas y cada coche muestra el precio total de su estancia.', from: 'Recogida', to: 'Devolución', go: 'Ver precios', all: 'Ver los coches', on: (d) => `Precios totales para ${d}, opciones no incluidas. Lo comprobamos y le confirmamos por WhatsApp.`, clear: 'Borrar fechas' },
  ar: { h: 'متى تأتون إلى وهران؟', s: 'أدخلوا تواريخكم وستعرض كل سيارة السعر الإجمالي لإقامتكم.', from: 'الانطلاق', to: 'العودة', go: 'عرض الأسعار', all: 'عرض السيارات', on: (d) => `السعر الإجمالي لمدة ${d}، دون الخيارات. نتحقق ونؤكد لكم عبر واتساب.`, clear: 'مسح التواريخ' },
};

export default function DateBar({ trip, lang, home = false }) {
  const x = TXT[lang] || TXT.fr;
  return (
    <section aria-label={x.h} className={`rounded-2xl border border-gold-500/25 bg-gradient-to-br from-gold-500/[0.08] to-transparent p-4 md:p-6 lg:flex lg:items-start lg:gap-6 ${home ? '' : 'mb-6'}`}>
      <div className="lg:flex-1 mb-4 lg:mb-0">
        <h2 className="font-display text-xl md:text-2xl font-bold text-white">{x.h}</h2>
        <p className="text-white/65 text-sm font-body mt-1 leading-relaxed" aria-live="polite">{trip.length > 0 ? x.on(daysTxt(trip.length, lang)) : x.s}</p>
      </div>
      <RangeFields className="lg:w-[360px]" from={trip.from} to={trip.to} onChange={trip.set} lang={lang} labels={[x.from, x.to]} />
      {home ? (
        <Link prefetch={false} href="/cars#voitures" onClick={() => trackEvent('date_search', { days: trip.length })} className="btn-gold mt-3 lg:mt-0 w-full lg:w-auto h-12 lg:h-[62px] px-6 text-sm justify-center whitespace-nowrap">{trip.length > 0 ? x.go : x.all}<ArrowRight size={15} /></Link>
      ) : trip.from && (
        <button type="button" onClick={() => trip.set({ from: '', to: '' })} className="mt-3 lg:mt-0 h-11 lg:h-[62px] inline-flex items-center gap-1.5 text-white/60 hover:text-white text-sm font-body whitespace-nowrap"><X size={14} />{x.clear}</button>
      )}
    </section>
  );
}
