import AltPrice from '../components/AltPrice';
import { es } from '../lib/es';
import Head from 'next/head';
import Link from 'next/link';
import { useState, useEffect } from 'react';
import { Car, Fuel, MapPin, Users, Search, ArrowRight, ArrowLeftRight, X, Heart } from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import { supabase } from '../lib/db';
import { PUBLIC_CAR } from '../lib/publicCar';
import { useLang, localizeValue, plural } from '../lib/i18n';
import { useSettings, waNumber } from '../lib/settings';
import { useFavorites } from '../lib/favorites';
import { useCompare, useSeen } from '../lib/compare';
import { carHref } from '../lib/carUrl';
import { thumb } from '../lib/img';
import { condFor, getRules, ruleText } from '../lib/rules';
import { agencyFor, citiesOf, cityIdOf, cityName, daysTxt, placeText, visibleCars } from '../lib/agencies';
import { T } from '../lib/autoTranslate';
import { typeHref, typeLabel, typesFor } from '../lib/carTypes';
import CityChips from '../components/CityChips';
import DateBar from '../components/DateBar';
import { useTrip } from '../components/TripPrice';
import CarFinder from '../components/CarFinder';
import { categoriesOf, hasGearbox, isCar, sameCategory } from '../lib/vehicleKinds';


