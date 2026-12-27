import AltPrice from '../components/AltPrice';
import { es } from '../lib/es';
import Head from 'next/head';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import {
  Building2, MapPin, Maximize, BedDouble, Bath, Search, X, ArrowRight,
  Star, MessageCircle, Home, Key, TrendingUp, Megaphone, Briefcase, Calculator, Heart, Check, CalendarDays,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import { supabase } from '../lib/db';
import { useLang, plural } from '../lib/i18n';
import { useTranslated } from '../lib/autoTranslate';
import { useSettings, waNumber } from '../lib/settings';
import { useFavorites } from '../lib/favorites';
import { thumb } from '../lib/img';
import { addDays, clashOf, isRental, todayDz } from '../lib/stay';
import { PUBLIC_PROP, key, statusOf, isOpen, isGone, rankOpen, coverOf, typeKey, typeLabel, cityLabel, money } from '../lib/listing';

const STATUS_BADGE = {
  disponible:  { label: '● Disponible', cls: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/25' },
  loue:        { label: 'Loué',         cls: 'bg-amber-500/15 text-amber-400 border-amber-500/20' },
  vendu:       { label: 'Vendu',        cls: 'bg-red-500/15 text-red-400 border-red-500/20' },
  reserve:     { label: 'Réservé',      cls: 'bg-amber-500/15 text-amber-400 border-amber-500/20' },
  coming_soon: { label: 'Bientôt',      cls: 'bg-gold-500/15 text-gold-300 border-gold-500/25' },
};

// Aucun bien publié → « Je cherche un bien » (louer/acheter, type, quartier, budget → WhatsApp pré-rempli)
// + encart propriétaires. PC : 7/5 colonnes ; tablette/téléphone : empilés.
function ImmoFinder({ lang, whatsapp }) {
  const L = (fr, ar, en) => (lang === 'ar' ? ar : lang === 'en' ? en : es(lang, fr));
  const [txn, setTxn] = useState('louer');
  const [type, setType] = useState('appartement');
  const [area, setArea] = useState('');
  const [budget, setBudget] = useState('');
  const TXN = [['louer', L('Louer', 'كراء', 'Rent')], ['acheter', L('Acheter', 'شراء', 'Buy')]];
  const TYPES = [['appartement', L('Appartement', 'شقة', 'Apartment'), Building2], ['villa', L('Villa / maison', 'فيلا / منزل', 'Villa / house'), Home], ['local', L('Local pro', 'محل مهني', 'Commercial'), Briefcase]];
  const typeLbl = (TYPES.find((x) => x[0] === type) || [])[1] || '';
  const txnLbl = (TXN.find((x) => x[0] === txn) || [])[1] || '';
  const msg = L(
    `Bonjour Fik Conciergerie, je cherche à ${txnLbl.toLowerCase()} : ${typeLbl.toLowerCase()} à Oran${area ? ` (${area})` : ''}${budget ? `, budget ${budget}` : ''}. Avez-vous quelque chose ?`,
    `مرحبا فيك كونسيرجري، أبحث عن ${txnLbl}: ${typeLbl} في وهران${area ? ` (${area})` : ''}${budget ? `، الميزانية ${budget}` : ''}. هل لديكم شيء؟`,
    `Hello Fik Conciergerie, I'm looking to ${txnLbl.toLowerCase()}: ${typeLbl.toLowerCase()} in Oran${area ? ` (${area})` : ''}${budget ? `, budget ${budget}` : ''}. Do you have anything?`,
  );
  return (
    <div className="grid lg:grid-cols-12 gap-5 lg:gap-8 items-stretch">
      <div className="lg:col-span-7 gold-frame rounded-3xl p-6 md:p-9">
        <div className="text-gold-400 text-[11px] font-semibold uppercase tracking-[0.25em] mb-3">{L('Recherche sur mesure', 'بحث مخصّص', 'Tailored search')}</div>
        <h2 className="font-display text-3xl md:text-4xl font-bold text-white mb-2">{L('Je cherche ', 'أبحث عن ', "I'm looking for ")}<span className="text-gold-gradient">{L('un bien', 'عقار', 'a property')}</span></h2>
        <p className="text-white/50 text-sm md:text-base mb-7">{L('Sélection sur demande : dites-nous ce que vous cherchez, on vous envoie des biens vérifiés à Oran.', 'اختيار حسب الطلب: أخبرنا بما تبحث عنه ونرسل لك عقارات موثوقة في وهران.', 'Hand-picked on request: tell us what you need, we send you verified properties in Oran.')}</p>
        {/* Louer / Acheter */}
        <div className="inline-flex p-1 rounded-full bg-white/[0.04] border border-white/[0.08] mb-5">
          {TXN.map(([k, lbl]) => (
            <button key={k} type="button" onClick={() => setTxn(k)} className={`px-6 py-2 rounded-full text-sm font-semibold transition-all ${txn === k ? 'bg-gold-500 text-noir-950' : 'text-white/55 hover:text-white'}`}>{lbl}</button>
          ))}
        </div>
        {/* Type de bien */}
        <div className="grid grid-cols-3 gap-2 md:gap-3 mb-4">
          {TYPES.map(([k, lbl, Icon]) => (
            <button key={k} type="button" onClick={() => setType(k)} aria-pressed={type === k}
              className={`rounded-2xl p-3 md:p-4 flex flex-col items-center gap-2 text-center border transition-all ${type === k ? 'border-gold-500/60 bg-gold-500/10 text-white' : 'border-white/[0.08] bg-white/[0.02] text-white/55 hover:text-white'}`}>
              <Icon size={22} className={type === k ? 'text-gold-400' : ''} />
              <span className="text-xs md:text-sm font-semibold leading-tight">{lbl}</span>
            </button>
          ))}
        </div>
        <div className="grid sm:grid-cols-2 gap-3">
          <input aria-label={L('Quartier (ex. Akid Lotfi)', 'الحي', 'Area (e.g. Akid Lotfi)')} value={area} onChange={(e) => setArea(e.target.value)} placeholder={L('Quartier (ex. Akid Lotfi)', 'الحي', 'Area (e.g. Akid Lotfi)')} className="input-dark w-full" />
          <input aria-label={L('Budget (€ ou DA)', 'الميزانية', 'Budget (€ or DA)')} value={budget} onChange={(e) => setBudget(e.target.value)} placeholder={L('Budget (€ ou DA)', 'الميزانية', 'Budget (€ or DA)')} className="input-dark w-full" />
        </div>
        <a href={`https://wa.me/${whatsapp}?text=${encodeURIComponent(msg)}`} target="_blank" rel="noopener noreferrer" className="btn-gold w-full py-4 text-sm justify-center mt-6"><Search size={16} />{L('Envoyer ma recherche', 'أرسل بحثي', 'Send my search')}</a>
      </div>
      <div className="lg:col-span-5 lux-card p-6 md:p-9 flex flex-col">
        <div className="text-gold-400 text-[11px] font-semibold uppercase tracking-[0.25em] mb-3">{L('Comment ça marche', 'كيف يعمل', 'How it works')}</div>
        <h3 className="font-display text-2xl md:text-3xl font-bold text-white mb-7">{L('Trois étapes, ', 'ثلاث خطوات، ', 'Three steps, ')}<span className="text-gold-gradient italic">{L('zéro déplacement', 'بدون تنقّل', 'no travel')}</span></h3>
        <ol className="space-y-6 flex-1">
          {[
            [L('Vous décrivez le bien', 'تصف العقار', 'You describe the property'), L('Type, quartier, budget : 30 secondes sur WhatsApp.', 'النوع، الحي، الميزانية: 30 ثانية على واتساب.', 'Type, area, budget: 30 seconds on WhatsApp.')],
            [L('On cherche et on vérifie', 'نبحث ونتحقق', 'We search and verify'), L('Photos, vidéo et emplacement réel envoyés avant toute visite.', 'صور، فيديو والموقع الحقيقي قبل أي معاينة.', 'Photos, video and real location before any viewing.')],
            [L('Visite et papiers accompagnés', 'معاينة ووثائق بمرافقة', 'Viewing & paperwork handled'), L('Sur place ou en vidéo, on vous suit jusqu’à la signature.', 'حضوريا أو بالفيديو، نرافقك حتى التوقيع.', 'In person or by video, we stay with you until signing.')],
          ].map(([h, d], i) => (
            <li key={i} className="flex gap-4">
              <span className="w-9 h-9 flex-shrink-0 rounded-full border border-gold-500/40 bg-gold-500/10 text-gold-400 font-body font-bold text-sm flex items-center justify-center">{i + 1}</span>
              <div>
                <div className="text-white font-semibold text-[15px] mb-0.5">{h}</div>
                <p className="text-white/45 text-sm leading-relaxed">{d}</p>
              </div>
            </li>
          ))}
        </ol>
        <a href="#proprietaires" className="mt-8 pt-5 border-t border-white/[0.06] inline-flex items-center gap-2 text-white/55 hover:text-gold-400 text-sm font-semibold group transition-colors"><Key size={15} className="text-gold-400" />{L('Vous êtes propriétaire ?', 'أنت مالك؟', 'Are you an owner?')} <ArrowRight size={15} className="group-hover:translate-x-1 transition-transform" /></a>
      </div>
    </div>
  );
}

function PropertyCard({ property: p, dates, free }) {
  const { t, lang } = useLang();
  const titleTr = useTranslated(p.title || '');
  const WHATSAPP = waNumber(useSettings());
  const { isFav, toggle } = useFavorites();
  const photo = coverOf(p.property_photos, p.image_url), status = statusOf(p);
  const available = isOpen(p), gone = isGone(p);
  const STB = { disponible: t('b.available'), loue: t('b.rented'), vendu: t('b.sold'), reserve: t('b.reserved'), coming_soon: t('b.soon') };
  const st = STATUS_BADGE[status] || STATUS_BADGE.disponible;
  const stLabel = STB[status] || STB.disponible;
  const isSale = !isRental(p), bookable = !isSale && available;

  const href = `/immo/${p.id}${dates && free ? `?from=${dates.from}&to=${dates.to}` : ''}`;
  const waMsg = encodeURIComponent(`${t('wa.interested_property')} ${p.title}${p.price ? ' (' + money(p.price, p.currency) + ')' : ''}. ${t('wa.more_info')}\nhttps://fikconciergerie.com/immo/${p.id}`);

  return (
    <div className="group relative bg-[#141414] border border-white/[0.06] rounded-2xl overflow-hidden hover:border-gold-500/25 hover:-translate-y-2 hover:shadow-[0_28px_60px_rgba(0,0,0,0.7)] transition-all duration-500">
      <Link href={href} className="block relative overflow-hidden" style={{ aspectRatio: '4/3' }}>
        {photo ? (
          <img src={thumb(photo, 700)} alt={p.title} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" loading="lazy" />
        ) : (
          <div className="w-full h-full bg-[#111] flex items-center justify-center"><Building2 size={36} className="text-white/[0.06]" /></div>
        )}
        <div className="absolute top-3 start-3 end-3 flex items-start justify-between gap-2">
          <div className="flex flex-col gap-1.5">
            <span className={`text-[11px] font-bold px-2.5 py-1 rounded-lg border backdrop-blur-md w-fit bg-black/70 ${isSale ? 'text-purple-300 border-purple-500/40' : 'text-blue-300 border-blue-500/40'}`}>{isSale ? t('b.forsale') : t('b.forrent')}</span>
            {p.featured && <span className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-gold-500 text-noir-950 flex items-center gap-1 w-fit"><Star size={9} className="fill-current" /> {t('b.featured')}</span>}
          </div>
          <span className={`text-[11px] font-bold px-2.5 py-1 rounded-lg border backdrop-blur-md ${st.cls} !bg-black/70`}>{stLabel}</span>
        </div>
        {!available && <div className="absolute inset-0 bg-[#0a0a0a]/55 backdrop-blur-[2px]" />}
        <button onClick={(e) => { e.preventDefault(); e.stopPropagation(); toggle(p.id, 'immo'); }}
          aria-label="Favori"
          className={`absolute bottom-3 end-3 z-20 w-9 h-9 rounded-full flex items-center justify-center border transition-all ${isFav(p.id, 'immo') ? 'bg-red-500/90 border-red-400 text-white' : 'bg-black/40 border-white/20 text-white/70 hover:text-white backdrop-blur-md'}`}>
          <Heart size={15} className={isFav(p.id, 'immo') ? 'fill-current' : ''} />
        </button>
      </Link>
      <div className="px-4 pt-4">
        <h2 className="text-white font-bold text-base leading-tight mb-1.5 line-clamp-1">{titleTr || p.title}</h2>
        <p className="flex items-center gap-1 text-white/60 text-xs mb-2"><MapPin size={11} className="text-gold-500/70" />{[typeLabel(p.type, lang), p.district, cityLabel(p.city, lang)].filter(Boolean).join(' · ')}</p>
        <div className="flex items-center gap-3 flex-wrap">
          {p.surface && <span className="flex items-center gap-1 text-white/60 text-xs"><Maximize size={11} className="text-gold-500/70" /> {p.surface} m²</span>}
          {(p.bedrooms || p.rooms) && <span className="flex items-center gap-1 text-white/60 text-xs"><BedDouble size={11} className="text-gold-500/70" /> {p.bedrooms || p.rooms}</span>}
          {p.bathrooms && <span className="flex items-center gap-1 text-white/60 text-xs"><Bath size={11} className="text-gold-500/70" /> {p.bathrooms}</span>}
        </div>
      </div>
      <div className="p-4 pt-3 mt-auto flex flex-col gap-3">
        <div>
          {p.price ? (
            <div className="flex items-baseline gap-1">
              <span className="font-body font-bold tracking-tight text-xl text-gold-400 leading-none tabular-nums" dir="ltr">{money(p.price, p.currency)}</span>
              {!isSale && <span className="text-white/60 text-[11px]">{t(p.price_type === 'jour' ? 'b.per_day' : 'b.per_month')}</span>}
            </div>
          ) : <span className="text-white/60 text-sm">{t('b.price_request')}</span>}
          <AltPrice id={p.id} amount={p.price} currency={p.currency} />
        </div>
        {free != null && <p className={`inline-flex items-center gap-1.5 text-xs font-semibold ${free ? 'text-emerald-300' : 'text-amber-300/90'}`}><CalendarDays size={13} />{free ? { en: 'Free on your dates', ar: 'متاح في تواريخكم', es: 'Libre en sus fechas' }[lang] || 'Libre à vos dates' : { en: 'Taken on your dates', ar: 'محجوز في تواريخكم', es: 'Ocupado en sus fechas' }[lang] || 'Pris à vos dates'}</p>}
        <div className={gone ? 'grid' : 'grid grid-cols-2 gap-2'}>
          <Link href={bookable ? `${href}#dates` : href} className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl text-sm font-semibold bg-white/[0.06] hover:bg-white/10 text-white/85 transition-all">{bookable ? { en: 'Dates', ar: 'التواريخ', es: 'Fechas' }[lang] || 'Dates' : { en: 'Details', ar: 'التفاصيل', es: 'Ver' }[lang] || 'Voir'} <ArrowRight size={14} /></Link>
          {!gone && <a href={`https://wa.me/${WHATSAPP}?text=${waMsg}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center justify-center px-3 py-2.5 rounded-xl text-sm font-bold bg-gold-500 text-noir-950 hover:bg-gold-400 shadow-[0_4px_16px_rgba(226,182,20,0.3)] transition-all">WhatsApp</a>}
        </div>
      </div>
    </div>
  );
}

const OWNER_OFFERS = [
  { icon: Home,       tk: 'immo.o1_t', dk: 'immo.o1_d' },
  { icon: Megaphone,  tk: 'immo.o2_t', dk: 'immo.o2_d' },
  { icon: Briefcase,  tk: 'immo.o3_t', dk: 'immo.o3_d' },
  { icon: Calculator, tk: 'immo.o4_t', dk: 'immo.o4_d' },
];

export default function ImmoPage({ properties }) {
  const WHATSAPP = waNumber(useSettings());
  const { t, lang } = useLang();
  const [search, setSearch]   = useState('');
  const [txn, setTxn]         = useState('Tous');   // Tous | location | vente
  const [type, setType]       = useState('Tous');
  const [city, setCity]       = useState('Toutes');
  const [priceMin, setPriceMin] = useState('');
  const [priceMax, setPriceMax] = useState('');
  const [sort, setSort]       = useState('recent'); // recent | price_asc | price_desc
  const [stay, setStay] = useState({ from: '', to: '' });
  const [busy, setBusy] = useState(null);   // null = pas encore lu : on ne dit rien plutôt que « libre » au hasard
  const dates = stay.from && stay.to > stay.from ? stay : null, rentals = (properties || []).some((p) => isRental(p) && isOpen(p));
  useEffect(() => { if (!dates) return undefined; let on = true; fetch('/api/immo-busy').then((r) => (r.ok ? r.json() : null)).then((b) => { if (on) setBusy(b); }).catch(() => { if (on) setBusy(null); }); return () => { on = false; }; }, [stay.from, stay.to]);   // eslint-disable-line react-hooks/exhaustive-deps
  const freeOf = (p) => (!dates || !busy || !isRental(p) || !isOpen(p) ? null : !clashOf(busy[p.id], dates.from, dates.to));
  const pickDate = (k) => (e) => { const n = { ...stay, [k]: e.target.value }; if (n.from && !(n.to > n.from)) n.to = k === 'from' ? addDays(n.from, 7) : ''; setStay(n); };
  const hasListings = properties && properties.length > 0;

  const types  = ['Tous', ...Array.from(new Set((properties || []).map(p => typeKey(p.type)).filter(Boolean)))];
  const cities = ['Toutes', ...Array.from(new Set((properties || []).map(p => key(p.city)).filter(Boolean)))];

  const filtered = (properties || []).filter(p => {
    const txt = key([p.title, p.city, p.district, p.type, p.address].filter(Boolean).join(' '));
    const matchSearch = key(search).split(/\s+/).every((w) => txt.includes(w));
    const matchTxn = txn === 'Tous' || (p.transaction || 'location') === txn;
    const matchType = type === 'Tous' || typeKey(p.type) === type;
    const matchCity = city === 'Toutes' || key(p.city) === city;
    const pr = Number(p.price) || 0;
    const matchMin = !priceMin || pr >= Number(priceMin);
    const matchMax = !priceMax || (pr > 0 && pr <= Number(priceMax));
    return matchSearch && matchTxn && matchType && matchCity && matchMin && matchMax;
  }).sort((a, b) => {
    const g = rankOpen(a, b) || Number(freeOf(a) === false) - Number(freeOf(b) === false); if (g) return g;   // pris aux dates demandées, loués / vendus : toujours à la fin
    if (sort === 'recent' && !!a.featured !== !!b.featured) return a.featured ? -1 : 1;
    if (sort === 'price_asc')  return (Number(a.price) || Infinity) - (Number(b.price) || Infinity);
    if (sort === 'price_desc') return (Number(b.price) || 0) - (Number(a.price) || 0);
    return new Date(b.created_at || 0) - new Date(a.created_at || 0);
  });

  const estimateMsg = encodeURIComponent({ ar: 'مرحباً، أريد تقديراً مجانياً لعقاري (كراء أو بيع). التفاصيل: (النوع، المساحة، الحي).', en: 'Hello, I would like a free valuation of my property (rental or sale). Details: (type, size, area).', es: 'Hola, quiero una valoración gratuita de mi inmueble (alquiler o venta). Detalles: (tipo, superficie, barrio).' }[lang] || "Bonjour, je souhaite une estimation gratuite de mon bien (location ou vente). Voici les détails : (type, surface, quartier).");

  return (
    <>
      <Head>
        <title>{{ en: "Real estate — Rentals & sales in Oran — Fik Conciergerie", ar: "عقارات للكراء والبيع في وهران — فيك كونسيرجري", es: "Inmuebles en alquiler y venta en Orán — Fik Conciergerie" }[lang] || "Immobilier — Location & Vente à Oran — Fik Conciergerie"}</title>
        <meta name="description" content={{ en: "Properties to rent and buy in Oran: apartments, villas, commercial premises. Owners: entrust us with your property.", ar: "عقارات للكراء والبيع في وهران: شقق، فيلات ومحلات. أيها الملاك، سلّمونا عقاراتكم.", es: "Inmuebles en alquiler y venta en Orán: pisos, villas y locales. Propietarios: confíennos su inmueble." }[lang] || "Biens immobiliers à louer et à vendre à Oran. Appartements, villas, locaux. Propriétaires : confiez-nous votre bien."} />
      </Head>

      <div className="grain min-h-screen bg-[#0a0a0a]">
        <Navbar />

        {/* Hero */}
        <div className="relative pt-36 pb-20 md:pb-24 px-5 overflow-hidden">
          <img src="/hero-home.jpg" alt="" aria-hidden="true" className="absolute inset-0 w-full h-full object-cover object-[50%_30%] opacity-35" />
          <div className="absolute inset-0 bg-gradient-to-b from-[#0a0a0a]/70 via-[#0a0a0a]/75 to-[#0a0a0a]" />
          <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-gold-500/25 to-transparent" />
          <div className="absolute top-20 end-1/3 w-72 h-72 bg-gold-500/[0.05] rounded-full blur-[100px] pointer-events-none" />
          <div className="relative max-w-7xl mx-auto text-center">
            <div className="section-badge mb-6"><Building2 size={11} /> {t('immo.badge')}</div>
            <h1 className="font-display text-5xl md:text-7xl font-bold text-white leading-none mb-5">{t('immo.title1')} <span className="text-gold-gradient italic">{t('immo.title2')}</span></h1>
            <p className="text-white/65 max-w-lg mx-auto text-base md:text-lg leading-relaxed">{t('immo.subtitle')}</p>
            <div className="mt-8 flex flex-wrap justify-center gap-2">
              {[
                [lang === 'ar' ? 'عقارات موثوقة' : lang === 'en' ? 'Verified properties' : es(lang, 'Biens vérifiés')],
                [lang === 'ar' ? 'معاينة بالفيديو' : lang === 'en' ? 'Video viewing' : es(lang, 'Visite vidéo à distance')],
                [lang === 'ar' ? 'مرافقة في الوثائق' : lang === 'en' ? 'Paperwork handled' : es(lang, 'Papiers accompagnés')],
                [lang === 'ar' ? 'تقدير مجاني' : lang === 'en' ? 'Free valuation' : es(lang, 'Estimation gratuite')],
              ].map(([x]) => (
                <span key={x} className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-white/[0.12] bg-black/30 backdrop-blur-md text-white/75 text-xs md:text-sm"><Check size={13} className="text-gold-400" />{x}</span>
              ))}
            </div>
          </div>
        </div>

        <div className="pb-28 px-5">
          <div className="max-w-7xl mx-auto">

            {hasListings ? (
              <>
                {/* Filters */}
                <div className="bg-[#111]/80 backdrop-blur-xl border border-white/[0.07] rounded-2xl p-5 mb-8 space-y-4">
                  <div className="relative">
                    <Search size={14} className="absolute start-4 top-1/2 -translate-y-1/2 text-white/25" />
                    <input aria-label={t('common.search')} value={search} onChange={e => setSearch(e.target.value)} placeholder={t('common.search')} className="w-full bg-white/[0.04] border border-white/[0.07] focus:border-gold-500/40 rounded-xl ps-10 pe-4 py-3 text-white text-base sm:text-sm placeholder-white/25 outline-none transition-colors" />
                    {search && <button onClick={() => setSearch('')} className="absolute end-3 top-1/2 -translate-y-1/2 text-white/30 hover:text-white"><X size={13} /></button>}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {[{ k: 'Tous', l: t('immo.f_all') }, { k: 'location', l: t('immo.f_rent') }, { k: 'vente', l: t('immo.f_sale') }].map(f => (
                      <button key={f.k} onClick={() => setTxn(f.k)} className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all ${txn === f.k ? 'bg-gold-500 text-noir-950' : 'bg-white/[0.04] border border-white/[0.07] text-white/40 hover:text-white/70'}`}>{f.l}</button>
                    ))}
                    <div className="w-px bg-white/[0.08] mx-1" />
                    {types.map(ty => (
                      <button key={ty} onClick={() => setType(ty)} className={`px-4 py-2 rounded-xl text-sm font-semibold capitalize transition-all ${type === ty ? 'bg-white/[0.12] text-white border border-white/15' : 'bg-white/[0.04] border border-white/[0.07] text-white/40 hover:text-white/70'}`}>{ty === 'Tous' ? t('immo.f_all') : typeLabel(ty, lang)}</button>
                    ))}
                  </div>
                  {/* Dates du séjour (location) */}
                  {rentals && txn !== 'vente' && (
                    <div className="flex flex-wrap items-end gap-3">
                      {[['from', { en: 'Arrival', ar: 'الوصول', es: 'Llegada' }[lang] || 'Arrivée', todayDz()], ['to', { en: 'Departure', ar: 'المغادرة', es: 'Salida' }[lang] || 'Départ', stay.from ? addDays(stay.from, 1) : addDays(todayDz(), 1)]].map(([k, l, min]) => (
                        <label key={k} className="flex-1 min-w-[140px] sm:max-w-[200px]">
                          <span className="block text-white/60 text-xs mb-1.5">{l}</span>
                          <input type="date" value={stay[k]} min={min} onChange={pickDate(k)} className="block w-full min-w-0 h-11 px-3 rounded-xl bg-white/[0.04] border border-white/[0.1] focus:border-gold-500/50 outline-none text-white text-base sm:text-sm" style={{ colorScheme: 'dark', WebkitAppearance: 'none' }} />
                        </label>
                      ))}
                      <p className="text-white/50 text-xs pb-3 basis-full sm:basis-auto">{{ en: 'Enter your dates to see what is free.', ar: 'أدخلوا تواريخكم لمعرفة المتاح.', es: 'Ponga sus fechas para ver lo que está libre.' }[lang] || 'Mettez vos dates pour voir ce qui est libre.'}</p>
                    </div>
                  )}
                  {/* Ville + prix + tri */}
                  <div className="flex flex-wrap gap-2 items-center">
                    <select aria-label={t('d.city')} value={city} onChange={e => setCity(e.target.value)} className="bg-white/[0.04] border border-white/[0.07] focus:border-gold-500/40 rounded-xl px-3 py-2.5 text-white/80 text-base sm:text-sm outline-none capitalize">
                      {cities.map(c => <option key={c} value={c} className="bg-[#111]">{c === 'Toutes' ? t('common.all_cities') : cityLabel(c, lang)}</option>)}
                    </select>
                    <input aria-label={t('common.price_min')} value={priceMin} onChange={e => setPriceMin(e.target.value)} type="number" inputMode="numeric" placeholder={t('common.price_min')} className="w-28 bg-white/[0.04] border border-white/[0.07] focus:border-gold-500/40 rounded-xl px-3 py-2.5 text-white text-base sm:text-sm placeholder-white/25 outline-none" />
                    <input aria-label={t('common.price_max')} value={priceMax} onChange={e => setPriceMax(e.target.value)} type="number" inputMode="numeric" placeholder={t('common.price_max')} className="w-28 bg-white/[0.04] border border-white/[0.07] focus:border-gold-500/40 rounded-xl px-3 py-2.5 text-white text-base sm:text-sm placeholder-white/25 outline-none" />
                    <select aria-label={{ ar: 'الترتيب', en: 'Sort', es: 'Ordenar' }[lang] || 'Trier'} value={sort} onChange={e => setSort(e.target.value)} className="bg-white/[0.04] border border-white/[0.07] focus:border-gold-500/40 rounded-xl px-3 py-2.5 text-white/80 text-base sm:text-sm outline-none ms-auto">
                      <option value="recent" className="bg-[#111]">{t('common.sort_recent')}</option>
                      <option value="price_asc" className="bg-[#111]">{t('common.sort_price_asc')}</option>
                      <option value="price_desc" className="bg-[#111]">{t('common.sort_price_desc')}</option>
                    </select>
                    {(search || txn !== 'Tous' || type !== 'Tous' || city !== 'Toutes' || priceMin || priceMax || stay.from) && (
                      <button onClick={() => { setSearch(''); setTxn('Tous'); setType('Tous'); setCity('Toutes'); setPriceMin(''); setPriceMax(''); setStay({ from: '', to: '' }); }} className="text-white/40 hover:text-white text-xs px-3 py-2.5 border border-white/[0.07] rounded-xl">{t('common.reset_short')}</button>
                    )}
                  </div>
                </div>

                <p className="text-white/25 text-xs font-semibold uppercase tracking-widest mb-6">{filtered.length} {plural(filtered.length, t('immo.count'))}</p>

                {filtered.length === 0 ? (
                  <div className="text-center py-24"><Search size={22} className="text-white/15 mx-auto mb-4" /><p className="text-white/35">{t('immo.none')}</p></div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
                    {filtered.map(p => <PropertyCard key={p.id} property={p} dates={dates} free={freeOf(p)} />)}
                  </div>
                )}
              </>
            ) : (
              <ImmoFinder lang={lang} whatsapp={WHATSAPP} />
            )}

            {/* ── ESPACE PROPRIÉTAIRES ── */}
            <section id="proprietaires" className="mt-20 lg:mt-28 pt-16 border-t border-white/[0.06] scroll-mt-24">
              <div className="text-center mb-12">
                <div className="section-badge mb-5"><Key size={11} /> {t('immo.owners_badge')}</div>
                <h2 className="font-display text-3xl md:text-5xl font-bold text-white mb-3">{t('immo.owners_title1')} <span className="text-gold-gradient italic">{t('immo.owners_title2')}</span></h2>
                <p className="text-white/50 max-w-xl mx-auto">{t('immo.owners_desc')}</p>
              </div>

              <div className="snap-row md:grid md:grid-cols-2 lg:grid-cols-4 md:gap-4 md:overflow-visible md:mx-0 md:px-0 mb-10">
                {OWNER_OFFERS.map((o, i) => (
                  <div key={i} className="lux-card w-[78%] sm:w-[55%] md:w-auto p-6 lg:p-7 group">
                    <div className="flex items-start justify-between mb-6">
                      <div className="w-12 h-12 bg-gold-500/10 border border-gold-500/20 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform"><o.icon size={20} className="text-gold-400" /></div>
                      <span className="num-outline font-display text-5xl font-black leading-none">0{i + 1}</span>
                    </div>
                    <h3 className="font-display text-white font-bold text-lg mb-2">{t(o.tk)}</h3>
                    <p className="text-white/40 text-sm leading-relaxed">{t(o.dk)}</p>
                  </div>
                ))}
              </div>

              <div className="gold-frame rounded-3xl p-7 md:p-10 flex flex-col lg:flex-row lg:items-center gap-6 lg:gap-10 text-center lg:text-left">
                <div className="w-16 h-16 rounded-2xl bg-gold-500/10 border border-gold-500/25 flex items-center justify-center mx-auto lg:mx-0 flex-shrink-0"><TrendingUp size={28} className="text-gold-400" /></div>
                <div className="flex-1">
                  <h3 className="font-display text-white font-bold text-2xl md:text-3xl mb-2">{t('immo.estimate_title')}</h3>
                  <p className="text-white/50 text-sm md:text-base max-w-xl mx-auto lg:mx-0">{t('immo.estimate_desc')}</p>
                </div>
                <div className="flex flex-col sm:flex-row gap-3 justify-center flex-shrink-0">
                  <a href="/proprietaires" className="btn-gold px-7 py-3.5 text-sm justify-center"><Briefcase size={15} /> {t('immo.propose')}</a>
                  <a href={`https://wa.me/${WHATSAPP}?text=${estimateMsg}`} target="_blank" rel="noopener noreferrer" className="btn-outline px-7 py-3.5 text-sm justify-center"><Calculator size={15} /> {t('immo.estimate')}</a>
                </div>
              </div>
            </section>
          </div>
        </div>
        <Footer />
      </div>
    </>
  );
}

export async function getStaticProps() {
  try {
    if (!supabase) return { props: { properties: [] }, revalidate: 30 };
    const { data, error } = await supabase.from('properties')
      .select(`${PUBLIC_PROP}, property_photos(url, position)`)
      .order('featured', { ascending: false })
      .order('created_at', { ascending: false });
    if (error) throw error;
    return { props: { properties: data || [] }, revalidate: 30 };
  } catch (e) {
    // Base en panne : on garde la dernière bonne page au lieu d'afficher « aucun bien »
    if (process.env.NEXT_PHASE !== 'phase-production-build') throw e;
    return { props: { properties: [] }, revalidate: 30 };
  }
}
