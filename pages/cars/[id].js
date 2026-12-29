import AltPrice from '../../components/AltPrice';
import TripPrice, { useTrip } from '../../components/TripPrice';
import { carShare } from '../../lib/ogPages';
import { es } from '../../lib/es';
import { PUBLIC_CAR } from '../../lib/publicCar';
import Head from 'next/head';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import Equipment from '../../components/Equipment';
import { supabase } from '../../lib/db';
import { Car, Fuel, Users, Settings, ArrowLeft, CalendarCheck, MessageCircle, Wind, Star, CheckCircle, Gauge } from 'lucide-react';
import Navbar from '../../components/Navbar';
import Footer from '../../components/Footer';
import Lightbox from '../../components/Lightbox';
import ShareButtons from '../../components/ShareButtons';
import FavButton from '../../components/FavButton';
import { hasGearbox, isCar, isWater } from '../../lib/vehicleKinds';
import { condFor, getRules, minAgeFor, passportFor } from '../../lib/rules';
import { trackPageView } from '../../lib/tracker';
import { addSeen } from '../../lib/compare';
import { useLang, localizeValue } from '../../lib/i18n';
import { useTranslated } from '../../lib/autoTranslate';
import { useSettings, waNumber } from '../../lib/settings';
import { carHref, carIdFromParam } from '../../lib/carUrl';
import { thumb } from '../../lib/img';
import { niceDate } from '../../lib/date';
import { ORAN, cityHref, cityIdOf, daysTxt, visibleCars } from '../../lib/agencies';

