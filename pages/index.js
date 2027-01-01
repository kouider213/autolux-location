import AltPrice from '../components/AltPrice';
import { es } from '../lib/es';
import Head from 'next/head';
import Link from 'next/link';
import { useRef, useEffect, useState } from 'react';
import {
  Shield, Zap, Car, Star, ChevronDown, ArrowRight, ChevronLeft, ChevronRight,
  Users, MapPin, CalendarCheck, Fuel, MessageCircle, Sparkles, Building2, Tag,
  Instagram, Music2, Facebook, Gauge, Package, Waves, UserCheck, Hotel, Ship, Check, Plane, Clock, Quote,
} from 'lucide-react';

/* ── Packs : config affichage home ── */
const PACK_TIERS_HOME = {
  entree:     { label: 'Entrée de gamme', ar: 'اقتصادي', en: 'Budget',  cls: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/25' },
  medium:     { label: 'Médium',          ar: 'متوسط',          en: 'Mid-range',     cls: 'bg-gold-500/20 text-gold-300 border-gold-500/25' },
  premium:    { label: 'Premium',         ar: 'فاخر',         en: 'Premium',      cls: 'bg-purple-500/20 text-purple-300 border-purple-500/25' },
  entreprise: { label: 'Entreprise / Groupe', ar: 'شركات', en: 'Company / Group', cls: 'bg-blue-500/20 text-blue-300 border-blue-500/25' },
};
const PACK_INC_HOME = [
  { key: 'inc_car',       icon: Car,       label: 'Voiture',     ar: 'سيارة', en: 'Car' },
  { key: 'inc_apartment', icon: Building2, label: 'Appartement', ar: 'شقة', en: 'Apartment' },
  { key: 'inc_villa',     icon: Hotel,     label: 'Villa',       ar: 'فيلا', en: 'Villa' },
  { key: 'inc_jetski',    icon: Waves,     label: 'Jet ski',     ar: 'جت سكي', en: 'Jet ski' },
  { key: 'inc_driver',    icon: UserCheck, label: 'Chauffeur',   ar: 'سائق', en: 'Driver' },
];
const packPriceHome = (p, lang) => {
  if (!p.price || p.price_type === 'sur_devis') return lang === 'ar' ? 'حسب الطلب' : lang === 'en' ? 'On quote' : es(lang, 'Sur devis');
  const sym = p.currency === 'EUR' ? '€' : 'DA';
  const suffix = p.price_type === 'jour' ? '/j' : p.price_type === 'semaine' ? '/sem' : '';
  return `${Number(p.price).toLocaleString('fr-FR')} ${sym}${suffix}`;
};
const packAvailHome = (p) => {
  if (p.status && p.status !== 'disponible') return false;
  const carOk  = !p.car_id      || (p.car && p.car.available !== false);
  const propOk = !p.property_id || (p.property && (p.property.status || 'disponible') === 'disponible');
  return carOk && propOk;
};
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import { showAddress, getSettings, useSettings, waNumber, DEFAULT_SETTINGS, phoneInfo } from '../lib/settings';
import { useLang, localizeValue } from '../lib/i18n';
import { cText } from '../lib/content';
import { useTranslated, T } from '../lib/autoTranslate';

/* ── Social icons (footer) — lit les réseaux depuis les paramètres ── */
function SocialIcons() {
  const [s, setS] = useState(null);
  useEffect(() => { getSettings().then(setS); }, []);
  if (!s) return null;
  const items = [
    s.instagram && { Icon: Instagram, href: s.instagram, label: 'Instagram' },
    s.tiktok    && { Icon: Music2,    href: s.tiktok,    label: 'TikTok' },
    s.facebook  && { Icon: Facebook,  href: s.facebook,  label: 'Facebook' },
  ].filter(Boolean);
  if (items.length === 0) return null;
  return (
    <div className="flex items-center gap-2.5 mt-4">
      {items.map(({ Icon, href, label }) => (
        <a key={label} href={href} target="_blank" rel="noopener noreferrer" aria-label={label}
          className="w-9 h-9 rounded-xl bg-white/[0.05] hover:bg-gold-500 hover:text-noir-950 text-white/50 flex items-center justify-center transition-all">
          <Icon size={16} />
        </a>
      ))}
    </div>
  );
}
import { supabase } from '../lib/db';
import { PUBLIC_CAR } from '../lib/publicCar';
import { getRules, streetOf } from '../lib/rules';
import { visibleCars } from '../lib/agencies';
import FeteStrip from '../components/FeteStrip';
import { feteProche } from '../lib/fetes';
import DateBar from '../components/DateBar';
import { useTrip } from '../components/TripPrice';
import { condFor, depositStat } from '../lib/rules';
import { hasGearbox } from '../lib/vehicleKinds';
import HomeChoices from '../components/HomeChoices';
import Cities from '../components/Cities';
import { carHref } from '../lib/carUrl';
import { PUBLIC_PROP, PUBLIC_SALE, isGone, coverOf, vehName, cityLabel } from '../lib/listing';
import { thumb } from '../lib/img';

const BENEFITS = [
  { icon: Sparkles,      num:'01', tk:'ben1t', dk:'ben1d' },
  { icon: Shield,        num:'02', tk:'ben2t', dk:'ben2d' },
  { icon: MessageCircle, num:'03', tk:'ben3t', dk:'ben3d' },
  { icon: Building2,     num:'04', tk:'ben4t', dk:'ben4d' },
  { icon: Star,          num:'05', tk:'ben5t', dk:'ben5d' },
  { icon: Users,         num:'06', tk:'ben6t', dk:'ben6d' },
];

/* ── Avantages : défilement au doigt (téléphone), 2 colonnes (tablette), 3 colonnes (PC) ── */
// Halo or qui suit la souris sur les cartes .lux-card
const glow = (e) => {
  const r = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty('--mx', `${e.clientX - r.left}px`);
  e.currentTarget.style.setProperty('--my', `${e.clientY - r.top}px`);
};

function BenefitsGrid({ benefits }) {
  const { t } = useLang();
  return (
    <div className="snap-row md:mx-0 md:px-0 md:pb-0 md:grid md:grid-cols-2 lg:grid-cols-3 md:gap-4 lg:gap-5 md:overflow-visible">
      {benefits.map((b) => (
        <div key={b.num} onMouseMove={glow}
          className="lux-card w-[80%] sm:w-[60%] md:w-auto p-6 lg:p-8">
          <span className="num-outline absolute top-3 end-5 font-display font-black text-6xl lg:text-7xl leading-none select-none pointer-events-none">{b.num}</span>
          <div className="relative w-12 h-12 lg:w-14 lg:h-14 rounded-2xl bg-gradient-to-br from-gold-400/20 to-gold-700/5 border border-gold-500/30 flex items-center justify-center mb-6 shadow-[0_0_30px_rgba(226,182,20,0.12)]">
            <b.icon size={22} className="text-gold-300" />
          </div>
          <h3 className="relative font-display font-bold text-white text-xl lg:text-2xl mb-2.5 leading-snug">{t(b.tk)}</h3>
          <p className="relative text-white/50 text-sm lg:text-[15px] leading-relaxed">{t(b.dk)}</p>
        </div>
      ))}
    </div>
  );
}

/** Avis dans la langue du visiteur d'abord (les autres suivent, du plus récent au plus ancien). */
const langOf = (s = '') => /[\u0600-\u06FF]/.test(s) ? 'ar'
  : /\b(the|and|was|very|great|with|we|our)\b/i.test(s) ? 'en'
  : /[éèêàç]|\b(très|avec|pour|une|le|la|les|des|et|nous|service|voiture)\b/i.test(s) ? 'fr' : 'dz';
const byLang = (l, lang) => [...(l || [])].sort((a, b) => (langOf(b.comment) === lang) - (langOf(a.comment) === lang));

/** Même contenu : on ne redessine pas la page (elle l'était 5 fois à chaque ouverture, pour rien). */
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/* ── Animated counter ── */
function AnimCounter({ to, suffix }) {
  const [v, setV] = useState(to);
  const ref = useRef(null);
  useEffect(() => {
    setV(to);
    const el = ref.current;
    if (!el || !(to >= 100) || !('IntersectionObserver' in window)) return;   // 29/12 : « 7/7 » et « 1 h » passaient par « 6/7 » et « 0 h » → les petits nombres ne s'animent pas ; 30/12 : ni « 15 véhicules » au lieu de 16
    let raf;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      const start = Date.now();
      const tick = () => {
        const p = Math.min((Date.now() - start) / 1600, 1);
        setV(p < 1 ? Math.floor((1 - Math.pow(1 - p, 3)) * to) : to);
        if (p < 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    }, { threshold: 0.4 });
    io.observe(el);
    return () => { io.disconnect(); cancelAnimationFrame(raf); };
  }, [to]);
  // « + » rogné dans la police décorative (« 500| ») → police du texte
  return <span dir="ltr" ref={ref}>{v}{suffix === '+' ? <span className="font-body font-bold ms-0.5">+</span> : suffix}</span>;
}

/* ── Interactive car carousel ── */
function CarCarousel({ cars }) {
  const { t, lang } = useLang();
  const [idx, setIdx] = useState(0);
  const [dir, setDir] = useState(0);   // 0 = rien touché : la 1re fiche est affichée tout de suite, sans attendre le JavaScript
  const total = cars.length;

  const goTo = (next) => {
    setDir(next > idx ? 1 : -1);
    setIdx(next);
  };
  const prev = () => goTo(idx === 0 ? total - 1 : idx - 1);
  const next = () => goTo(idx === total - 1 ? 0 : idx + 1);

  const car = cars[idx];
  if (!car) return null;


  return (
    <div>
    <div className="relative h-[440px] lg:h-[500px] rounded-3xl gold-frame p-px">
      {/* Car slides */}
      <div className="absolute inset-px overflow-hidden rounded-[23px]">
          <div key={idx} className={`absolute inset-0 ${dir ? 'slide-in' : ''}`} style={{ '--from': (lang === 'ar' ? -dir : dir) < 0 ? '-60%' : '60%' }}>
            {/* Background image — clickable to detail page */}
            <Link prefetch={false} href={carHref(car)} className="absolute inset-y-0 end-0 start-[38%] z-0 overflow-hidden">
              {car.image_url ? (
                <img src={thumb(car.image_url, 1000)} alt={car.name} loading="lazy" decoding="async" className="slide-img w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-[#1a1a1a] to-[#080808] flex items-center justify-center">
                  <Car size={100} className="text-white/[0.05]" />
                </div>
              )}
            </Link>

            {/* Car info */}
            <div className="absolute inset-y-0 start-0 w-[38%] flex flex-col justify-center p-8 lg:p-10 bg-gradient-to-br from-[#171511] to-[#0c0c0c] border-e border-white/[0.06]">
              <div className="slide-txt">
                {/* Category + index */}
                <div className="flex items-center gap-3 mb-3">
                  <span className="tag-category capitalize">{localizeValue(car.category, lang)}</span>
                  <span className="text-white/25 text-xs font-body tracking-widest">
                    {String(idx + 1).padStart(2,'0')} / {String(total).padStart(2,'0')}
                  </span>
                </div>

                {/* Name */}
                <h3 className="font-display font-black text-white leading-[1.02] mb-4"
                  style={{ fontSize: 'clamp(32px, 3.6vw, 50px)' }}>
                  {car.name}
                </h3>

                {/* Specs */}
                <div className="flex items-center gap-3 mb-6 flex-wrap">
                  <span className="flex items-center gap-1.5 text-white/50 text-sm font-body">
                    <Fuel size={12} className="text-gold-500/60" />{localizeValue(car.fuel, lang)}
                  </span>
                  <span className="text-white/20">·</span>
                  <span className="flex items-center gap-1.5 text-white/50 text-sm font-body">
                    <Users size={12} className="text-gold-500/60" />{car.seats} {t("b.places")}
                  </span>
                  {hasGearbox(car) && (
                    <><span className="text-white/20">·</span>
                    <span className="text-white/50 text-sm capitalize font-body">{localizeValue(car.transmission, lang)}</span></>
                  )}
                </div>

                {/* Price + CTA */}
                <div className="flex flex-col items-start gap-6 pt-6 border-t border-white/[0.08]">
                  <div>
                    <span className="text-white/30 text-xs tracking-widest uppercase font-body block mb-1">{t("cc.from")}</span>
                    <span className="font-display font-black text-gold-gradient leading-none"
                      style={{ fontSize: 'clamp(32px, 4vw, 52px)' }}>
                      {Number(car.resale_price).toLocaleString('fr-FR')} {car.currency === 'EUR' ? '€' : 'DA'}
                    </span>
                    <span className="text-white/30 text-sm font-body ms-1">{t("cc.perday")}</span>
                    <AltPrice id={car.id} amount={car.resale_price} currency={car.currency} className="block text-white/65 text-base mt-2" />
                  </div>
                  <Link
                    prefetch={false} href={`/reservation?car=${car.id}`}
                    className="btn-gold px-6 py-3 text-sm md:text-base whitespace-nowrap"
                  >
                    <CalendarCheck size={15} />{t('nav.book')}
                  </Link>
                </div>
              </div>
            </div>
          </div>
      </div>

      {/* Navigation arrows */}
      <button onClick={prev} aria-label={{ ar: 'السابق', en: 'Previous', es: 'Anterior' }[lang] || 'Précédent'}
        className="absolute start-3 top-1/4 md:start-[calc(38%+14px)] md:top-1/2 -translate-y-1/2 z-20 w-11 h-11 bg-black/60 backdrop-blur-sm border border-white/10 rounded-full flex items-center justify-center text-white hover:bg-gold-500 hover:border-gold-500 hover:text-noir-950 transition-all duration-200">
        <ChevronLeft size={18} />
      </button>
      <button onClick={next} aria-label={{ ar: 'التالي', en: 'Next', es: 'Siguiente' }[lang] || 'Suivant'}
        className="absolute end-3 top-1/4 md:top-1/2 -translate-y-1/2 z-20 w-11 h-11 bg-black/60 backdrop-blur-sm border border-white/10 rounded-full flex items-center justify-center text-white hover:bg-gold-500 hover:border-gold-500 hover:text-noir-950 transition-all duration-200">
        <ChevronRight size={18} />
      </button>

    </div>

      {/* Miniatures cliquables */}
      <div className="mt-4 flex gap-3 overflow-x-auto no-scrollbar pb-1">
        {cars.map((c, i) => (
          <button key={c.id} onClick={() => goTo(i)} aria-label={c.name}
            className={`group relative flex-shrink-0 w-36 lg:w-40 h-24 rounded-xl overflow-hidden border transition-all ${i === idx ? 'border-gold-400 ring-2 ring-gold-500/30' : 'border-white/10 opacity-60 hover:opacity-100'}`}>
            {c.image_url ? <img src={thumb(c.image_url, 500)} alt="" loading="lazy" className="w-full h-full object-cover" /> : <div className="w-full h-full bg-[#141414]" />}
            <div className="absolute inset-0 bg-gradient-to-t from-black/90 to-transparent" />
            <span className="absolute bottom-1.5 start-2 end-2 text-start text-white text-[11px] font-semibold truncate">{c.name}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

/* ── Carte voiture compacte (rangée au doigt sur téléphone) ── */
function CarMiniCard({ car }) {
  const { t, lang } = useLang();
  return (
    <Link prefetch={false} href={carHref(car)} className="relative w-[78%] sm:w-[46%] rounded-3xl overflow-hidden gold-frame p-px">
      <div className="w-full h-full rounded-[23px] overflow-hidden bg-gradient-to-b from-[#161616] to-[#0d0d0d]">
        <div className="relative aspect-[4/3] bg-[#141414]">
          {car.image_url ? <img src={thumb(car.image_url, 700)} alt={car.name} loading="lazy" className="absolute inset-0 w-full h-full object-cover" />
            : <div className="absolute inset-0 flex items-center justify-center"><Car size={60} className="text-white/10" /></div>}
          <span className="absolute top-3 start-3 tag-category">{localizeValue(car.category, lang)}</span>
        </div>
        <div className="p-5">
          <h3 className="font-body font-semibold tracking-tight text-white text-xl leading-tight line-clamp-1">{car.name}</h3>
          <p className="text-white/65 text-xs mt-1.5 line-clamp-1">{[localizeValue(car.fuel, lang), car.seats && `${car.seats} ${t('b.places')}`, hasGearbox(car) && localizeValue(car.transmission, lang)].filter(Boolean).join(' · ')}</p>
          <div className="flex items-end justify-between mt-4">
            <span className="font-display font-black text-gold-gradient text-3xl leading-none">{Number(car.resale_price).toLocaleString('fr-FR')} {car.currency === 'EUR' ? '€' : 'DA'}<span className="text-white/45 text-xs font-body font-normal ms-1">{t('cc.perday')}</span><AltPrice id={car.id} amount={car.resale_price} currency={car.currency} /></span>
            <span className="w-10 h-10 rounded-full bg-gold-500 text-noir-950 flex items-center justify-center"><ArrowRight size={16} /></span>
          </div>
        </div>
      </div>
    </Link>
  );
}

/* ── Generic showcase carousel (vente auto + immobilier) ── */
function ShowcaseCarousel({ items, render }) {
  const { lang } = useLang();
  const [idx, setIdx] = useState(0);
  const [dir, setDir] = useState(0);   // 0 = rien touché : la 1re fiche est affichée tout de suite, sans attendre le JavaScript
  const total = items.length;
  const goTo = (n) => { setDir(n > idx ? 1 : -1); setIdx(n); };
  const prev = () => goTo(idx === 0 ? total - 1 : idx - 1);
  const next = () => goTo(idx === total - 1 ? 0 : idx + 1);
  const item = items[idx];
  if (!item) return null;
  const c = render(item, idx, total);
  return (
    <div className="relative h-[600px] md:h-[480px]">
      <div className="absolute inset-0 overflow-hidden rounded-2xl">
          <div key={idx} className={`absolute inset-0 ${dir ? 'slide-in' : ''}`} style={{ '--from': (lang === 'ar' ? -dir : dir) < 0 ? '-60%' : '60%' }}>
            <Link prefetch={false} href={c.href} className="absolute inset-x-0 top-0 h-1/2 md:h-full md:start-[38%] z-0 overflow-hidden">
              {c.image ? (
                <img src={c.image} alt={c.title} loading="lazy" decoding="async" className="slide-img w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-[#1a1a1a] to-[#080808] flex items-center justify-center">
                  {c.emptyIcon}
                </div>
              )}
            </Link>
            <div className="absolute inset-x-0 bottom-0 h-1/2 md:h-full md:end-auto md:w-[38%] flex flex-col justify-center p-6 pb-10 md:p-10 bg-gradient-to-br from-[#171511] to-[#0c0c0c] md:border-e border-white/[0.06]">
              <div className="slide-txt">
                <div className="flex items-center gap-3 mb-3 flex-wrap">
                  {c.badges}
                  <span className="text-white/25 text-xs font-body tracking-widest">
                    {String(idx + 1).padStart(2,'0')} / {String(total).padStart(2,'0')}
                  </span>
                </div>
                <h3 className="font-display font-black text-white leading-[1.05] mb-3 line-clamp-3" style={{ fontSize: 'clamp(26px, 3.4vw, 46px)' }}>{c.translate ? <T>{c.title}</T> : c.title}</h3>
                <div className="flex items-center gap-3 mb-6 flex-wrap">{c.specs}</div>
                <div className="flex items-end md:flex-col md:items-start justify-between gap-4 md:gap-6">
                  <div>
                    {c.priceLabel && <span className="text-white/30 text-xs tracking-widest uppercase font-body block mb-1">{c.priceLabel}</span>}
                    <span className="font-display font-black text-gold-gradient leading-none whitespace-nowrap" style={{ fontSize: 'clamp(22px, 2.6vw, 36px)' }}>{c.price}</span>
                    {c.priceSuffix && <span className="text-white/30 text-sm font-body ms-1">{c.priceSuffix}</span>}
                    {c.alt}
                  </div>
                  <Link prefetch={false} href={c.href} className="btn-gold px-6 py-3 text-sm md:text-base whitespace-nowrap">{c.ctaIcon}{c.cta}</Link>
                </div>
              </div>
            </div>
          </div>
      </div>
      <button onClick={prev} aria-label={{ ar: 'السابق', en: 'Previous', es: 'Anterior' }[lang] || 'Précédent'} className="absolute start-3 top-1/4 md:start-[calc(38%+14px)] md:top-1/2 -translate-y-1/2 z-20 w-11 h-11 bg-black/60 backdrop-blur-sm border border-white/10 rounded-full flex items-center justify-center text-white hover:bg-gold-500 hover:border-gold-500 hover:text-noir-950 transition-all"><ChevronLeft size={18} /></button>
      <button onClick={next} aria-label={{ ar: 'التالي', en: 'Next', es: 'Siguiente' }[lang] || 'Suivant'} className="absolute end-3 top-1/4 md:top-1/2 -translate-y-1/2 z-20 w-11 h-11 bg-black/60 backdrop-blur-sm border border-white/10 rounded-full flex items-center justify-center text-white hover:bg-gold-500 hover:border-gold-500 hover:text-noir-950 transition-all"><ChevronRight size={18} /></button>
      <div className="absolute bottom-1 left-1/2 -translate-x-1/2 flex gap-1 z-20">
        {items.map((_, i) => (
          <button key={i} onClick={() => goTo(i)} aria-label={`${i + 1} / ${items.length}`} aria-current={i === idx || undefined} className="py-3 px-0.5"><span className={`block rounded-full transition-all duration-300 ${i === idx ? 'w-6 h-1.5 bg-gold-500' : 'w-1.5 h-1.5 bg-white/30'}`} /></button>
        ))}
      </div>
    </div>
  );
}

/* ── Coming soon block ── */

/* ── Main ── */
import GoogleReviews from '../components/GoogleReviews';
import { googleReviews } from '../lib/googleReviews';

export default function Home({ cars: initialCars, reviews: initialReviews, vehiclesSale: initialSale, properties: initialProps, packs: initialPacks, reviewStats, google = null, fete = null }) {
  const { t, lang, rules, P } = useLang();
  const settings = useSettings();
  const WHATSAPP = waNumber(settings);
  // Titre/sous-titre accueil saisis dans l'admin (FR) → auto-traduits FR/AR/EN
  const heroTitleTr = useTranslated(settings.hero_title || '');
  const heroSubtitleTr = useTranslated(settings.hero_subtitle || '');
  const statsRef    = useRef(null);
  const benefitsRef = useRef(null);
  const [rawCars, setCars]    = useState(initialCars   || []);
  const cars = visibleCars(rawCars, rules);
  const [reviews, setReviews] = useState(initialReviews || []);
  const [vehiclesSale, setVehiclesSale] = useState(initialSale  || []);
  const [properties, setProperties]     = useState(initialProps || []);
  const [packs, setPacks]               = useState(initialPacks || []);

  // Client refresh: bypass ISR cache, get fresh Supabase data on mount
  useEffect(() => {
    if (!supabase) return;
    supabase.from('cars').select(PUBLIC_CAR).order('resale_price').then(({ data }) => {
      if (data) setCars(old => same(visibleCars(old, rules), visibleCars(data, rules)) ? old : data);
    }).catch(() => {});
    supabase.from('reviews').select('id, client_name, rating, comment, approved, verified, created_at').eq('approved', true).order('created_at', { ascending: false }).limit(24).then(({ data }) => {
      if (data && data.length > 0) setReviews(old => same(old, data) ? old : data);
    }).catch(() => {});
    supabase.from('vehicles_for_sale').select(`${PUBLIC_SALE}, vehicle_sale_photos(url, position)`).order('featured', { ascending: false }).order('created_at', { ascending: false }).then(({ data }) => {
      if (data) setVehiclesSale(old => same(old, data) ? old : data);
    }).catch(() => {});
    supabase.from('properties').select(`${PUBLIC_PROP}, property_photos(url, position)`).order('featured', { ascending: false }).order('created_at', { ascending: false }).then(({ data }) => {
      if (data) setProperties(old => same(old, data) ? old : data);
    }).catch(() => {});
    supabase.from('packs').select('*, pack_photos(url, position), car:cars(available), property:properties(status)').order('featured', { ascending: false }).order('position', { ascending: true }).then(({ data }) => {
      if (data) setPacks(old => same(old, data) ? old : data);
    }).catch(() => {});
  }, []);

  // Helpers carousel vente/immo
  const saleAvailable = (vehiclesSale || []).filter(v => !isGone(v));
  const immoAvailable = (properties || []).filter(p => !isGone(p));
  const packsAvailable = (packs || []).filter(packAvailHome);
  const curSym = (c) => (c === 'EUR' ? '€' : 'DA');
  const photoOf = (rows, fallback) => thumb(coverOf(rows, fallback), 1000);

  const avgRating = reviews.length > 0
    ? (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1) : '5.0';

  // GSAP removed — CSS animations handle hero entry, no scroll-driven opacity issues

  const fleet = (cars || []).filter(c => c.available !== false).slice().sort((a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0));
  const trip = useTrip(condFor(rules).min_days || 1);
  const L = (fr, en, ar) => P(lang === 'ar' ? ar : lang === 'en' ? en : es(lang, fr));
  const dep = depositStat(rules, fleet), back = L('rendue au retour', 'refunded on return', 'تُرجع عند الإعادة');
  const caution = {
    none: { val: 0, suffix: '€', label: t('st.cau'), desc: t('st.cau_d') },
    some: { val: 0, suffix: '€', label: t('st.cau'), desc: L(`sur ${dep.free} véhicules sur ${dep.total}`, `on ${dep.free} of ${dep.total} vehicles`, `على ${dep.free} من ${dep.total} مركبة`) },
    all: { val: dep.val, suffix: dep.cur === 'DZD' ? ' DA' : '€', label: t('st.cau'), desc: back },
    from: { val: dep.val, suffix: dep.cur === 'DZD' ? ' DA' : '€', label: L('Caution à partir de', 'Deposit from', 'الكفالة ابتداءً من'), desc: back },
    varies: null,
  }[dep.kind];
  const ratingAvg = reviewStats?.count > 0 ? reviewStats.avg.toFixed(1) : avgRating;
  const ratingCount = reviewStats?.count > 0 ? reviewStats.count : reviews.length;
  const heroRating = `${ratingAvg}/5 · ${ratingCount} ${t('rv.word')}`;
  const heroChips = [
    { Icon: Star,   label: heroRating },
    { Icon: Shield, label: L('Sans caution', 'No deposit', 'بدون كفالة') },
    { Icon: Plane,  label: L('Livraison aéroport', 'Airport delivery', 'توصيل للمطار') },
    { Icon: Gauge,  label: L('Kilométrage illimité', 'Unlimited mileage', 'كيلومترات غير محدودة') },
  ];

  return (
    <>
      <Head>
        {!settings.hero_media_url && <link rel="preload" as="image" type="image/webp" imageSrcSet="/hero-home-900.webp 900w, /hero-home.webp 1448w" imageSizes="100vw" fetchPriority="high" />}
        <title>{P({ ar: 'كراء سيارات في وهران بدون كفالة | Fik Conciergerie', en: 'Car rental in Oran, no deposit | Fik Conciergerie' }[lang] || es(lang, 'Location voiture Oran sans caution | Fik Conciergerie'))}</title>
        <meta name="description" content={P({ ar: 'كراء السيارات في وهران بدون كفالة مع التسليم في المطار. بيع السيارات والعقار والاستيراد وباقات الإقامة: فريق واحد طوال أيام الأسبوع.', en: 'Car rental in Oran with no deposit and airport pick-up. Car sales, property, car import and stay packages: one team, 7 days a week.' }[lang] || ("Location de voiture à Oran sans caution, remise à l'aéroport. Vente de voitures, immobilier, importation et packs séjour : une seule équipe, 7j/7."))} />
        {reviewStats?.count > 0 && (
          <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({
            '@context': 'https://schema.org',
            '@type': ['AutoRental', 'RealEstateAgent', 'LocalBusiness'],
            '@id': 'https://fikconciergerie.com/#organization',
            name: 'Fik Conciergerie',
            image: 'https://fikconciergerie.com/logo.png',
            url: 'https://fikconciergerie.com',
            telephone: phoneInfo(settings) ? [phoneInfo(settings).tel, '+' + WHATSAPP] : '+' + WHATSAPP,
            ...(settings.nif ? { taxID: settings.nif } : {}),
            ...(settings.company?.raison ? { legalName: settings.company.raison } : {}),
            address: { '@type': 'PostalAddress', streetAddress: streetOf(rules), addressLocality: 'Oran', postalCode: '31300', addressCountry: 'DZ' },
            ...(rules?.home?.address ? {} : { geo: { '@type': 'GeoCoordinates', latitude: 35.6976, longitude: -0.6369 } }),
            aggregateRating: { '@type': 'AggregateRating', ratingValue: String(reviewStats.avg), reviewCount: String(reviewStats.count), bestRating: '5', worstRating: '1' },
          }) }} />
        )}
      </Head>

      <div className="grain bg-[#080808] overflow-x-hidden">
        <Navbar />

        {/* ══ HERO — CSS animated, instant ══ */}
        {/* min-h-screen = 100vh fallback ; min-h-[100svh] = hauteur RÉELLE visible iOS
           (corrige le chevauchement brand/titre sur iPhone 17 Safari/Chrome) */}
        <div className="relative min-h-screen min-h-[100svh] overflow-hidden">

            {/* Background image/video — settings.hero_media_url override, sinon heroCar */}
            <div className="absolute inset-0 bg-[#0a0a0a]">
              {settings.hero_media_url ? (
                /\.(mp4|webm|mov|m4v)(\?|$)/i.test(settings.hero_media_url) ? (
                  <video src={settings.hero_media_url}
                    className="absolute inset-0 w-full h-full object-cover object-center"
                    autoPlay muted loop playsInline />
                ) : (
                  <img src={settings.hero_media_url} alt="Fik Conciergerie"
                    className="absolute inset-0 w-full h-full object-cover object-center"
                    loading="eager" fetchPriority="high" decoding="async" style={{ display: 'block' }} />
                )
              ) : (
                /* Photo hero par défaut : Mercedes S580 FIK (remplace l'ancienne).
                   Surchargée si settings.hero_media_url est défini en admin. */
                <picture>
                  <source type="image/webp" srcSet="/hero-home-900.webp 900w, /hero-home.webp 1448w" sizes="100vw" />
                  <img src="/hero-home.jpg" alt="Fik Conciergerie, Oran"
                    className="absolute inset-0 w-full h-full object-cover object-center"
                    loading="eager" fetchPriority="high" decoding="async"
                    style={{ display: 'block' }} />
                </picture>
              )}
            </div>

            {/* Overlays — minimal, just enough for text readability */}
            <div className="absolute inset-0 bg-black/30 pointer-events-none" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/35 to-transparent pointer-events-none" />
            <div className="absolute inset-0 opacity-[0.015] pointer-events-none"
              style={{ backgroundImage: 'linear-gradient(rgba(255,255,255,.9) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.9) 1px,transparent 1px)', backgroundSize: '70px 70px' }} />
            <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-gold-500/40 to-transparent" />

            {/* ── Hero content ── */}
            {/* En flux (colonne) et non plus en positions absolues : logo au centre de l'espace libre, titre + texte + boutons
                en bas. Rien ne peut plus se chevaucher, quelle que soit la taille d'écran (téléphone, tablette, PC, paysage). */}
            <div className="gsap-hero-content relative min-h-screen min-h-[100svh] flex flex-col pt-24 pb-16 md:pb-20">

              {/* Brand badge — center, CSS animated (masqué si l'écran est trop bas, ex. téléphone en paysage) */}
              <div className="hero-css-brand flex-1 min-h-[150px] flex items-center justify-center flex-col gap-3 pointer-events-none [@media(max-height:560px)]:hidden">
                <img
                  src="/logo-170.webp"
                  width={40} height={80}
                  alt="Fik Conciergerie"
                  className="w-16 h-16 md:w-20 md:h-20 object-contain drop-shadow-[0_0_30px_rgba(226,182,20,0.7)] animate-float"
                />
                <p className="font-display text-xl font-bold text-white tracking-wide">Fik Conciergerie</p>
                <p className="text-white/75 text-xs tracking-[0.25em] uppercase font-body text-center drop-shadow-[0_1px_6px_rgba(0,0,0,0.9)]">Conciergerie Premium · Oran</p>
              </div>

              <div className="px-5 md:px-12 max-w-7xl w-full mx-auto [@media(max-height:560px)]:mt-auto lg:grid lg:grid-cols-[1fr_360px] xl:grid-cols-[1fr_390px] lg:gap-10 lg:items-end">
                <div>
                {/* Headline — CSS animated */}
                <h1 className="pointer-events-none">
                  <span className="block overflow-hidden">
                    <span className="block hero-css-line1 font-display font-black text-hero-gradient leading-[0.88] drop-shadow-[0_3px_16px_rgba(0,0,0,0.7)]"
                      style={{ fontSize: 'clamp(46px, 8.4vw, 112px)' }}>
                      {heroTitleTr || t('hero.line1')}
                    </span>
                  </span>
                  <span className="block overflow-hidden -mt-[0.1em]">
                    <span className="block hero-css-line2 font-display font-black text-gold-gradient italic leading-[0.88] drop-shadow-[0_2px_3px_rgba(0,0,0,0.9)] drop-shadow-[0_3px_16px_rgba(0,0,0,0.7)] py-[0.1em] pe-[0.1em]"
                      style={{ fontSize: 'clamp(46px, 8.4vw, 112px)', background: 'linear-gradient(135deg,#f0d35a 0%,#d9a916 45%,#b8860b 100%)', WebkitBackgroundClip: 'text', backgroundClip: 'text', WebkitTextFillColor: 'transparent', WebkitTextStroke: '0.6px #d9a916' }}>
                      {t('hero.line2')}
                    </span>
                  </span>
                </h1>

                {/* Subtitle */}
                <div className="hero-css-sub mt-3 md:mt-5 pointer-events-none">
                  <p className="text-white/70 text-base md:text-xl font-body max-w-md leading-relaxed">
                    {heroSubtitleTr || t('hero.subtitle')}
                    <span className="block text-white/65 text-sm md:text-base mt-0.5">{t('hero.tags')}</span>
                  </p>
                </div>

                {/* CTAs */}
                <div className="hero-css-cta mt-6 md:mt-8 flex gap-3 flex-wrap">
                  <Link href="/reservation" prefetch={false} className="btn-gold text-sm md:text-base px-6 md:px-8 py-3 md:py-4">
                    <CalendarCheck size={16} />{t('nav.book')}
                  </Link>
                  <Link href="/cars" prefetch={false} className="inline-flex items-center justify-center gap-2 glass rounded-xl text-white hover:text-gold-300 hover:border-gold-500/40 font-semibold text-sm md:text-base px-5 md:px-7 py-3 md:py-4 transition-all">
                    <Car size={15} />{t('hero.fleet')}
                  </Link>
                </div>

                {/* Badges de confiance — défilent au doigt sur téléphone, en ligne sur tablette/PC */}
                <div className="hero-css-hint mt-6 md:mt-8 pr-16 md:pr-0 flex flex-wrap gap-2 lg:hidden">
                  {heroChips.map(({ Icon, label }) => (
                    <span key={label} className="glass flex-shrink-0 inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 md:px-3.5 md:py-2 text-white/80 text-xs md:text-sm font-medium">
                      <Icon size={13} className="text-gold-400" />{label}
                    </span>
                  ))}
                </div>
                </div>

                {/* PC : carte « réservation express » en verre */}
                <div className="hero-css-cta hidden lg:block">
                  <div className="glass !bg-black/45 rounded-3xl p-6 shadow-[0_30px_80px_-20px_rgba(0,0,0,0.9)] relative overflow-hidden">
                    <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-gold-400/70 to-transparent" />
                    <div className="flex items-center gap-2 mb-1">
                      <div className="flex gap-0.5">{Array.from({ length: 5 }).map((_, i) => <Star key={i} size={13} className="text-gold-400 fill-gold-400" />)}</div>
                      <span className="text-white/70 text-xs font-semibold">{heroRating}</span>
                    </div>
                    <p className="font-display text-2xl font-bold text-white leading-tight mt-3">{L('Réservez en 2 minutes', 'Book in 2 minutes', 'احجز في دقيقتين')}</p>
                    <p className="text-white/45 text-sm mt-1.5 mb-5">{L('Confirmation WhatsApp sous 1 h, 7j/7.', 'WhatsApp confirmation within 1 h, 7/7.', 'تأكيد عبر واتساب خلال ساعة، 7/7.')}</p>
                    <ul className="space-y-2.5 mb-6">
                      {heroChips.slice(1).map(({ Icon, label }) => (
                        <li key={label} className="flex items-center gap-3 text-white/80 text-sm">
                          <span className="w-7 h-7 rounded-lg bg-gold-500/10 border border-gold-500/25 flex items-center justify-center flex-shrink-0"><Icon size={13} className="text-gold-400" /></span>
                          {label}
                        </li>
                      ))}
                    </ul>
                    <div className="grid grid-cols-2 gap-2">
                      <Link href="/reservation" prefetch={false} className="btn-gold py-3 text-sm"><CalendarCheck size={15} />{t('nav.book')}</Link>
                      <a href={`https://wa.me/${WHATSAPP}`} target="_blank" rel="noopener noreferrer"
                        className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#25D366]/40 text-[#4ade80] hover:bg-[#25D366]/10 text-sm font-semibold py-3 transition-colors">
                        <MessageCircle size={15} />WhatsApp
                      </a>
                    </div>
                  </div>
                </div>
              </div>

              {/* Scroll hint */}
              <div className="hero-css-hint hidden md:flex absolute bottom-6 left-1/2 -translate-x-1/2 flex-col items-center gap-1.5 text-white/25 pointer-events-none">
                <span className="text-[11px] tracking-[0.3em] uppercase font-body">{t('home.scroll')}</span>
                <ChevronDown size={12} className="animate-bounce" />
              </div>
            </div>
        </div>

        {/* 27/12 : chaque promesse des pubs a son bouton dès l'accueil */}
        <div className="px-5 py-8 md:py-10 bg-[#0c0b08]"><div className="max-w-6xl mx-auto"><DateBar trip={trip} lang={lang} home /><FeteStrip fete={fete} lang={lang} /></div></div>
        <HomeChoices />

        {/* ══ VÉHICULES INTERACTIFS ══ — juste sous l'accueil (24/10 : sur 16 visiteurs, aucun n'ouvrait une voiture quand elles venaient en 4e) */}
        <section className="later py-16 md:py-24 px-5 relative overflow-hidden bg-[#080808]">
          <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-gold-500/15 to-transparent" />
          <div className="relative z-10 max-w-6xl mx-auto">
            <div className="mb-10">
              <span className="section-badge mb-5 inline-block">{t('home.fleet_badge')}</span>
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mt-3">
                <h2 className="font-display text-4xl md:text-5xl font-bold text-white">
                  {t('home.fleet_t1')} <span className="text-gold-gradient italic">{t('home.fleet_t2')}</span>
                </h2>
                <Link href="/cars" prefetch={false} className="btn-outline text-sm py-2.5 self-start">
                  {t('home.fleet_all')} <ArrowRight size={13} />
                </Link>
              </div>
              <Link prefetch={false} href="/location-voiture-oran" className="inline-block mt-4 text-sm text-white/50 hover:text-gold-300 underline underline-offset-4">
                {P(lang === 'ar' ? 'كراء السيارات في وهران بدون كفالة: الأسعار والشروط' : lang === 'en' ? 'Car rental in Oran with no deposit: prices & conditions' : es(lang, 'Location de voiture à Oran sans caution : prix et conditions'))}
              </Link>
            </div>

            {cars && cars.length > 0 && (
              <div>
                <div className="md:hidden snap-row">
                  {fleet.map(c => <CarMiniCard key={c.id} car={c} />)}
                </div>
                <div className="hidden md:block">
                  <CarCarousel cars={fleet} />
                </div>
              </div>
            )}
            {/* Une question avant de réserver → WhatsApp direct (compté dans le parcours du rapport de 21h) */}
            <div className="mt-8 flex justify-center">
              <a href={`https://wa.me/${WHATSAPP}?text=${encodeURIComponent('Bonjour FIK, je voudrais louer une voiture à Oran. Mes dates : ')}`}
                target="_blank" rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-[#25D366] text-black font-semibold text-sm">
                <MessageCircle size={16} /> {lang === 'ar' ? 'احجز عبر واتساب' : lang === 'en' ? 'Book on WhatsApp' : es(lang, 'Réserver sur WhatsApp')}
              </a>
            </div>
          </div>
        </section>

        {/* ══ BENEFITS CAROUSEL — simple, stable ══ */}
        <section className="later relative py-16 md:py-24 px-5 overflow-hidden bg-[#050505]">
          <div className="absolute inset-0 opacity-[0.018] pointer-events-none"
            style={{ backgroundImage: 'linear-gradient(rgba(255,255,255,.9) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.9) 1px,transparent 1px)', backgroundSize: '70px 70px' }} />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] rounded-full pointer-events-none"
            style={{ background: 'radial-gradient(circle,rgba(226,182,20,0.05) 0%,transparent 65%)' }} />
          <div className="relative max-w-6xl mx-auto">
            <div className="text-center mb-10 md:mb-14">
              <span className="section-badge mb-5">{t('home.adv')}</span>
              <h2 className="font-display text-4xl md:text-5xl font-bold text-white mt-4">
                {cText(settings, 'home_why_title', lang, t('home.why1'))} <span className="text-gold-gradient italic">{t('home.why2')}</span>
              </h2>
            </div>
            <BenefitsGrid benefits={BENEFITS} />
          </div>
        </section>

        {/* ══ NOS 3 PÔLES ══ */}
        <section className="later relative py-20 md:py-28 px-5 overflow-hidden bg-[#080808]">
          <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-gold-500/15 to-transparent" />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[400px] rounded-full pointer-events-none" style={{ background: 'radial-gradient(circle,rgba(226,182,20,0.04) 0%,transparent 65%)' }} />
          <div className="relative max-w-6xl mx-auto">
            <div className="text-center mb-14">
              <span className="section-badge mb-5 inline-block">{t('poles.badge')}</span>
              <h2 className="font-display text-4xl md:text-5xl font-bold text-white mt-4">
                {cText(settings, 'home_services_title', lang, t('poles.title1'))} <span className="text-gold-gradient italic">{t('poles.title2')}</span>
              </h2>
              <p className="text-white/60 mt-4 max-w-lg mx-auto font-body">
                {t('poles.subtitle')}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 md:gap-4 lg:gap-5">
              {[
                { icon: Car,       title: t('poles.rental.title'),       desc: t('poles.rental.desc'),       href: '/cars',               cta: t('poles.rental.cta') },
                { icon: Tag,       title: t('poles.sale.title'),         desc: t('poles.sale.desc'),         href: '/vente-voitures',     cta: t('poles.sale.cta') },
                { icon: Ship,      title: t('poles.import.title'),       desc: t('poles.import.desc'),       href: '/importation-voiture-algerie',  cta: t('poles.import.cta') },
                { icon: Building2, title: t('poles.immo.title'),         desc: t('poles.immo.desc'),         href: '/immo',               cta: t('poles.immo.cta') },
                { icon: Package,   title: t('poles.packs.title'),        desc: t('poles.packs.desc'),        href: '/packs',              cta: t('poles.packs.cta') },
                { icon: Sparkles,  title: t('poles.conciergerie.title'), desc: t('poles.conciergerie.desc'), href: '/contact',            cta: t('poles.conciergerie.cta') },
              ].map((p, i) => i === 0 ? (
                /* Carte vedette : photo plein cadre (2×2 sur PC, pleine largeur sur tablette) */
                <Link prefetch={false} key={i} href={p.href} onMouseMove={glow}
                  className="lux-card group md:col-span-2 lg:row-span-2 min-h-[430px] md:min-h-[480px] lg:min-h-0 flex flex-col justify-end p-6 md:p-8 lg:p-10">
                  <img src={thumb(cars?.find(c => c.featured && c.image_url)?.image_url, 1200) || '/hero-home.jpg'} alt="" loading="lazy"
                    className="absolute inset-x-0 top-0 w-full h-[56%] object-cover group-hover:scale-105 transition-transform duration-700" />
                  <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-[#0d0d0d] from-85% to-transparent" />
                  <div className="relative">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-gold-500 text-noir-950 text-[11px] font-black uppercase tracking-wider px-3 py-1 mb-4">
                      <p.icon size={12} /> {cars?.length || ''} {L('véhicules', 'vehicles', 'سيارة')}
                    </span>
                    <h3 className="font-display font-black text-white text-3xl md:text-4xl lg:text-5xl mb-3 leading-none">{p.title}</h3>
                    <p className="text-white/65 text-sm md:text-base leading-relaxed mb-5 max-w-md">{p.desc}</p>
                    <span className="btn-gold py-2.5 px-5 text-sm">{p.cta} <ArrowRight size={14} /></span>
                  </div>
                </Link>
              ) : (
                <Link prefetch={false} key={i} href={p.href} onMouseMove={glow}
                  className={`lux-card group flex md:block gap-4 p-5 md:p-7 ${i === 5 ? 'md:col-span-2 lg:col-span-1' : ''}`}>
                  <div className="relative flex-shrink-0 w-12 h-12 md:w-14 md:h-14 rounded-2xl bg-gradient-to-br from-gold-400/20 to-gold-700/5 border border-gold-500/30 text-gold-300 flex items-center justify-center md:mb-6 group-hover:scale-110 transition-transform">
                    <p.icon size={22} />
                  </div>
                  <div className="relative min-w-0">
                    <h3 className="font-display font-bold text-white text-lg md:text-xl mb-1.5 md:mb-2.5">{p.title}</h3>
                    <p className="text-white/45 text-sm leading-relaxed mb-3 md:mb-5">{p.desc}</p>
                    <span className="inline-flex items-center gap-1.5 text-gold-400 text-sm font-semibold group-hover:gap-2.5 transition-all">
                      {p.cta} <ArrowRight size={14} />
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* ══ COMMENT LOUER EN 3 ÉTAPES ══ */}
        <section className="later relative py-20 md:py-28 px-5 overflow-hidden bg-[#080808]">
          <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-gold-500/15 to-transparent" />
          <div className="relative max-w-5xl mx-auto">
            <div className="text-center mb-16">
              <span className="section-badge mb-5 inline-block">{t('home.steps_badge')}</span>
              <h2 className="font-display text-4xl md:text-5xl font-bold text-white mt-4">
                {t('home.steps_t1')} <span className="text-gold-gradient italic">{t('home.steps_t2')}</span>
              </h2>
              <p className="text-white/60 mt-4 max-w-md mx-auto font-body">{t('home.steps_sub')}</p>
            </div>

            {/* Téléphone : frise verticale ; tablette/PC : 3 colonnes reliées par une ligne or */}
            <div className="relative grid grid-cols-1 md:grid-cols-3 gap-0 md:gap-5 lg:gap-8">
              <div className="md:hidden absolute start-[27px] top-6 bottom-6 w-px bg-gradient-to-b from-gold-500/60 via-gold-500/25 to-transparent" />
              <div className="hidden md:block absolute top-[44px] start-[16%] end-[16%] h-px bg-gradient-to-r from-gold-500/10 via-gold-500/50 to-gold-500/10" />
              {[
                { num: '01', tk: 'stp1t', dk: 'stp1d', icon: Car, link: '/cars', ck: 'stp1c' },
                { num: '02', tk: 'stp2t', dk: 'stp2d', icon: CalendarCheck, link: '/reservation', ck: 'nav.book_now' },
                { num: '03', tk: 'stp3t', dk: 'stp3d', icon: MapPin, link: null, ck: null },
              ].map((step, i) => (
                <div key={i} className="relative flex md:flex-col md:items-center md:text-center gap-5 md:gap-0 py-4 md:py-0 group">
                  <div className="relative z-10 flex-shrink-0 md:mb-7">
                    <div className="w-14 h-14 md:w-[88px] md:h-[88px] rounded-full bg-[#0b0b0b] border border-gold-500/40 group-hover:border-gold-400 shadow-[0_0_0_6px_#080808,0_0_40px_rgba(226,182,20,0.15)] flex items-center justify-center transition-colors">
                      <step.icon size={24} className="text-gold-300 md:w-8 md:h-8" />
                    </div>
                  </div>
                  <div className="min-w-0 flex-1 flex flex-col md:items-center">
                    <span className="num-outline font-display font-black text-4xl md:text-6xl leading-none mb-1 md:mb-3">{step.num}</span>
                    <h3 className="font-display font-bold text-white text-xl md:text-2xl mb-2">{t(step.tk)}</h3>
                    <p className="text-white/50 text-sm leading-relaxed font-body mb-3 md:max-w-[260px]">{t(step.dk).replace('{adresse}', showAddress(settings.address || DEFAULT_SETTINGS.address, lang))}</p>
                    {step.link && step.ck && (
                      <Link prefetch={false} href={step.link} className="text-gold-400 text-sm font-semibold hover:text-gold-300 transition-colors inline-flex items-center gap-1.5 group/link">
                        {t(step.ck)} <ArrowRight size={13} className="group-hover/link:translate-x-1 transition-transform" />
                      </Link>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ══ VÉHICULES À VENDRE ══ (masquée tant qu'il n'y a rien : voir « Bientôt chez Fik ») */}
        {saleAvailable.length > 0 && <section className="later py-16 md:py-20 px-5 relative overflow-hidden bg-[#050505]">
          <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-gold-500/15 to-transparent" />
          <div className="relative z-10 max-w-5xl mx-auto">
            <div className="mb-10">
              <span className="section-badge mb-5 inline-block">{t('home.sale_badge')}</span>
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mt-3">
                <h2 className="font-display text-4xl md:text-5xl font-bold text-white">{t('home.sale_t1')} <span className="text-gold-gradient italic">{t('home.sale_t2')}</span></h2>
                <Link prefetch={false} href="/vente-voitures" className="btn-outline text-sm py-2.5 self-start">{t('home.sale_all')} <ArrowRight size={13} /></Link>
              </div>
            </div>
            {saleAvailable.length > 0 ? (
              <ShowcaseCarousel items={saleAvailable} render={(v, i, total) => ({
                href: `/vente-voitures/${v.id}`,
                image: photoOf(v.vehicle_sale_photos, v.image_url),
                emptyIcon: <Tag size={100} className="text-white/[0.05]" />,
                title: vehName(v),
                badges: <><span className="tag-category">{v.year || t('home.sale_badge')}</span>{v.featured && <span className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-gold-500 text-noir-950">{t('b.featured')}</span>}</>,
                specs: <>
                  {v.mileage != null && <span className="flex items-center gap-1.5 text-white/50 text-sm font-body"><Gauge size={12} className="text-gold-500/60" />{Number(v.mileage).toLocaleString('fr-FR')} km</span>}
                  {v.fuel && <><span className="text-white/20">·</span><span className="flex items-center gap-1.5 text-white/50 text-sm font-body"><Fuel size={12} className="text-gold-500/60" />{localizeValue(v.fuel, lang)}</span></>}
                  {v.city && <><span className="text-white/20">·</span><span className="flex items-center gap-1.5 text-white/50 text-sm font-body"><MapPin size={12} className="text-gold-500/60" />{cityLabel(v.city, lang)}</span></>}
                </>,
                price: v.price ? `${Number(v.price).toLocaleString('fr-FR')} ${curSym(v.currency)}` : t('b.price_request'), alt: <AltPrice id={v.id} amount={v.price} currency={v.currency} />,
                href2: null, cta: t('home.view'), ctaIcon: <ArrowRight size={15} />,
              })} />
            ) : null}
          </div>
        </section>}

        {/* ══ IMMOBILIER ══ */}
        {immoAvailable.length > 0 && <section className="later py-16 md:py-20 px-5 relative overflow-hidden bg-[#080808]">
          <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-gold-500/15 to-transparent" />
          <div className="relative z-10 max-w-5xl mx-auto">
            <div className="mb-10">
              <span className="section-badge mb-5 inline-block">{t('home.immo_badge')}</span>
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mt-3">
                <h2 className="font-display text-4xl md:text-5xl font-bold text-white">{t('home.immo_t1')} <span className="text-gold-gradient italic">{t('home.immo_t2')}</span></h2>
                <Link prefetch={false} href="/immo" className="btn-outline text-sm py-2.5 self-start">{t('home.immo_all')} <ArrowRight size={13} /></Link>
              </div>
            </div>
            {immoAvailable.length > 0 ? (
              <ShowcaseCarousel items={immoAvailable} render={(p, i, total) => {
                const isSale = (p.transaction || 'location') === 'vente';
                return {
                  href: `/immo/${p.id}`,
                  image: photoOf(p.property_photos, p.image_url),
                  emptyIcon: <Building2 size={100} className="text-white/[0.05]" />,
                  title: p.title, translate: true,
                  badges: <>
                    <span className={`text-[11px] font-bold px-2.5 py-1 rounded-lg border ${isSale ? 'bg-purple-500/20 text-purple-300 border-purple-500/25' : 'bg-blue-500/20 text-blue-300 border-blue-500/25'}`}>{isSale ? t('b.forsale') : t('b.forrent')}</span>
                    {p.featured && <span className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-gold-500 text-noir-950">{t('b.featured')}</span>}
                  </>,
                  specs: <>
                    {(p.district || p.city) && <span className="flex items-center gap-1.5 text-white/50 text-sm font-body"><MapPin size={12} className="text-gold-500/60" />{[p.district, cityLabel(p.city, lang)].filter(Boolean).join(', ')}</span>}
                    {p.surface && <><span className="text-white/20">·</span><span className="text-white/50 text-sm font-body">{p.surface} m²</span></>}
                    {(p.bedrooms || p.rooms) && <><span className="text-white/20">·</span><span className="text-white/50 text-sm font-body">{p.bedrooms || p.rooms} {t(p.bedrooms ? 'd.bedrooms' : 'd.rooms')}</span></>}
                  </>,
                  price: p.price ? `${Number(p.price).toLocaleString('fr-FR')} ${curSym(p.currency)}` : t('b.price_request'), alt: <AltPrice id={p.id} amount={p.price} currency={p.currency} />,
                  priceSuffix: p.price && !isSale ? t(p.price_type === 'jour' ? 'b.per_day' : 'b.per_month') : null,
                  cta: isSale ? t('home.buy') : t('home.view'), ctaIcon: <ArrowRight size={15} />,
                };
              }} />
            ) : null}
          </div>
        </section>}

        {/* ══ PACKS SÉJOUR ══ */}
        {packsAvailable.length > 0 && <section className="later py-16 md:py-20 px-5 relative overflow-hidden bg-[#050505]">
          <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-gold-500/15 to-transparent" />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[400px] rounded-full pointer-events-none" style={{ background: 'radial-gradient(circle,rgba(226,182,20,0.05) 0%,transparent 65%)' }} />
          <div className="relative z-10 max-w-5xl mx-auto">
            <div className="mb-10">
              <span className="section-badge mb-5 inline-block">{lang === 'ar' ? 'باقات كل شيء في واحد' : lang === 'en' ? 'All-in-one packs' : es(lang, 'Packs tout-en-un')}</span>
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mt-3">
                <h2 className="font-display text-4xl md:text-5xl font-bold text-white">
                  {lang === 'ar' ? 'باقات' : lang === 'en' ? 'Our' : es(lang, 'Nos')} <span className="text-gold-gradient italic">{lang === 'ar' ? 'الإقامة' : lang === 'en' ? 'stay packs' : es(lang, 'Packs séjour')}</span>
                </h2>
                <Link prefetch={false} href="/packs" className="btn-outline text-sm py-2.5 self-start">{lang === 'ar' ? 'كل الباقات' : lang === 'en' ? 'All packs' : es(lang, 'Tous les packs')} <ArrowRight size={13} /></Link>
              </div>
              <p className="text-white/35 mt-3 max-w-xl font-body text-sm">
                {lang === 'ar' ? 'سيارة + سكن + جت سكي + سائق — كل شيء في باقة واحدة.' : lang === 'en' ? 'Car, villa, jet ski, driver — all in one turnkey pack.' : es(lang, 'Voiture, villa, jet ski, chauffeur — tout réuni dans un seul pack clé en main.')}
              </p>
            </div>
            {packsAvailable.length > 0 ? (
              <ShowcaseCarousel items={packsAvailable} render={(p) => {
                const tier = PACK_TIERS_HOME[p.tier] || PACK_TIERS_HOME.entree;
                const incs = PACK_INC_HOME.filter(x => p[x.key]);
                return {
                  href: `/packs/${p.id}`,
                  image: photoOf(p.pack_photos, p.image_url),
                  emptyIcon: <Package size={100} className="text-white/[0.05]" />,
                  title: p.title, translate: true,
                  badges: <>
                    <span className={`text-[11px] font-bold px-2.5 py-1 rounded-lg border ${tier.cls}`}>{tier[lang] || es(lang, tier.label)}</span>
                    {p.featured && <span className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-gold-500 text-noir-950">{t('b.featured')}</span>}
                  </>,
                  specs: incs.map(({ key, icon: Icon, label, ar, en }) => (
                    <span key={key} className="flex items-center gap-1.5 text-white/50 text-sm font-body"><Icon size={12} className="text-gold-500/60" />{({ ar, en })[lang] || label}</span>
                  )),
                  price: packPriceHome(p, lang),
                  cta: lang === 'ar' ? 'اكتشف' : lang === 'en' ? 'Discover' : es(lang, 'Découvrir'), ctaIcon: <ArrowRight size={15} />,
                };
              }} />
            ) : null}
          </div>
        </section>}

        {/* ══ STATS ══ */}
        <section ref={statsRef} className="later relative py-16 md:py-24 px-5 overflow-hidden bg-[#050505]">
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] rounded-full pointer-events-none"
               style={{ background: 'radial-gradient(circle,rgba(226,182,20,0.05) 0%,transparent 65%)' }} />
          <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-gold-500/20 to-transparent" />
          <div className="relative z-10 max-w-6xl mx-auto">
            <div className="text-center mb-16">
              <span className="section-badge mb-5 inline-block">{t('home.stats_badge')}</span>
              <h2 className="font-display text-4xl md:text-6xl font-bold text-white mt-5">
                {t('home.stats_t1')} <span className="text-gold-gradient italic">{t('home.stats_t2')}</span>
              </h2>
            </div>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-5">
              {[
                // 28/12 : exactement les voitures visibles plus haut (une voiture masquée n'est pas comptée) ; base muette = pas de chiffre inventé
                fleet.length > 0 && { val:fleet.length, suffix:'', label:t('st.veh'), desc:t('st.veh_d') },
                // 28/12 : plus de « 500+ clients » ni « 98 % » inventés par défaut. Un vrai chiffre saisi dans l'admin s'affiche ; sinon, nos engagements.
                Number(settings.stat_clients) > 0
                  ? { val:Number(settings.stat_clients), suffix:'+', label:t('st.cli'), desc:t('st.cli_d') }
                  : { val:7, suffix:'/7', label:L('Service', 'Service', 'خدمة'), desc:L('jours fériés inclus', 'public holidays included', 'حتى أيام العطل') },
                caution,   // 29/12 : vraie caution des véhicules affichés (avant : « 0€ » écrit en dur)
                Number(settings.stat_satisfaction) > 0
                  ? { val:Number(settings.stat_satisfaction), suffix:'%', label:t('st.sat'), desc:t('st.sat_d') }
                  : { val:1, suffix:' h', label:L('Confirmation', 'Confirmation', 'التأكيد'), desc:L('sur WhatsApp', 'on WhatsApp', 'على واتساب') },
              ].filter(Boolean).map((s, i) => (
                <div key={i} onMouseMove={glow} className="lux-card text-center px-3 py-7 md:py-10">
                  <div className="absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-gold-400/60 to-transparent" />
                  <div className="relative font-display font-black text-gold-gradient leading-none mb-3"
                       style={{ fontSize:'clamp(40px,6vw,76px)' }}>
                    <AnimCounter to={s.val} suffix={s.suffix}/>
                  </div>
                  <div className="relative text-white font-semibold text-sm md:text-base font-body mb-1">{s.label}</div>
                  <div className="relative text-white/35 text-xs md:text-sm font-body">{s.desc}</div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ══ REVIEWS ══ */}
        {reviews?.length > 0 && (
          <section className="later py-16 md:py-24 px-5 relative overflow-hidden bg-[#080808]">
            <div className="absolute top-1/2 start-1/4 w-[400px] h-[400px] -translate-y-1/2 rounded-full pointer-events-none"
                 style={{ background:'radial-gradient(circle,rgba(226,182,20,0.04) 0%,transparent 70%)' }} />
            <div className="relative z-10 max-w-7xl mx-auto">
              <div className="text-center mb-14">
                <span className="section-badge mb-5 inline-block">{t('home.rev_badge')}</span>
                <h2 className="font-display text-4xl md:text-5xl font-bold text-white mt-4">
                  {t('home.rev_t1')} <span className="text-gold-gradient italic">{t('home.rev_t2')}</span>
                </h2>
                <div className="flex items-center justify-center gap-3 mt-5">
                  <div className="flex gap-0.5">
                    {Array.from({length:5}).map((_,i)=>(
                      <Star key={i} size={14} className={i < Math.round(avgRating) ? 'text-gold-500 fill-gold-500':'text-white/15'} />
                    ))}
                  </div>
                  <span className="text-white/35 text-sm font-body">{reviewStats?.count > 0 ? reviewStats.avg.toFixed(1) : avgRating}{t("rv.outof")} · {reviewStats?.count > 0 ? reviewStats.count : reviews.length} {t("rv.word")}</span>
                </div>
              </div>

              {/* Téléphone : défilement au doigt (6 avis) · tablette : 2×2 · PC : 3 colonnes */}
              <div className="snap-row md:mx-0 md:px-0 md:pb-0 md:grid md:grid-cols-2 lg:grid-cols-3 md:gap-5 md:overflow-visible">
                {byLang(reviews, lang).slice(0,6).map((review,i) => (
                  <div key={review.id} onMouseMove={glow}
                    className={`lux-card w-[85%] sm:w-[60%] md:w-auto p-6 md:p-7 ${i >= 4 ? 'md:hidden' : i === 3 ? 'lg:hidden' : ''}`}>
                    <Quote size={34} className="absolute top-5 end-5 text-gold-500/15 fill-gold-500/10" />
                    <div className="flex gap-0.5 mb-4">
                      {Array.from({length:5}).map((_,j)=>(
                        <Star key={j} size={12} className={j < review.rating ? 'text-gold-500 fill-gold-500':'text-white/10'} />
                      ))}
                    </div>
                    <p dir="auto" className="relative text-white/70 text-[15px] leading-relaxed mb-5 font-body">“<T>{review.comment}</T>”</p>
                    <div className="flex items-center gap-3 pt-4 border-t border-white/[0.06]">
                      <div className="w-9 h-9 bg-gradient-to-br from-gold-500/25 to-gold-700/15 border border-gold-500/20 rounded-full flex items-center justify-center flex-shrink-0">
                        <span className="text-gold-400 font-bold text-sm">{review.client_name?.[0]?.toUpperCase()}</span>
                      </div>
                      <div className="min-w-0">
                        <p dir="auto" className="text-white font-medium text-sm font-body truncate">{review.client_name}</p>
                        {review.verified && <p className="text-gold-500/60 text-[11px] flex items-center gap-1"><Check size={10} />{L('Client vérifié', 'Verified client', 'عميل موثق')}</p>}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              <GoogleReviews initial={google} max={3} className="mt-12" />
              <div className="text-center mt-10">
                <Link prefetch={false} href="/reviews" className="btn-ghost text-sm text-white/35 hover:text-white font-body">
                  {t('home.rev_all')} <ArrowRight size={13} />
                </Link>
              </div>
            </div>
          </section>
        )}

        {/* ══ CTA ══ */}
        <section className="later relative py-20 md:py-28 px-5 overflow-hidden bg-[#080808]">
          <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-gold-500/20 to-transparent" />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[900px] h-[600px] rounded-full pointer-events-none"
               style={{ background:'radial-gradient(circle,rgba(226,182,20,0.07) 0%,transparent 65%)' }} />
          <div className="relative z-10 max-w-5xl mx-auto text-center gold-frame rounded-[32px] overflow-hidden px-5 py-14 md:px-12 md:py-20">
            <img src={settings.hero_media_url && !/\.(mp4|webm|mov|m4v)(\?|$)/i.test(settings.hero_media_url) ? settings.hero_media_url : '/hero-home.jpg'} alt="" loading="lazy"
              className="absolute inset-0 w-full h-full object-cover opacity-[0.18]" />
            <div className="absolute inset-0 bg-gradient-to-b from-[#0b0b0b]/70 via-[#0b0b0b]/80 to-[#0b0b0b]" />
            <div className="relative">
              <div className="w-20 h-20 bg-gold-500/[0.08] border border-gold-500/20 rounded-2xl flex items-center justify-center mx-auto mb-10" style={{ animation: 'float 3.5s ease-in-out infinite' }}>
                <Sparkles size={32} className="text-gold-400" />
              </div>
              <h2 className="font-display text-4xl md:text-7xl font-bold text-white mb-6 leading-[0.9]">
                {t('home.cta_t1')}<br /><span className="text-gold-gradient italic">{t('home.cta_t2')}</span>
              </h2>
              <p className="text-white/55 text-base md:text-xl mb-10 md:mb-12 font-body leading-relaxed max-w-2xl mx-auto">
                {t('home.cta_sub')}
              </p>
              <div className="flex flex-wrap gap-3 justify-center">
                <span className="pulse-gold"><Link prefetch={false} href="/contact" className="btn-gold text-base md:text-lg px-9 md:px-12 py-4 md:py-5">
                  <MessageCircle size={18} />{t('nav.contact')}
                </Link></span>
                <Link href="/reservation" prefetch={false} className="btn-outline text-base md:text-lg px-7 md:px-10 py-4 md:py-5">
                  <CalendarCheck size={17} />{t('nav.book')}
                </Link>
              </div>
            </div>
          </div>
        </section>

        <Cities className="pb-24" />

        {/* ══ FOOTER PREMIUM ══ */}
        <Footer />
      </div>
    </>
  );
}

export async function getStaticProps() {
  try {
    const { data: cars }    = await supabase.from('cars').select(PUBLIC_CAR).order('resale_price');
    const { data: reviews } = await supabase.from('reviews').select('id, client_name, rating, comment, approved, verified, created_at').eq('approved', true).order('created_at', { ascending: false }).limit(24);
    // Stats avis réelles (toutes les notes approuvées) pour le schema AggregateRating
    let reviewStats = { count: 0, avg: 5 };
    try {
      const { data: allR } = await supabase.from('reviews').select('rating').eq('approved', true);
      if (allR && allR.length) reviewStats = { count: allR.length, avg: Math.round((allR.reduce((s, r) => s + (r.rating || 5), 0) / allR.length) * 10) / 10 };
    } catch {}
    let vehiclesSale = [], properties = [], packs = [];
    try { const r = await supabase.from('vehicles_for_sale').select(`${PUBLIC_SALE}, vehicle_sale_photos(url, position)`).order('featured', { ascending: false }).order('created_at', { ascending: false }); vehiclesSale = r.data || []; } catch {}
    try { const r = await supabase.from('properties').select(`${PUBLIC_PROP}, property_photos(url, position)`).order('featured', { ascending: false }).order('created_at', { ascending: false }); properties = r.data || []; } catch {}
    try { const r = await supabase.from('packs').select('*, pack_photos(url, position), car:cars(available), property:properties(status)').order('featured', { ascending: false }).order('position', { ascending: true }); packs = r.data || []; } catch {}
    const [rules, google] = await Promise.all([getRules(), googleReviews()]);
    return { props: { google, fete: feteProche(), ...(rules.agencies ? { rules } : {}), cars: visibleCars(cars||[], rules), reviews: reviews||[], vehiclesSale, properties, packs, reviewStats }, revalidate: 10 };
  } catch (err) {
    console.error('Error fetching home data:', err);
    return { props: { cars: [], reviews: [], vehiclesSale: [], properties: [], packs: [], reviewStats: { count: 0, avg: 5 } }, revalidate: 10 };
  }
}
