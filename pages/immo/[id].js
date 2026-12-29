import AltPrice from '../../components/AltPrice';
import { es } from '../../lib/es';
import Head from 'next/head';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import Equipment from '../../components/Equipment';
import { supabase } from '../../lib/db';
import { MapPin, Maximize, BedDouble, Bath, Building2, ArrowLeft, MessageCircle, ChevronLeft, ChevronRight, Home, Layers, Wallet, KeyRound, CalendarClock } from 'lucide-react';
import Navbar from '../../components/Navbar';
import Footer from '../../components/Footer';
import Lightbox from '../../components/Lightbox';
import ShareButtons from '../../components/ShareButtons';
import FavButton from '../../components/FavButton';
import LeadCapture from '../../components/LeadCapture';
import StartDossier from '../../components/StartDossier';
import { useLang } from '../../lib/i18n';
import { useTranslated } from '../../lib/autoTranslate';
import { useSettings, waNumber } from '../../lib/settings';
import { thumb } from '../../lib/img';
import { PUBLIC_PROP, statusOf, isOpen, isGone, photosOf, coverOf, isVideo, typeKey, typeLabel, cityLabel, floorLabel, money, similar, key } from '../../lib/listing';
import StayBooking, { stayTx } from '../../components/StayBooking';
import { isRental } from '../../lib/stay';
import SimilarListings from '../../components/SimilarListings';
import { trackPageView } from '../../lib/tracker';

const supabaseClient = supabase;

