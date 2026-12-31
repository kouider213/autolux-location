// Lien « simulation partagée » : donne l'aperçu WhatsApp (photo de la voiture, dates), puis ouvre la réservation déjà remplie (lib/shareSim.js).
import Head from 'next/head';
import { useEffect } from 'react';
import { useRouter } from 'next/router';
import { Loader2 } from 'lucide-react';
import { supabase } from '../../lib/db';
import { PUBLIC_CAR } from '../../lib/publicCar';
import { getRules } from '../../lib/rules';
import { daysTxt, visibleCars } from '../../lib/agencies';
import { niceDate, rentalDays } from '../../lib/date';
import { carShare } from '../../lib/ogPages';
import { readSim, simQuery } from '../../lib/shareSim';

const TXT = {
  fr: { open: 'Ouvrir la réservation', desc: 'Une réservation préparée pour vous. Changez les dates, ajoutez vos options, puis envoyez votre demande.', title: 'Réservation à compléter' },
  en: { open: 'Open the booking', desc: 'A booking prepared for you. Change the dates, add your options, then send your request.', title: 'Booking to complete' },
  es: { open: 'Abrir la reserva', desc: 'Una reserva preparada para usted. Cambie las fechas, añada sus opciones y envíe su solicitud.', title: 'Reserva por completar' },
  ar: { open: 'فتح الحجز', desc: 'حجز مُحضَّر لكم. غيّروا التواريخ، أضيفوا خياراتكم، ثم أرسلوا طلبكم.', title: 'حجز للإكمال' },
};

export default function SharedSim({ to, title, desc, open, image }) {
  const router = useRouter();
  useEffect(() => { router.replace(to); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <>
      <Head>
        <title>{`${title} — Fik Conciergerie`}</title>
        <meta name="robots" content="noindex" key="robots" />
        <meta property="og:title" key="og-title" content={title} />
        <meta property="og:description" key="og-desc" content={desc} />
        {image && <meta property="og:image" key="og-image" content={image} />}
        {image && <meta name="twitter:image" key="tw-image" content={image} />}
      </Head>
      <main className="min-h-screen bg-[#0e0e0e] flex flex-col items-center justify-center gap-5 px-6 text-center">
        <Loader2 size={26} className="animate-spin text-gold-400" />
        <a href={to} className="text-gold-400 text-sm underline underline-offset-4">{open}</a>
      </main>
    </>
  );
}

export async function getServerSideProps({ params, query }) {
  const lang = TXT[query.lang] ? query.lang : 'fr', x = TXT[lang], sim = readSim({ ...query, car: params.id });
  if (!sim.carId) return { redirect: { destination: '/reservation', permanent: false } };
  let car = null;
  try {
    const { data } = await supabase.from('cars').select(PUBLIC_CAR).eq('id', sim.carId).eq('available', true).maybeSingle();
    car = data ? visibleCars([data], await getRules())[0] || null : null;
  } catch { /* la réservation s'ouvre quand même */ }
  const dates = sim.startDate ? `${niceDate(sim.startDate, lang, 'short')} → ${niceDate(sim.endDate, lang, 'short')} (${daysTxt(rentalDays(sim.startDate, sim.endDate), lang)})` : '';
  const q = new URLSearchParams(simQuery(sim, lang));
  if (!sim.startDate) { q.delete('from'); q.delete('to'); }
  return { props: { to: `/reservation?car=${sim.carId}&partage=1&${q}`, title: [car?.name || x.title, dates].filter(Boolean).join(' · '), desc: x.desc, open: x.open, image: car ? carShare(car, car.image_url) : null } };
}