export default function CarDetail({ car: served, photos: initialPhotos, others = [] }) {
  // 28/12 : la fiche est gardée près du visiteur quelques minutes → prix, état et description relus à l'ouverture (jamais un ancien prix)
  const [fresh, setFresh] = useState(null), car = fresh && served && fresh.id === served.id ? { ...served, ...fresh } : served;
  const { t, lang, rules, agency, P } = useLang();
  const descTr = useTranslated(car?.description || '');
  const settings = useSettings();
  const WHATSAPP = waNumber(settings);
  const availMode = settings.availability_mode !== false; // ON par défaut (safe)
  const [photos, setPhotos]       = useState(initialPhotos || []);
  const [activePhoto, setActive]  = useState(0);
  const [lb, setLb] = useState(false);

  useEffect(() => {
    if (car?.id) { trackPageView(`/cars/${car.id}`, car.id); addSeen(car.id); }
    // Fetch extra photos client-side
    if (car?.id) {
      const client = supabase;
      client.from('cars').select(PUBLIC_CAR).eq('id', car.id).maybeSingle().then(({ data }) => { if (data) setFresh(data); }, () => {});
      client.from('car_photos').select('url, position').eq('car_id', car.id).order('position')
        .then(({ data }) => { if (data?.length) setPhotos(data.map(p => p.url)); });
    }
  }, [car?.id]);

  const minDays = car && rules ? condFor(rules, car.id).min_days || 1 : 1, trip = useTrip(minDays, car?.id);

  if (!car) {
    return (
      <>
        <div className="grain min-h-screen bg-[#0e0e0e]">
          <Navbar />
          <div className="flex items-center justify-center min-h-screen">
            <div className="text-center">
              <Car size={48} className="text-white/10 mx-auto mb-4" />
              <p className="text-white/50 text-lg mb-2">{t("d.notfound")}</p>
              <Link href="/cars" className="text-gold-500 hover:text-gold-400 text-sm transition-colors">← {t("d.back_cars")}</Link>
            </div>
          </div>
        </div>
      </>
    );
  }

  const priceDay = car.resale_price ? Number(car.resale_price).toLocaleString('fr-FR') + ' ' + (car.currency === 'EUR' ? '€' : 'DA') : '';
  const whatsappMsg = encodeURIComponent(
    lang === 'ar'
      ? `مرحباً Fik Conciergerie،\n\nأنا مهتم بكراء السيارة:\n*${car.name}* - ${priceDay ? priceDay + '/يوم' : 'السعر عند الطلب'}\n\nيرجى تأكيد التوفّر لي.`
      : lang === 'en'
      ? `Hello Fik Conciergerie,\n\nI'm interested in renting this vehicle:\n*${car.name}* - ${priceDay ? priceDay + '/day' : 'Price on request'}\n\nPlease confirm availability.`
      : es(lang, `Bonjour Fik Conciergerie,\n\nJe suis intéressé(e) par la location du véhicule :\n*${car.name}* - ${priceDay ? priceDay + '/jour' : 'Prix sur demande'}\n\nMerci de me confirmer les disponibilités.`)
  );
  // Dates choisies sur la fiche → déjà écrites dans le message du client
  const tripLine = trip.query && car.resale_price ? `${niceDate(trip.from, lang)} → ${niceDate(trip.to, lang)}\n${daysTxt(trip.days, lang)} : ${(car.resale_price * trip.days).toLocaleString('fr-FR')} ${car.currency === 'EUR' ? '€' : 'DA'}` : '';
  const whatsappUrl = `https://wa.me/${WHATSAPP}?text=${tripLine ? encodeURIComponent(decodeURIComponent(whatsappMsg).replace(/\n\*[^\n]+/, (m) => `${m}\n${tripLine}`)) : whatsappMsg}`;

  // Ville avec un nombre de km par jour (page AGENCES) : P() remplace « illimité » par la vraie limite
  const kmFr = 'Kilométrage illimité';
  const km = P(kmFr) !== kmFr ? P({ en: 'Unlimited mileage', ar: 'كيلومتراج غير محدود' }[lang] || es(lang, kmFr)) : { en: 'Unlimited', ar: 'غير محدود', es: 'Ilimitado' }[lang] || 'Illimité';

  // 29/12 : un jet-ski n'a ni boîte, ni clim, ni kilométrage ; un buggy n'a pas de clim → rien d'inventé sur la fiche
  const auto = isCar(car);
  const specs = [
    { icon: Fuel,     label: t('d.fuel'),         value: localizeValue(car.fuel || (auto ? 'Essence' : ''), lang) },
    { icon: Settings, label: t('d.transmission'), value: auto || hasGearbox(car) ? localizeValue(car.transmission || 'Manuelle', lang) : '' },
    { icon: Users,    label: t('d.seats'),        value: car.seats || auto ? `${car.seats || 5} ${t('b.places')}` : '' },
    { icon: Wind,     label: t('d.clim'),         value: !auto ? '' : car.clim ? t('common.all') : t('d.included') },
    { icon: Car,      label: t('d.category'),     value: localizeValue(car.category, lang) },
    { icon: Gauge,    label: { en: 'Mileage', ar: 'الكيلومتراج' }[lang] || es(lang, 'Kilométrage'), value: isWater(car) ? '' : km },
  ].filter(s => s.value);

  const perks = [t('d.perk1'), t('d.perk2'), t('d.perk3'), t('d.perk4')];

  return (
    <>
      <Head>
        {/* 13/11 : titre en UN seul texte (avant « {car.name} — … » = 2 morceaux → React ne rendait AUCUN titre) + mots que les gens tapent */}
        <title>{lang === 'ar' ? `كراء ${car.name} ${P('في وهران')}${car.resale_price ? ` — ${Number(car.resale_price).toLocaleString('fr-FR')} ${car.currency === 'EUR' ? '€' : 'DA'}/يوم` : ''} | Fik` : lang === 'en' ? `Rent a ${car.name} ${P('in Oran')}${car.resale_price ? ` — ${Number(car.resale_price).toLocaleString('fr-FR')} ${car.currency === 'EUR' ? '€' : 'DA'}/day` : ''} | Fik` : lang === 'es' ? `Alquiler ${car.name}${car.resale_price ? ` — ${Number(car.resale_price).toLocaleString('fr-FR')} ${car.currency === 'EUR' ? '€' : 'DA'}/día` : ''} | Fik` : `Location ${car.name} ${P('à Oran')}${car.resale_price ? ` — ${Number(car.resale_price).toLocaleString('fr-FR')} ${car.currency === 'EUR' ? '€' : 'DA'}/jour` : ''}${P(', sans caution')} | Fik`}</title>
        {/* 01/12 : description Google trop courte (~50 car.) → prix, caractéristiques, aéroport, sans caution (~150 car.) */}
        <meta name="description" content={`Louez le ${car.name} ${P('à Oran')} ${car.resale_price ? 'dès ' + Number(car.resale_price).toLocaleString('fr-FR') + ' ' + (car.currency === 'EUR' ? '€' : 'DA') + '/jour' : '(prix sur demande)'}${P(', sans caution')}. ${auto ? `${car.seats || 5} places, ${String(car.fuel || 'essence').toLowerCase()}, boîte ${String(car.transmission || 'manuelle').toLowerCase()}. Remise ${P("à l'aéroport d'Oran")}` : `${[localizeValue(car.category, 'fr'), car.seats && `${car.seats} places`].filter(Boolean).join(', ')}. Confirmation sur WhatsApp`}, réservation en ligne.`} />
        <meta property="og:image" key="og-image" content={carShare(car, car.image_url)} />
        <meta name="twitter:image" key="tw-image" content={carShare(car, car.image_url)} />
        <meta property="og:title" key="og-title" content={`${car.name} — ${P('Location à Oran')}`} />
        <meta property="og:description" key="og-desc" content={`${car.resale_price ? Number(car.resale_price).toLocaleString('fr-FR') + ' ' + (car.currency === 'EUR' ? '€' : 'DA') + '/jour' : 'Prix sur demande'} · ${P('Sans caution')} · Fik Conciergerie`} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'Product',
          name: car.name,
          description: `Location ${car.name} ${P('à Oran')}${car.category ? ` (${car.category})` : ''}. ${P(isWater(car) ? 'Sans caution.' : 'Sans caution, kilométrage illimité.')}`,
          ...((photos && photos[0]) || car.image_url ? { image: (photos && photos[0]) || car.image_url } : {}),
          category: auto ? 'Location de voiture' : `Location ${String(car.category).toLowerCase()}`,
          brand: { '@type': 'Brand', name: 'Fik Conciergerie' },
          ...(car.resale_price ? { offers: {
            '@type': 'Offer',
            price: Number(car.resale_price),
            priceCurrency: car.currency === 'EUR' ? 'EUR' : 'DZD',
            availability: car.available === false ? 'https://schema.org/OutOfStock' : 'https://schema.org/InStock',
            url: `https://fikconciergerie.com${carHref(car)}`,
            description: 'Prix par jour',
          } } : {}),
        }) }} />
      </Head>

      <div className="grain min-h-screen bg-[#0e0e0e]">
        <Navbar />

        {/* Back + Page header */}
        <div className="pt-24 pb-0 px-5 max-w-6xl mx-auto">
          <Link href="/cars" className="inline-flex items-center gap-2 text-white/40 hover:text-white transition-colors text-sm font-body mb-6 group">
            <ArrowLeft size={15} className="group-hover:-translate-x-1 transition-transform" />
            {t("d.back_cars")}
          </Link>
        </div>

        {/* Sticky CTA mobile — fixe en bas sur mobile uniquement */}
        {car.available !== false && (
          <div className="fixed bottom-0 left-0 right-0 z-40 md:hidden bg-[#0a0a0a]/95 backdrop-blur-xl border-t border-white/[0.08] px-5 py-4 flex items-center justify-between gap-4">
            <style>{'@media(max-width:767px){.fab-wa{display:none}}'}</style>
            <div>
              <p className="text-white/40 text-xs font-body">{trip.query ? daysTxt(trip.days, lang) : t("b.from")}</p>
              <p className="font-body font-bold tracking-tight text-gold-400 text-xl leading-none tabular-nums">
                {(Number(car.resale_price) * (trip.query ? trip.days : 1)).toLocaleString('fr-FR')} {car.currency === 'EUR' ? '€' : 'DA'}{!trip.query && <span className="text-sm font-body text-white/25 ms-1">{t('d.perday')}</span>}
              </p>
              <AltPrice id={car.id} amount={Number(car.resale_price) * (trip.query ? trip.days : 1)} currency={car.currency} className="block text-white/65 text-xs mt-1" />
            </div>
            <div className="flex gap-2 flex-1 justify-end">
              <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp"
                className="w-11 h-11 flex items-center justify-center rounded-xl border border-white/[0.1] bg-white/[0.05] hover:bg-white/10 text-white/50 hover:text-white transition-all flex-shrink-0">
                <MessageCircle size={18} />
              </a>
              <Link href={`/reservation?car=${car.id}${trip.query}`}
                className="btn-gold py-3 px-5 text-sm flex-1 justify-center max-w-[200px]">
                <CalendarCheck size={15} />{availMode ? t('b.check') : t("common.book")}
              </Link>
            </div>
          </div>
        )}

        {/* Main content */}
        <div className="px-5 pb-36 md:pb-24 max-w-6xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-[1.25fr_1fr] gap-6 md:gap-8 lg:gap-12 items-start">

            {/* Left — image gallery */}
            <div className="space-y-3">
              {/* Main photo */}
              {(() => {
                const allPhotos = photos.length > 0 ? photos : (car.image_url ? [car.image_url] : []);
                const src = allPhotos[activePhoto] || null;
                return (
                  <>
                    <div className="relative rounded-3xl overflow-hidden bg-[#141414] gold-frame p-px aspect-[4/3] md:aspect-[16/10] lg:aspect-[4/3]">
                      {src ? (
                        /\.(mp4|webm|mov|m4v)(\?|$)/i.test(src)
                          ? <video src={src} controls playsInline className="w-full h-full object-cover object-center bg-black" />
                          : <img src={thumb(src, 1200)} alt={car.name} onClick={() => setLb(true)} className="w-full h-full object-cover object-center cursor-zoom-in" loading="eager" />
                      ) : (
                        <div className="w-full h-full flex flex-col items-center justify-center gap-3">
                          <Car size={56} className="text-white/[0.07]" />
                          <span className="text-white/15 text-xs tracking-widest uppercase font-body">{t("d.photo_soon")}</span>
                        </div>
                      )}
                      <span className="absolute top-4 start-4 tag-category capitalize">{localizeValue(car.category, lang)}</span>
                      {!availMode && car.available === false && (
                        <div className="absolute inset-0 bg-[#0e0e0e]/75 backdrop-blur-sm flex items-center justify-center">
                          <span className="text-white/60 text-xs font-medium tracking-widest uppercase border border-white/20 rounded-full px-4 py-2">{t("b.unavailable")}</span>
                        </div>
                      )}
                    </div>
                    {/* Thumbnails */}
                    {allPhotos.length > 1 && (
                      <div className="flex gap-2 overflow-x-auto pb-1">
                        {allPhotos.map((s, i) => (
                          <button key={i} onClick={() => setActive(i)}
                            className={`relative flex-shrink-0 w-20 h-14 md:w-24 md:h-16 rounded-xl overflow-hidden border-2 transition-all ${i === activePhoto ? 'border-gold-500' : 'border-white/[0.06] opacity-60 hover:opacity-100'}`}>
                            {/\.(mp4|webm|mov|m4v)(\?|$)/i.test(s)
                              ? <><video src={s} muted className="w-full h-full object-cover" /><span className="absolute inset-0 flex items-center justify-center text-white text-lg">▶</span></>
                              : <img src={thumb(s, 200)} alt={`${car.name} ${i+1}`} className="w-full h-full object-cover" />}
                          </button>
                        ))}
                      </div>
                    )}
                    {lb && <Lightbox photos={allPhotos} startIndex={activePhoto} onClose={() => setLb(false)} />}
                  </>
                );
              })()}

              {/* Perks */}
              <div className="grid grid-cols-2 gap-2">
                {perks.map((p, i) => (
                  <div key={i} className="flex items-center gap-2.5 glass rounded-xl px-4 py-3">
                    <CheckCircle size={14} className="text-gold-500 flex-shrink-0" />
                    <span className="text-white/55 text-xs font-body">{p}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Right — details */}
            <div className="flex flex-col gap-6 lg:sticky lg:top-28 lg:gold-frame lg:rounded-3xl lg:p-8">

              {/* Name + price */}
              <div>
                <p className="text-white/30 text-xs tracking-widest uppercase font-body mb-2">{localizeValue(car.category, lang)}</p>
                <h1 className="font-body text-4xl md:text-5xl font-semibold tracking-tight text-white mb-3 leading-tight">
                  {car.name}
                </h1>
                <div className="mb-4 flex flex-wrap items-center gap-2"><FavButton id={car.id} type="car" /><ShareButtons title={car.name} /></div>
                <div className="flex items-baseline gap-2">
                  {car.resale_price ? (
                    <>
                      <span className="font-display font-black text-gold-gradient leading-none"
                        style={{ fontSize: 'clamp(36px, 4vw, 52px)' }}>
                        {Number(car.resale_price).toLocaleString('fr-FR')} {car.currency === 'EUR' ? '€' : 'DA'}
                      </span>
                      <span className="text-white/30 text-base font-body">{t('d.perday')}</span>
                    </>
                  ) : (
                    <span className="font-display font-black text-gold-gradient text-3xl">{t('d.on_demand')}</span>
                  )}
                </div>
                <AltPrice id={car.id} amount={car.resale_price} currency={car.currency} className="block text-white/70 text-lg mt-2" suffix={t('d.perday')} />
              </div>

              {Number(car.resale_price) > 0 && (availMode || car.available !== false) && <TripPrice trip={trip} minDays={minDays} price={Number(car.resale_price)} cur={car.currency === 'EUR' ? '€' : 'DA'} id={car.id} currency={car.currency} lang={lang} />}

              {/* Specs grid */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3 gap-3">
                {specs.map(({ icon: Icon, label, value }) => (
                  <div key={label} className="bg-white/[0.03] border border-white/[0.07] hover:border-gold-500/30 transition-colors rounded-2xl p-4">
                    <span className="w-8 h-8 rounded-lg bg-gold-500/10 border border-gold-500/25 flex items-center justify-center mb-3"><Icon size={15} className="text-gold-400" /></span>
                    <p className="text-white/30 text-xs font-body mb-0.5">{label}</p>
                    <p className="text-white font-semibold text-sm capitalize font-body">{value}</p>
                  </div>
                ))}
              </div>

              {/* Description */}
              {car.description && (
                <div className="bg-[#141414] border border-white/[0.06] rounded-xl p-5">
                  <h2 className="text-gold-500 font-semibold text-sm mb-3 font-body tracking-wide uppercase">{t("d.about")}</h2>
                  <p className="text-white/65 leading-relaxed text-sm font-body whitespace-pre-line">{P(descTr || car.description).trim()}</p>
                </div>
              )}

              <Equipment id={car.id} lang={lang} />

              {/* Rating if any */}
              {car.rating && (
                <div className="flex items-center gap-2">
                  {Array.from({length:5}).map((_,i)=>(
                    <Star key={i} size={14} className={i < Math.round(car.rating) ? 'text-gold-500 fill-gold-500' : 'text-white/15'} />
                  ))}
                  <span className="text-white/30 text-sm font-body">{car.rating}/5</span>
                </div>
              )}

              {/* CTAs */}
              <div className="flex flex-col sm:flex-row gap-3 mt-auto pt-2">
                {availMode ? (
                  <Link
                    href={`/reservation?car=${car.id}${trip.query}`}
                    className="btn-gold flex-1 py-4 text-base justify-center">
                    <CalendarCheck size={18} />{t('b.check')}
                  </Link>
                ) : car.available !== false ? (
                  <Link
                    href={`/reservation?car=${car.id}${trip.query}`}
                    className="btn-gold flex-1 py-4 text-base justify-center">
                    <CalendarCheck size={18} />{t("d.book_this")}
                  </Link>
                ) : (
                  <button disabled className="flex-1 py-4 text-base bg-white/[0.04] text-white/30 rounded-xl cursor-not-allowed font-semibold">
                    {t("b.unavailable")}
                  </button>
                )}
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-outline flex-1 sm:flex-none py-4 px-6 justify-center gap-2 text-base">
                  <MessageCircle size={17} />{t("common.whatsapp")}
                </a>
              </div>

              <p className="text-white/55 text-sm font-body text-center mb-2">{lang === 'ar'
                ? `السائق: ${minAgeFor(rules, car.id)} سنة على الأقل · ${passportFor(rules, car.id) ? 'يُحفظ الجواز خلال الكراء' : 'يُرجع الجواز بعد التحقق'}`
                : lang === 'en' ? `Driver aged ${minAgeFor(rules, car.id)} or over · passport ${passportFor(rules, car.id) ? 'kept during the rental' : 'checked and returned'}`
                : es(lang, `Conducteur : ${minAgeFor(rules, car.id)} ans minimum · passeport ${passportFor(rules, car.id) ? 'conservé pendant la location' : 'vérifié puis rendu'}`)}</p>
              <p className="text-white/20 text-xs font-body text-center">
                {t("d.perks_note")}
              </p>
              {auto && <p className="text-xs font-body text-center">
                <Link href={agency ? cityHref(agency) : '/location-voiture-aeroport-oran'} className="text-gold-400/80 hover:text-gold-300 underline underline-offset-2">
                  {P(lang === 'ar' ? 'التسليم في مطار وهران ممكن' : lang === 'en' ? 'Delivery at Oran airport available' : es(lang, `Livraison possible à l'aéroport d'Oran`))}
                </Link>
              </p>}
            </div>
          </div>

          {/* Autres voitures : la page ne s'arrête plus sur une seule voiture */}
          {others.length > 0 && (
            <section className="mt-16 md:mt-24">
              <div className="flex items-end justify-between gap-4 mb-6">
                <h2 className="font-display font-black text-white text-2xl md:text-3xl">{{ en: 'You may also like', ar: 'سيارات أخرى قد تعجبك', es: 'También te puede gustar' }[lang] || 'À voir aussi'}</h2>
                <Link href="/cars" className="text-gold-400 hover:text-gold-300 text-sm font-semibold whitespace-nowrap">{t('d.all_cars')}</Link>
              </div>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-5">
                {others.map((c) => (
                  <Link key={c.id} href={carHref(c)} className="group rounded-2xl overflow-hidden border border-white/[0.07] bg-[#131313] hover:border-gold-500/40 transition-colors">
                    <div className="aspect-[4/3] overflow-hidden bg-[#111]">
                      <img src={thumb(c.image_url, 500)} alt={c.name} loading="lazy" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" />
                    </div>
                    <div className="p-3.5 md:p-4">
                      <h3 className="font-body text-white font-semibold text-sm md:text-base leading-tight line-clamp-1">{c.name}</h3>
                      <p className="text-white/50 text-xs mt-1 line-clamp-1">{[(c.seats || isCar(c)) && `${c.seats || 5} ${t('b.places').toLowerCase()}`, localizeValue(c.fuel, lang)?.toLowerCase()].filter(Boolean).join(' · ')}</p>
                      <p className="mt-2 text-gold-400 font-bold tabular-nums">{Number(c.resale_price).toLocaleString('fr-FR')} {c.currency === 'EUR' ? '€' : 'DA'}<span className="text-white/45 font-normal text-xs ms-1">{t('d.perday')}</span></p>
                      <AltPrice id={c.id} amount={c.resale_price} currency={c.currency} className="block text-white/60 text-xs mt-1" />
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>
      <Footer />
    </>
  );
}

export async function getServerSideProps({ params, resolvedUrl, res }) {
  try {
    const supabaseClient = supabase;
    const rules = await getRules(supabaseClient);
    const { data: found, error } = await supabaseClient.from('cars').select(PUBLIC_CAR).eq('id', carIdFromParam(params.id)).single();
    const car = found ? visibleCars([found], rules)[0] : null;   // voiture d'une ville pas encore ouverte = introuvable
    if (!car) res.statusCode = !error || ['PGRST116', '22P02'].includes(error.code) ? 404 : 503;   // introuvable ≠ base en panne
    // Ancienne adresse /cars/<id> (ou nom changé) → adresse lisible, en gardant ?lang= etc.
    const want = car ? carHref(car) : null;
    if (want && `/cars/${params.id}` !== want) {
      const qs = (resolvedUrl || '').split('?')[1];
      return { redirect: { destination: qs ? `${want}?${qs}` : want, permanent: true } };
    }
    const city = car ? cityIdOf(rules, car.id) : ORAN;
    // 4 voitures proches (même ville, même genre d'abord, puis prix voisin) ; une panne ici n'empêche jamais la fiche
    let others = [];
    if (car) try {
      const { data } = await supabaseClient.from('cars').select(PUBLIC_CAR).eq('available', true).neq('id', car.id);
      const gap = (c) => (c.category === car.category ? 0 : 1000) + Math.abs((Number(c.resale_price) || 0) - (Number(car.resale_price) || 0));
      others = visibleCars(data || [], rules).filter((c) => c.image_url && Number(c.resale_price) > 0 && c.currency === car.currency && cityIdOf(rules, c.id) === city)
        .sort((a, b) => gap(a) - gap(b)).slice(0, 4).map(({ id, name, image_url, seats, fuel, resale_price, currency, category }) => ({ id, name, image_url, seats, fuel, resale_price, currency, category }));
    } catch {}
    if (car) res.setHeader('Cache-Control', 'public, s-maxage=60, stale-while-revalidate=300');   // 27/12 : fiche gardée 1 min près du visiteur, ouverture bien plus rapide
    return { props: { car: car || null, others, rules, ...(city !== ORAN ? { agencyId: city } : {}) } };
  } catch {
    res.statusCode = 503;
    return { props: { car: null } };
  }
}