export default function CarsPage({ cars: initialCars }) {
  const { t, lang, rules, P } = useLang();
  const settings = useSettings();
  const WHATSAPP = waNumber(settings);
  const { isFav, toggle } = useFavorites();
  const cmp = useCompare(), seen = useSeen();
  const [sort, setSort] = useState('');
  const L = (fr, a, e) => (lang === 'ar' ? a : lang === 'en' ? e : es(lang, fr));
  const availMode = settings.availability_mode !== false; // ON par défaut (safe)
  const [filter, setFilter]     = useState('Tous');
  const [search, setSearch]     = useState('');
  const [rawCars, setCars]      = useState(initialCars || []);
  // 19/12 : plusieurs villes → on choisit sa ville d'abord (adresse ?ville=barcelone)
  const cities = citiesOf(rules), [city, setCity] = useState('');
  useEffect(() => { try { setCity(new URLSearchParams(window.location.search).get('ville') || ''); } catch {} }, []);
  const shownCars = visibleCars(rawCars, rules).filter(c => c.available !== false), cityOk = cities.some(c => c.id === city) ? city : '';
  const cars = cityOk ? shownCars.filter(c => cityIdOf(rules, c.id) === cityOk) : shownCars;
  const [bookedCarIds, setBookedCarIds] = useState({});

  // Refresh client-side des véhicules (sinon ISR revalidate:30 fige la liste :
  // un toggle dispo/indispo dans l'app n'apparaît pas tout de suite). Même
  // pattern que la home. Garde le SSR/ISR pour le SEO + 1er rendu.
  useEffect(() => {
    if (!supabase) return;
    supabase.from('cars').select(PUBLIC_CAR).order('resale_price').then(({ data }) => {
      if (data) setCars(data);
    });
  }, []);

  useEffect(() => {
    fetch('/api/busy').then(r => (r.ok ? r.json() : {})).then(setBookedCarIds).catch(() => {});
  }, []);

  // 28/12 : dates du client → total du séjour sur chaque voiture (null = pas de dates)
  const trip = useTrip(condFor(rules).min_days || 1), [takenIds, setTakenIds] = useState([]);
  useEffect(() => {
    let on = true; setTakenIds([]);
    if (trip.length) fetch(`/api/busy?from=${trip.from}&to=${trip.to}`).then(r => (r.ok ? r.json() : [])).then(l => { if (on) setTakenIds(Array.isArray(l) ? l : []); }).catch(() => {});
    return () => { on = false; };
  }, [trip.length, trip.from, trip.to]);
  const stayOf = (car) => {
    if (!trip.length) return null;
    const min = condFor(rules, car.id).min_days || 1;
    if (trip.length < min) return { note: `${L('Minimum', 'الحد الأدنى', 'Minimum')} ${daysTxt(min, lang)}` };
    if (takenIds.includes(car.id)) return { note: L('Déjà prise à ces dates', 'محجوزة في هذه التواريخ', 'Already booked on these dates') };
    return { days: trip.length, query: `&from=${trip.from}&to=${trip.to}` };
  };

  const filtered = cars.filter(car => {
    const catMatch   = filter === 'Tous' || sameCategory(car.category, filter);
    const nameMatch  = car.name.toLowerCase().includes(search.toLowerCase());
    return catMatch && nameMatch;
  });
  // Prix dans des monnaies différentes (€ / DA) : le tri garde chaque monnaie ensemble
  const byPrice = (a, b) => String(b.currency).localeCompare(String(a.currency)) || (Number(a.resale_price) || 0) - (Number(b.resale_price) || 0);
  if (sort === 'low') filtered.sort(byPrice);
  if (sort === 'high') filtered.sort((a, b) => String(b.currency).localeCompare(String(a.currency)) || (Number(b.resale_price) || 0) - (Number(a.resale_price) || 0));
  if (sort === 'seats') filtered.sort((a, b) => (Number(b.seats) || 0) - (Number(a.seats) || 0) || byPrice(a, b));
  if (takenIds.length) filtered.sort((a, b) => takenIds.includes(a.id) - takenIds.includes(b.id));   // prises à ces dates : à la fin
  const seenCars = seen.map(id => cars.find(c => String(c.id) === id)).filter(Boolean).slice(0, 4);
  const picked = cmp.ids.filter(id => shownCars.some(c => String(c.id) === id));

  const hasFilters = filter !== 'Tous' || search;

  return (
    <>
      <Head>
        <title>{{ en: "Car rental in Oran — all our cars and prices | FK Location", ar: "كراء السيارات في وهران — كل السيارات والأسعار | FK Location", es: "Alquiler de coches en Orán — todos los coches y precios | FK Location" }[lang] || "Location voiture Oran — toutes nos voitures et prix | FK Location"}</title>
        <meta name="description" content={P("Toutes nos voitures à louer à Oran avec le prix par jour : citadines, SUV, 9 places et premium. Sans caution, kilométrage illimité, livraison à l'aéroport.")} />
        <link rel="canonical" href="https://fikconciergerie.com/cars" key="canonical" />
        {/* Liste des voitures lisible par Google et les IA (Aperçu IA, ChatGPT…) — jamais de « disponible » */}
        {(initialCars || []).length > 0 && (
          <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'ItemList',
            name: 'Voitures à louer à Oran — FK Location (Fik Conciergerie)',
            itemListElement: visibleCars(initialCars || [], rules).filter(c => c.available !== false).map((c, i) => ({
              '@type': 'ListItem',
              position: i + 1,
              url: 'https://fikconciergerie.com' + carHref(c),
              name: `${c.name} — ${placeText('location à Oran', agencyFor(rules, c.id))}${c.resale_price ? `, ${Number(c.resale_price)} ${c.currency === 'EUR' ? '€' : 'DA'}/jour` : ''}${ruleText(', sans caution', rules, c.id)}`,
            })),
          }) }} />
        )}
      </Head>

      <div className="grain min-h-screen bg-[#0a0a0a]">
        <Navbar />

        {/* Hero */}
        <div className="relative pt-28 md:pt-36 pb-10 md:pb-16 px-5 overflow-hidden">
          {/* BG layers */}
          <div className="absolute inset-0 bg-gradient-to-b from-[#0f0f0f] via-[#0a0a0a] to-[#0a0a0a]" />
          <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-gold-500/25 to-transparent" />
          <div className="absolute top-20 start-1/4 w-72 h-72 bg-gold-500/[0.05] rounded-full blur-[100px] pointer-events-none" />
          <div className="absolute top-10 end-1/4 w-48 h-48 bg-gold-600/[0.04] rounded-full blur-[80px] pointer-events-none" />

          <div className="relative max-w-7xl mx-auto text-center">
            <div className="inline-flex items-center gap-2 bg-gold-500/10 border border-gold-500/20 text-gold-400 text-xs font-bold uppercase tracking-widest px-4 py-2 rounded-full mb-6">
              <Car size={11} />
              {t('cars.badge')} · {cars.length}
            </div>
            <h1 className="font-display text-[44px] md:text-7xl lg:text-8xl font-bold text-white leading-none mb-6">
              {t('cars.title1')}<br />
              <span className="bg-gradient-to-r from-gold-300 via-gold-400 to-gold-600 bg-clip-text text-transparent italic">{t('cars.title2')}</span>
            </h1>
            <div className="flex flex-wrap justify-center gap-2 mt-2">
              {String(t('cars.tags')).split('·').map(x => x.trim()).filter(Boolean).map(x => (
                <span key={x} className="glass rounded-full px-3.5 py-1.5 text-white/70 text-xs md:text-sm">{x}</span>
              ))}
            </div>
          </div>
        </div>

        <div className="pb-28 px-5">
          <div className="max-w-7xl mx-auto">

            <CityChips cities={cities} value={cityOk} onChange={setCity} lang={lang} all={lang === 'ar' ? 'كل المدن' : lang === 'en' ? 'All cities' : es(lang, 'Toutes les villes')} count={id => (id ? shownCars.filter(c => cityIdOf(rules, c.id) === id) : shownCars).length} className="mb-4 pb-1" />

            <DateBar trip={trip} lang={lang} />

            <CarFinder cars={cars.filter(isCar)} lang={lang} whatsapp={WHATSAPP} />

            {/* Filters */}
            <div id="voitures" className="scroll-mt-20 sticky top-[68px] md:top-[84px] z-30 bg-[#0d0d0d]/85 backdrop-blur-xl border border-white/[0.08] rounded-2xl p-3 md:p-4 mb-6 md:mb-8 shadow-[0_20px_40px_-20px_rgba(0,0,0,0.9)] md:flex md:items-center md:gap-4 space-y-3 md:space-y-0">
              <div className="flex flex-col sm:flex-row gap-3 md:w-72 lg:w-80 md:flex-shrink-0">
                <div className="relative flex-1">
                  <Search size={14} className="absolute start-4 top-1/2 -translate-y-1/2 text-white/25" />
                  <input aria-label={t('cars.search')}
                    type="text"
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                    placeholder={t('cars.search')}
                    className="w-full bg-white/[0.04] border border-white/[0.07] hover:border-white/15 focus:border-gold-500/40 rounded-xl ps-10 pe-4 py-3 text-white text-sm placeholder-white/25 outline-none transition-colors"
                  />
                  {search && (
                    <button onClick={() => setSearch('')} className="absolute end-3 top-1/2 -translate-y-1/2 text-white/30 hover:text-white transition-colors">
                      <X size={13} />
                    </button>
                  )}
                </div>
              </div>

              {/* Mobile : une seule ligne qui défile ; PC : retour à la ligne */}
              <div className="flex gap-2 overflow-x-auto lg:flex-wrap lg:overflow-visible -mx-1 px-1 no-scrollbar">
                {['Tous', ...categoriesOf(cars)].map(cat => (
                  <button key={cat} onClick={() => setFilter(cat)}
                    className={`flex-shrink-0 inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-semibold transition-all duration-200 capitalize ${
                      filter === cat
                        ? 'bg-gold-500 text-noir-950 shadow-[0_4px_14px_rgba(226,182,20,0.35)]'
                        : 'bg-white/[0.04] border border-white/[0.07] text-white/55 hover:text-white hover:border-gold-500/30'
                    }`}>
                    {cat === 'Tous' ? (lang === 'ar' ? 'الكل' : lang === 'en' ? 'All' : es(lang, 'Tous')) : localizeValue(cat, lang)}
                    <span className={`text-[11px] tabular-nums ${filter === cat ? 'text-noir-950/80' : 'text-white/30'}`}>
                      {cat === 'Tous' ? cars.length : cars.filter(c => sameCategory(c.category, cat)).length}
                    </span>
                  </button>
                ))}
                {hasFilters && (
                  <button onClick={() => { setFilter('Tous'); setSearch(''); }}
                    className="px-4 py-2 rounded-xl text-xs font-semibold border border-red-500/20 text-red-400/60 hover:text-red-400 hover:border-red-500/40 transition-all flex items-center gap-1.5">
                    <X size={11} /> {t('b.reset')}
                  </button>
                )}
              </div>
            </div>

            {/* Count */}
            <div className="flex items-center justify-between gap-3 mb-5">
              <p className="text-white/60 text-sm"><span className="text-white font-semibold">{filtered.length}</span> {plural(filtered.length, t('sale.count'))}</p>
              <select aria-label={L('Trier les voitures', 'ترتيب السيارات', 'Sort cars')} value={sort} onChange={e => setSort(e.target.value)}
                className="min-h-[44px] max-w-[62%] bg-[#141414] border border-white/[0.1] rounded-xl px-3 text-white text-base md:text-sm outline-none focus:border-gold-500/50">
                <option value="">{L('Trier', 'ترتيب', 'Sort')}</option>
                <option value="low">{L('Prix : du moins cher', 'السعر: من الأرخص', 'Price: low to high')}</option>
                <option value="high">{L('Prix : du plus cher', 'السعر: من الأغلى', 'Price: high to low')}</option>
                <option value="seats">{L('Le plus de places', 'أكثر مقاعد', 'Most seats')}</option>
              </select>
            </div>

            {/* Grid */}
            {filtered.length === 0 ? (
              <div className="text-center py-28">
                <div className="w-16 h-16 bg-white/[0.03] border border-white/[0.06] rounded-2xl flex items-center justify-center mx-auto mb-5">
                  <Search size={22} className="text-white/15" />
                </div>
                <p className="text-white/35 mb-4">{t('cars.none')}</p>
                <button onClick={() => { setFilter('Tous'); setSearch(''); }}
                  className="text-gold-500 text-sm hover:text-gold-400 transition-colors underline underline-offset-4">
                  {t('b.reset')}
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-5">
                {filtered.map(car => <CarCard key={car.id} car={car} stay={stayOf(car)} city={cities.length > 1 ? cityName(agencyFor(rules, car.id) || cities[0], lang) : ''} bookedUntil={bookedCarIds[car.id] || null} t={t} lang={lang} availMode={availMode} wa={WHATSAPP} isFav={isFav(car.id)} onFav={() => toggle(car.id)} cmp={cmp.has(car.id)} onCmp={() => cmp.toggle(car.id)} cmpLabel={L('Comparer', 'قارن', 'Compare')} />)}
              </div>
            )}

            {/* Déjà regardées : on retrouve sa voiture sans la rechercher */}
            {seenCars.length > 0 && (
              <section className="mt-14">
                <h2 className="font-display text-xl font-bold text-white mb-4">{L('Vous avez regardé', 'شاهدت سابقاً', 'Recently viewed')}</h2>
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                  {seenCars.map(c => (
                    <Link key={c.id} href={carHref(c)} className="flex items-center gap-3 rounded-2xl border border-white/[0.08] bg-[#131313] hover:border-gold-500/40 p-2.5 transition-colors min-w-0">
                      {c.image_url && <img src={thumb(c.image_url, 200)} alt="" loading="lazy" className="w-14 h-14 rounded-xl object-cover flex-shrink-0" />}
                      <span className="min-w-0"><span className="block text-white text-sm font-semibold leading-tight line-clamp-2">{c.name}</span>
                        <span className="block text-gold-400 text-sm font-bold mt-0.5">{Number(c.resale_price).toLocaleString('fr-FR')} {c.currency === 'EUR' ? '€' : 'DA'}</span><AltPrice id={c.id} amount={c.resale_price} currency={c.currency} className="block text-white/60 text-xs mt-0.5" /></span>
                    </Link>
                  ))}
                </div>
              </section>
            )}

            {/* Recherches fréquentes : une page par besoin (7-9 places, SUV, automatique…) */}
            <div className="mt-16 text-center">
              <h2 className="font-display text-xl font-bold text-white mb-5"><T>Vous cherchez un type de voiture ?</T></h2>
              <div className="flex flex-wrap justify-center gap-2.5">
                {typesFor(cars).map((x) => (
                  <Link key={x.slug} href={typeHref(x)} className="text-sm text-white/75 hover:text-gold-400 hover:border-gold-500/40 border border-white/[0.12] rounded-full px-5 py-2.5 transition-colors">{typeLabel(x, lang) || <T>{x.label}</T>}</Link>
                ))}
              </div>
            </div>
          </div>
        </div>
        {picked.length > 0 && (
          <div className="cmp-bar fixed bottom-5 left-4 right-24 md:left-1/2 md:right-auto md:-translate-x-1/2 z-40 flex items-center gap-2 bg-[#161616]/95 backdrop-blur-xl border border-gold-500/40 rounded-2xl p-2 shadow-[0_20px_40px_-10px_rgba(0,0,0,0.9)]">
            <Link href="/comparer" className="btn-gold flex-1 md:flex-none justify-center !px-4 !py-3 !text-sm !rounded-xl whitespace-nowrap"><ArrowLeftRight size={15} />{L('Comparer', 'قارن', 'Compare')} ({picked.length}/3)</Link>
            <button onClick={cmp.clear} aria-label={L('Vider la comparaison', 'إفراغ المقارنة', 'Clear comparison')} className="w-11 h-11 flex-shrink-0 rounded-xl flex items-center justify-center text-white/70 hover:text-white"><X size={16} /></button>
          </div>
        )}
        <Footer />
      </div>
    </>
  );
}