const STATUS_BADGE = {
  disponible:  { cls: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/20' },
  loue:        { cls: 'bg-amber-500/15 text-amber-400 border-amber-500/20' },
  vendu:       { cls: 'bg-red-500/15 text-red-400 border-red-500/20' },
  reserve:     { cls: 'bg-amber-500/15 text-amber-400 border-amber-500/20' },
  coming_soon: { cls: 'bg-blue-500/15 text-blue-400 border-blue-500/20' },
};

export default function PropertyDetail({ property, photos, others }) {
  const { t, lang } = useLang();
  const descTr = useTranslated(property?.description || ''), titleTr = useTranslated(property?.title || ''), condTr = useTranslated(property?.conditions || ''), durTr = useTranslated(property?.min_duration || '');
  const WHATSAPP = waNumber(useSettings());
  const [active, setActive] = useState(0);
  const [lb, setLb] = useState(false);
  const STB = { disponible: t('b.available'), loue: t('b.rented'), vendu: t('b.sold'), reserve: t('b.reserved'), coming_soon: t('b.soon') };

  useEffect(() => { if (property?.id) { trackPageView(`/immo/${property.id}`, null); setActive(0); } }, [property?.id]);

  if (!property) return (
    <>
      <div className="grain min-h-screen bg-[#0e0e0e]"><Navbar />
        <div className="flex items-center justify-center min-h-screen text-center px-5">
          <div><Building2 size={48} className="text-white/10 mx-auto mb-4" />
            <p className="text-white/50 mb-4">{t('d.notfound')}</p>
            <Link href="/immo" className="text-gold-400 hover:text-gold-300 text-sm">← {t('d.back_immo')}</Link>
          </div>
        </div>
      </div>
    </>
  );

  const isSale = !isRental(property);
  const status = statusOf(property), available = isOpen(property), gone = isGone(property), bookable = !isSale && available, title = titleTr || property.title;
  const st = STATUS_BADGE[status] || STATUS_BADGE.disponible;
  const stLabel = STB[status] || STB.disponible;
  const perTxt = t(property.price_type === 'jour' ? 'b.per_day' : 'b.per_month');
  const amount = property.price ? money(property.price, property.currency) : '';
  const priceTxt = amount ? `${amount}${isSale ? '' : ` ${perTxt}`}` : t('b.price_request');
  const L = (fr, ar, en, esT) => ({ ar, en, es: esT }[lang] || fr);
  const place = [property.district, cityLabel(property.city, lang)].filter(Boolean).join(', '), pageUrl = `https://fikconciergerie.com/immo/${property.id}`;

  const whatsappMsg = lang === 'ar'
    ? `مرحباً Fik Conciergerie،\n\nأنا مهتم بالعقار:\n*${property.title}*\n${property.price ? `السعر: ${priceTxt}` : 'السعر عند الطلب'}\n\nيرجى التواصل معي.`
    : lang === 'en'
    ? `Hello Fik Conciergerie,\n\nI'm interested in this property:\n*${property.title}*\n${property.price ? `Price: ${priceTxt}` : 'Price on request'}\n\nPlease contact me.`
    : es(lang, `Bonjour Fik Conciergerie,\n\nJe suis intéressé(e) par le bien :\n*${property.title}*\n${property.price ? `Prix : ${priceTxt}` : 'Prix sur demande'}\n\nMerci de me contacter.`);
  const whatsappUrl = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(`${whatsappMsg}\n${pageUrl}`)}`;

  const specs = [
    property.surface && { icon: Maximize, label: t('d.surface'), value: `${property.surface} m²` },
    (property.bedrooms || property.rooms) && { icon: BedDouble, label: property.bedrooms ? t('d.bedrooms') : t('d.rooms'), value: property.bedrooms || property.rooms },
    property.bathrooms && { icon: Bath, label: t('d.bathrooms'), value: property.bathrooms },
    property.floor != null && property.floor !== '' && { icon: Layers, label: t('d.floor'), value: floorLabel(property.floor, lang) },
    property.type    && { icon: Building2, label: t('d.type'),    value: typeLabel(property.type, lang) },
    property.city    && { icon: MapPin,    label: t('d.city'),   value: cityLabel(property.city, lang) },
    !isSale && property.deposit && { icon: KeyRound, label: t('d.deposit'), value: money(property.deposit, property.currency) },
    !isSale && property.min_duration && { icon: CalendarClock, label: t('d.duration'), value: durTr || property.min_duration },
    !isSale && (property.charges_included || property.charges_amount) && { icon: Wallet, label: t('d.charges'), value: property.charges_included ? t('d.charges_inc') : money(property.charges_amount, property.currency) },
  ].filter(Boolean);

  const allPhotos = photos || [], cover = allPhotos.find((u) => !isVideo(u)) || null;
  const kindTxt = isSale ? L('À vendre', 'للبيع', 'For sale', 'En venta') : L('À louer', 'للكراء', 'For rent', 'En alquiler');

  return (
    <>
      <Head>
        <title>{`${title} — ${kindTxt} | Fik Conciergerie`}</title>
        <meta name="description" content={`${title} · ${kindTxt} · ${place}. ${priceTxt}${property.surface ? ` · ${property.surface} m²` : ''}. Fik Conciergerie.`} />
        {cover && <meta property="og:image" key="og-image" content={cover} />}
        {cover && <meta name="twitter:image" key="tw-image" content={cover} />}
        {bookable && <style>{'@media(max-width:767px){.fab-wa{display:none}}'}</style>}
        <meta property="og:title" key="og-title" content={`${title} — ${kindTxt} · ${cityLabel(property.city, lang)}`} />
        <meta property="og:description" key="og-desc" content={`${priceTxt} · Fik Conciergerie Oran`} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'Product',
          name: property.title,
          description: property.description || `${property.type || 'Bien'} ${isSale ? 'à vendre' : 'à louer'} à ${[property.district, property.city].filter(Boolean).join(', ')}.`,
          ...(cover ? { image: allPhotos.filter((u) => !isVideo(u)).slice(0, 6) } : {}),
          category: isSale ? 'Immobilier à vendre' : 'Immobilier à louer',
          brand: { '@type': 'Brand', name: 'Fik Conciergerie' },
          ...(property.price ? { offers: {
            '@type': 'Offer',
            price: Number(property.price),
            priceCurrency: property.currency === 'EUR' ? 'EUR' : 'DZD',
            availability: available ? 'https://schema.org/InStock' : 'https://schema.org/SoldOut',
            url: `https://fikconciergerie.com/immo/${property.id}`,
          } } : {}),
        }) }} />
      </Head>
      <div className="grain min-h-screen bg-[#0e0e0e]">
        <Navbar />

        {/* Sticky CTA mobile */}
        {!gone && <div className="fixed bottom-0 left-0 right-0 z-40 md:hidden bg-[#0a0a0a]/95 backdrop-blur-xl border-t border-white/[0.08] px-5 py-4 flex items-center justify-between gap-4">
          <div>
            <p className="text-white/40 text-xs">{isSale ? t('d.sale_price') : t('d.rent_price')}</p>
            <p className="font-display font-black text-gold-400 text-lg leading-none">{priceTxt}</p>
            <AltPrice id={property.id} amount={property.price} currency={property.currency} className="block text-white/65 text-xs mt-1" />
          </div>
          {bookable ? <a href="#dates" className="btn-gold justify-center py-3 px-6 text-sm flex-1 max-w-[200px]"><CalendarClock size={16} />{stayTx(lang).cta}</a>
            : <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className="flex items-center justify-center gap-2 bg-[#25D366] text-[#062a14] font-bold py-3 px-6 rounded-xl text-sm flex-1 max-w-[200px]"><MessageCircle size={16} /> {t('d.contact_short')}</a>}
        </div>}

        <div className="pt-24 pb-0 px-5 max-w-6xl mx-auto">
          <Link href="/immo" className="inline-flex items-center gap-2 text-white/40 hover:text-white text-sm mb-6 group transition-colors">
            <ArrowLeft size={15} className="rtl:rotate-180 group-hover:-translate-x-1 transition-transform" />{t('d.back_immo')}
          </Link>
        </div>

        <div className="px-5 pb-36 md:pb-24 max-w-6xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12">

            {/* Galerie */}
            <div className="space-y-3">
              <div className="relative rounded-2xl overflow-hidden bg-[#141414] border border-white/[0.06]" style={{ aspectRatio: '4/3' }}>
                {allPhotos.length > 0 ? (
                  <>
                    {isVideo(allPhotos[active]) ? (
                      <video src={allPhotos[active]} controls playsInline className="w-full h-full object-cover bg-black" />
                    ) : (
                      <img src={thumb(allPhotos[active], 1200)} alt={`${title} ${active+1}`} onClick={() => setLb(true)} className="w-full h-full object-cover cursor-zoom-in" />
                    )}
                    {allPhotos.length > 1 && (
                      <>
                        <button onClick={() => setActive(i => (i - 1 + allPhotos.length) % allPhotos.length)} aria-label={L('Photo précédente', 'الصورة السابقة', 'Previous photo', 'Foto anterior')}
                          className="absolute start-3 top-1/2 -translate-y-1/2 w-9 h-9 bg-black/60 hover:bg-black/80 rounded-full flex items-center justify-center text-white transition-all backdrop-blur-sm">
                          <ChevronLeft size={18} className="rtl:rotate-180" />
                        </button>
                        <button onClick={() => setActive(i => (i + 1) % allPhotos.length)} aria-label={L('Photo suivante', 'الصورة التالية', 'Next photo', 'Foto siguiente')}
                          className="absolute end-3 top-1/2 -translate-y-1/2 w-9 h-9 bg-black/60 hover:bg-black/80 rounded-full flex items-center justify-center text-white transition-all backdrop-blur-sm">
                          <ChevronRight size={18} className="rtl:rotate-180" />
                        </button>
                        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 bg-black/60 text-white/70 text-xs px-3 py-1 rounded-full backdrop-blur-sm">
                          {active+1} / {allPhotos.length}
                        </div>
                      </>
                    )}
                  </>
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center gap-3 bg-gradient-to-br from-[#1a1a2e] to-[#141414]">
                    <div className="w-20 h-20 bg-blue-500/10 border border-blue-500/20 rounded-2xl flex items-center justify-center">
                      <Building2 size={32} className="text-blue-400/60" />
                    </div>
                    <div className="flex items-center gap-2 bg-blue-500/10 border border-blue-500/20 rounded-full px-3 py-1.5">
                      <span className="w-1.5 h-1.5 bg-blue-400 rounded-full animate-pulse" />
                      <span className="text-blue-400 text-sm">{t('d.photos_soon')}</span>
                    </div>
                  </div>
                )}
                <span className="absolute top-4 start-4 text-xs font-semibold px-2.5 py-1 rounded-full bg-black/60 text-white/70 capitalize backdrop-blur-sm">{typeLabel(property.type, lang)}</span>
              </div>

              {/* Miniatures */}
              {allPhotos.length > 1 && (
                <div className="flex gap-2 overflow-x-auto pb-1">
                  {allPhotos.map((src, i) => (
                    <button key={i} aria-label={`${title} ${i + 1}`} onClick={() => setActive(i)}
                      className={`relative flex-shrink-0 w-16 h-12 rounded-xl overflow-hidden border-2 transition-all ${i === active ? 'border-gold-500' : 'border-white/[0.06] opacity-50 hover:opacity-100'}`}>
                      {isVideo(src) ? (
                        <>
                          <video src={src} muted className="w-full h-full object-cover" />
                          <span className="absolute inset-0 flex items-center justify-center text-white text-lg">▶</span>
                        </>
                      ) : (
                        <img src={thumb(src, 200)} alt={`${i+1}`} loading="lazy" decoding="async" className="w-full h-full object-cover" />
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Infos */}
            <div className="flex flex-col gap-6">
              <div>
                <div className="flex items-center gap-2 mb-2 flex-wrap">
                  <span className={`text-[11px] font-bold px-2.5 py-1 rounded-lg border ${isSale ? 'bg-purple-500/20 text-purple-300 border-purple-500/25' : 'bg-blue-500/20 text-blue-300 border-blue-500/25'}`}>{isSale ? t('b.forsale') : t('b.forrent')}</span>
                  <span className={`text-[11px] font-bold px-2.5 py-1 rounded-lg border ${st.cls}`}>{stLabel}</span>
                  {property.featured && <span className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-gold-500 text-noir-950">{t('b.featured')}</span>}
                </div>
                <h1 className="font-display text-2xl md:text-3xl font-bold text-white mb-3 leading-tight">{title}</h1>
                <div className="mb-3 flex flex-wrap items-center gap-2"><FavButton id={property.id} type="immo" /><ShareButtons title={property.title} /></div>
                {place && (
                  <p className="flex items-center gap-1.5 text-white/40 text-sm mb-4">
                    <MapPin size={14} />{place}
                  </p>
                )}
                {property.price ? (
                  <div className="flex items-baseline gap-1">
                    <span className="font-display font-black text-gold-400 text-4xl leading-none" dir="ltr">{amount}</span>
                    {!isSale && <span className="text-white/60 text-sm">{perTxt}</span>}
                  </div>
                ) : (
                  <div className="text-white/60 text-lg">{t('b.price_request')}</div>
                )}
                <AltPrice id={property.id} amount={property.price} currency={property.currency} suffix={isSale ? null : perTxt} className="block text-white/70 text-lg mt-2" />
              </div>

              {/* Specs */}
              <div className="grid grid-cols-2 gap-2">
                {specs.map(({ icon: Icon, label, value }) => (
                  <div key={label} className="bg-[#141414] border border-white/[0.06] rounded-xl p-3 flex items-center gap-3">
                    <div className="w-8 h-8 bg-blue-500/10 border border-blue-500/15 rounded-lg flex items-center justify-center flex-shrink-0">
                      <Icon size={14} className="text-blue-400" />
                    </div>
                    <div>
                      <p className="text-white/25 text-[11px]">{label}</p>
                      <p className="text-white font-semibold text-sm first-letter:uppercase">{value}</p>
                    </div>
                  </div>
                ))}
              </div>

              {/* Description */}
              {property.description && (
                <div>
                  <p className="text-white/25 text-xs uppercase tracking-widest mb-2">{t('d.description')}</p>
                  <p className="text-white/55 text-sm leading-relaxed whitespace-pre-wrap">{descTr || property.description}</p>
                </div>
              )}

              <Equipment id={property.id} lang={lang} />

              {/* Conditions */}
              {property.conditions && (
                <div>
                  <p className="text-white/25 text-xs uppercase tracking-widest mb-2">{t('d.conditions')}</p>
                  <p className="text-white/55 text-sm leading-relaxed whitespace-pre-wrap">{condTr || property.conditions}</p>
                </div>
              )}

              {bookable && <StayBooking key={property.id} property={property} lang={lang} whatsapp={WHATSAPP} title={title} />}

              {/* CTA desktop */}
              <div className="space-y-3 mt-auto">
                {gone && <div className="py-4 text-base bg-white/[0.04] text-white/60 rounded-xl text-center font-semibold">{stLabel}</div>}
                {!gone && <a href={whatsappUrl} target="_blank" rel="noopener noreferrer"
                  className={`${bookable ? 'flex' : 'hidden md:flex'} items-center justify-center gap-2 w-full bg-[#25D366] hover:bg-[#1ebe5a] text-[#062a14] font-bold py-4 rounded-xl transition-all shadow-[0_4px_16px_rgba(37,211,102,0.3)] text-base`}>
                  <MessageCircle size={18} />{t('d.contact_this')}
                </a>}
                {!gone && <><LeadCapture category={isSale ? 'immo_vente' : 'immo_location'} criteria={property.title}
                  budget_max={property.price} currency={property.currency} city={property.city} whatsappUrl={whatsappUrl} />
                {isSale && <StartDossier kind="immo" subject={property.title} listing_id={property.id} budget={property.price} currency={property.currency} />}</>}
                <Link href="/immo" className="flex items-center justify-center gap-2 w-full btn-outline py-3.5">
                  <Home size={15} />{t('d.all_immo')}
                </Link>
              </div>
            </div>
          </div>

          {/* Carte Google Maps — emplacement du bien */}
          {(() => {
            const loc = (property.address && property.address.trim())
              || [property.district, property.city].filter(Boolean).join(', ');
            if (!loc) return null;
            const q = encodeURIComponent(/alg[ée]rie/i.test(loc) ? loc : `${loc}, Algérie`);
            return (
              <div className="mt-10">
                <p className="flex items-center gap-1.5 text-white/25 text-xs uppercase tracking-widest mb-3">
                  <MapPin size={13} /> {t('d.location') || 'Emplacement'}
                </p>
                {property.address && (
                  <p className="text-white/55 text-sm mb-3">{property.address}</p>
                )}
                <div className="rounded-2xl overflow-hidden border border-white/[0.06] bg-[#141414]" style={{ aspectRatio: '16/9' }}>
                  <iframe
                    title={t('d.location')}
                    src={`https://www.google.com/maps?q=${q}&hl=${lang}&z=15&output=embed`}
                    width="100%" height="100%" style={{ border: 0 }}
                    loading="lazy" referrerPolicy="no-referrer-when-downgrade"
                  />
                </div>
                <a href={`https://www.google.com/maps/search/?api=1&query=${q}`} target="_blank" rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-gold-400 hover:text-gold-300 text-sm mt-3">
                  <MapPin size={13} /> {t('d.open_maps') || 'Ouvrir dans Google Maps'}
                </a>
              </div>
            );
          })()}
          <SimilarListings title={gone ? L('Ce bien est parti, mais regardez ceux-ci', 'هذا العقار لم يعد متاحاً، شاهد هذه', 'This one is gone, but have a look at these', 'Este ya no está, pero mire estos') : L('Vous aimerez aussi', 'قد يعجبك أيضاً', 'You may also like', 'También le puede gustar')}
            items={(others || []).map((p) => ({ id: p.id, amount: p.price, currency: p.currency, href: `/immo/${p.id}`, img: p.cover, title: p.title, translate: true, sub: [p.district, cityLabel(p.city, lang)].filter(Boolean).join(', '), price: p.price ? `${money(p.price, p.currency)}${(p.transaction || 'location') === 'vente' ? '' : ` ${t(p.price_type === 'jour' ? 'b.per_day' : 'b.per_month')}`}` : t('b.price_request') }))} />
        </div>
      </div>
      <Footer />
      {lb && <Lightbox photos={allPhotos} startIndex={active} onClose={() => setLb(false)} />}
    </>
  );
}

export async function getServerSideProps({ params, res }) {
  try {
    const [{ data: row, error }, all] = await Promise.all([
      supabaseClient.from('properties').select(`${PUBLIC_PROP}, property_photos(url, position)`).eq('id', params.id).single(),
      supabaseClient.from('properties').select('id, title, type, transaction, status, price, price_type, currency, city, district, rooms, image_url, created_at, property_photos(url, position)').order('created_at', { ascending: false }).limit(60),
    ]);
    const { property_photos: photoRows, ...property } = row || {};
    if (!row && error && !['PGRST116', '22P02'].includes(error.code)) throw error;   // base en panne ≠ bien retiré
    if (!row) return { notFound: true };
    const near = (a, b) => (a && b ? 1 - Math.min(1, Math.abs(a - b) / Math.max(a, b)) : 0), txn = (x) => x.transaction || 'location';
    // Un locataire ne cherche pas à acheter : seulement le même type d'annonce
    const others = similar((all.data || []).filter((x) => txn(x) === txn(property)), property, (x) => (typeKey(x.type) === typeKey(property.type) ? 1 : 0) + (key(x.district) && key(x.district) === key(property.district) ? 2 : 0) + (key(x.city) === key(property.city) ? 1 : 0) + (x.currency === property.currency && x.price_type === property.price_type ? 2 * near(Number(x.price), Number(property.price)) : 0))
      .map(({ property_photos: ph, image_url, ...x }) => ({ ...x, cover: coverOf(ph, image_url) }));

    res.setHeader('Cache-Control', 'public, s-maxage=10');
    return {
      props: {
        property,
        photos: photosOf(photoRows, property.image_url),
        others,
      },
    };
  } catch {
    res.statusCode = 503;
    return { props: { property: null, photos: [], others: [] } };
  }
}