function CarCard({ car, stay, city, bookedUntil, t, lang, availMode, wa, isFav, onFav, cmp, onCmp, cmpLabel }) {
  const isBookedNow = !!bookedUntil;
  const available   = car.available && !isBookedNow;
  // Louée en ce moment ≠ retirée : on peut quand même réserver d'autres dates
  const bookable    = car.available !== false;
  const cur = car.currency === 'EUR' ? '€' : 'DA';

  const status = availMode ? (
    <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-black/70 text-gold-300 border border-gold-500/40 backdrop-blur-md">{t('d.on_demand')}</span>
  ) : available ? (
    <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/25 backdrop-blur-md">● {t('b.available')}</span>
  ) : isBookedNow ? (
    <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-amber-500/15 text-amber-400 border border-amber-500/20 backdrop-blur-md">{t('b.rented')} · {bookedUntil}</span>
  ) : (
    <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-red-500/15 text-red-400 border border-red-500/20 backdrop-blur-md">{t('b.unavailable')}</span>
  );

  const cta = availMode ? (
    <Link prefetch={false} href={`/reservation?car=${car.id}${stay?.query || ''}`}
      className="btn-gold !px-3.5 !py-2.5 !text-xs !rounded-xl whitespace-nowrap">{t('b.check')}</Link>
  ) : (
    <Link prefetch={false} href={bookable ? `/reservation?car=${car.id}${stay?.query || ''}` : '#'}
      className={bookable ? 'btn-gold !px-4 !py-2.5 !text-sm !rounded-xl' : 'px-4 py-2.5 rounded-xl text-sm font-bold bg-white/[0.04] text-white/20 cursor-not-allowed'}>
      {bookable ? t('common.book') : t('cars.indispo')}
    </Link>
  );

  // Total du séjour, ou la raison pour laquelle il n'y en a pas
  const stayLine = stay && car.available !== false && Number(car.resale_price) > 0 && (stay.days ? (
    <div className="stay-line flex items-baseline justify-between gap-2 rounded-xl bg-gold-500/[0.09] border border-gold-500/20 px-3 py-2 font-body">
      <span className="text-white/75 text-sm">{daysTxt(stay.days, lang)}</span>
      <span className="text-end"><span className="text-gold-300 font-bold text-lg tabular-nums">{(Number(car.resale_price) * stay.days).toLocaleString('fr-FR')} {cur}</span>
        <AltPrice id={car.id} amount={Number(car.resale_price) * stay.days} currency={car.currency} className="block text-white/65 text-xs" /></span>
    </div>
  ) : <p className="stay-line text-amber-300/90 text-sm font-body px-1">{stay.note}</p>);

  const specs = (
    <div className="flex items-center gap-1.5 flex-wrap">
      {[...(city ? [[MapPin, city]] : []), [Fuel, localizeValue(car.fuel, lang)], [Users, car.seats && `${car.seats} ${t('b.places')}`], [null, hasGearbox(car) && localizeValue(car.transmission, lang)]]
        .filter(([, v]) => v).map(([Icon, v]) => (
          <span key={v} className="inline-flex items-center gap-1 text-white/55 text-[11px] bg-white/[0.05] border border-white/[0.06] rounded-full px-2 py-0.5 capitalize">
            {Icon && <Icon size={10} className="text-gold-500/70" />}{v}
          </span>
        ))}
    </div>
  );

  const fav = (
    <button
      onClick={(e) => { e.preventDefault(); e.stopPropagation(); onFav && onFav(); }}
      aria-label="Favori"
      className={`absolute z-20 w-9 h-9 rounded-full flex items-center justify-center backdrop-blur-md border transition-all ${
        isFav ? 'bg-red-500/90 border-red-400 text-white' : 'bg-black/50 border-white/15 text-white/80 hover:text-white'
      }`}>
      <Heart size={15} className={isFav ? 'fill-current' : ''} />
    </button>
  );

  return (
    <div className="group relative flex flex-col rounded-2xl sm:rounded-3xl overflow-hidden border border-white/[0.07] bg-gradient-to-b from-[#141414] to-[#0d0d0d] hover:border-gold-500/40 sm:hover:-translate-y-2 hover:shadow-[0_30px_60px_-20px_rgba(0,0,0,0.9),0_0_0_1px_rgba(226,182,20,0.1)] transition-all duration-500">

      {/* Photo entière en haut partout (28/12 : à gauche sur téléphone, la voiture était coupée) */}
      <Link href={carHref(car)} className="relative block flex-shrink-0 overflow-hidden aspect-[16/10] sm:aspect-[4/3]">
        {car.image_url ? (
          <img src={thumb(car.image_url, 700)} alt={car.name}
            className="absolute inset-0 w-full h-full object-cover object-center group-hover:scale-110 transition-transform duration-700"
            loading="lazy" />
        ) : (
          <div className="absolute inset-0 bg-[#111] flex items-center justify-center"><Car size={36} className="text-white/[0.06]" /></div>
        )}
        {!availMode && !available && <div className="absolute inset-0 bg-[#0a0a0a]/60 backdrop-blur-[2px]" />}

        <div className="hidden sm:flex absolute top-3 start-3 end-3 items-start justify-between">
          <span className="tag-category">{localizeValue(car.category, lang)}</span>
          {status}
        </div>
        <div className="hidden sm:block [&>button]:bottom-3 [&>button]:end-3">{fav}</div>
        {car.available !== false && (
          <button onClick={(e) => { e.preventDefault(); e.stopPropagation(); onCmp(); }} aria-pressed={cmp} aria-label={`${cmpLabel} ${car.name}`}
            className={`absolute z-20 bottom-2 start-2 sm:bottom-3 sm:start-3 min-h-[36px] px-3 rounded-full inline-flex items-center gap-1.5 text-xs font-semibold backdrop-blur-md border transition-all ${cmp ? 'bg-gold-500 border-gold-400 text-noir-950' : 'bg-black/65 border-white/20 text-white'}`}>
            <ArrowLeftRight size={12} />{cmpLabel}
          </button>
        )}
      </Link>

      {/* Nom + détails sous la photo — tablette/PC (sur la photo, une voiture claire les cachait) */}
      <div className="hidden sm:block px-4 pt-4 pb-4 flex-1">
        <Link href={carHref(car)}><h2 className="font-body text-white font-semibold text-xl tracking-tight leading-tight mb-2.5">{car.name}</h2></Link>
        {specs}
        {stayLine && <div className="mt-3">{stayLine}</div>}
      </div>

      {/* Infos — sous la photo sur téléphone */}
      <div className="sm:hidden flex-1 min-w-0 p-3.5 flex flex-col">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="text-gold-500/80 text-[11px] font-bold uppercase tracking-wider capitalize">{localizeValue(car.category, lang)}</p>
            <Link href={carHref(car)}><h2 className="font-body text-white font-semibold text-lg tracking-tight leading-tight line-clamp-2">{car.name}</h2></Link>
          </div>
          <div className="relative w-9 h-9 flex-shrink-0 [&>button]:inset-0">{fav}</div>
        </div>
        <div className="mt-2 mb-3">{specs}</div>
        {stayLine && <div className="mb-3">{stayLine}</div>}
        <div className="mt-auto flex items-end justify-between gap-2">
          <div className="leading-none">
            <span className="font-body font-bold tracking-tight text-2xl text-gold-gradient tabular-nums">{Number(car.resale_price).toLocaleString('fr-FR')}</span>
            <span className="text-gold-500/60 text-xs ms-0.5">{cur}</span>
            <span className="block text-white/30 text-[11px] mt-1">{t('b.per_day')}</span>
            <AltPrice id={car.id} amount={car.resale_price} currency={car.currency} className="block text-white/65 text-xs mt-1.5" />
          </div>
          {cta}
        </div>
      </div>

      {/* Prix + action — tablette/PC */}
      <div className="hidden sm:flex p-4 items-center justify-between gap-2 border-t border-white/[0.05]">
        <div className="flex items-baseline gap-1 flex-wrap">
          <span className="font-body font-bold tracking-tight text-3xl text-gold-gradient leading-none tabular-nums">{Number(car.resale_price).toLocaleString('fr-FR')}</span>
          <span className="text-gold-500/60 text-sm">{cur}</span>
          <span className="text-white/30 text-xs">{t('b.per_day')}</span>
          <AltPrice id={car.id} amount={car.resale_price} currency={car.currency} className="basis-full text-white/65 text-sm mt-1" />
        </div>
        <div className="flex items-center gap-2">
          <Link href={carHref(car)} aria-label={car.name}
            className="hidden xl:flex w-9 h-9 items-center justify-center rounded-xl bg-white/[0.05] hover:bg-white/10 text-white/40 hover:text-white transition-all">
            <ArrowRight size={14} />
          </Link>
          {cta}
        </div>
      </div>
    </div>
  );
}

// Rendu serveur de la liste (avant : vide pour Google et les robots IA, chargée seulement par le navigateur)
export async function getStaticProps() {
  try {
    if (!supabase) return { props: { cars: [] }, revalidate: 30 };
    const { data } = await supabase.from('cars').select(PUBLIC_CAR).order('resale_price');
    const rules = await getRules();
    return { props: { cars: visibleCars(data || [], rules), ...(rules.agencies ? { rules } : {}) }, revalidate: 30 };
  } catch {
    return { props: { cars: [] }, revalidate: 30 };
  }
}
