import AltPrice from '../../components/AltPrice';
import { es } from '../../lib/es';
import Head from 'next/head';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import Equipment from '../../components/Equipment';
import { supabase } from '../../lib/db';
import { Tag, Fuel, Gauge, Calendar, Settings, MapPin, ArrowLeft, MessageCircle, CheckCircle, Car } from 'lucide-react';
import Navbar from '../../components/Navbar';
import Footer from '../../components/Footer';
import ShareButtons from '../../components/ShareButtons';
import FavButton from '../../components/FavButton';
import LeadCapture from '../../components/LeadCapture';
import StartDossier from '../../components/StartDossier';
import Lightbox from '../../components/Lightbox';
import { trackPageView } from '../../lib/tracker';
import { useLang, localizeValue } from '../../lib/i18n';
import { useTranslated } from '../../lib/autoTranslate';
import { useSettings, waNumber } from '../../lib/settings';
import { thumb } from '../../lib/img';
import { PUBLIC_SALE, statusOf, isOpen, photosOf, coverOf, isVideo, vehName, cityLabel, money, similar, key } from '../../lib/listing';
import SimilarListings from '../../components/SimilarListings';

const STATUS_BADGE = {
  disponible:  { cls: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/25' },
  reserve:     { cls: 'bg-amber-500/15 text-amber-400 border-amber-500/20' },
  vendu:       { cls: 'bg-red-500/15 text-red-400 border-red-500/20' },
  coming_soon: { cls: 'bg-blue-500/15 text-blue-400 border-blue-500/20' },
};

export default function VehicleSaleDetail({ vehicle, photos, others }) {
  const { t, lang } = useLang();
  const descTr = useTranslated(vehicle?.description || ''), condTr = useTranslated(vehicle?.condition || '');
  const WHATSAPP = waNumber(useSettings());
  const [active, setActive] = useState(0);
  const [lb, setLb] = useState(false);
  const STB = { disponible: t('b.available'), reserve: t('b.reserved'), vendu: t('b.sold'), coming_soon: t('b.soon') };

  useEffect(() => {
    if (vehicle?.id) { trackPageView(`/vente-voitures/${vehicle.id}`, null); setActive(0); }
  }, [vehicle?.id]);

  if (!vehicle) {
    return (
      <div className="grain min-h-screen bg-[#0a0a0a]">
        <Navbar />
        <div className="flex items-center justify-center min-h-screen">
          <div className="text-center">
            <Tag size={48} className="text-white/10 mx-auto mb-4" />
            <p className="text-white/50 text-lg mb-2">{t('d.notfound')}</p>
            <Link href="/vente-voitures" className="text-gold-500 hover:text-gold-400 text-sm">← {t('d.back_sale')}</Link>
          </div>
        </div>
      </div>
    );
  }

  const allPhotos = photos || [], cover = allPhotos.find((u) => !isVideo(u)) || null, status = statusOf(vehicle), name = vehName(vehicle);
  const src = allPhotos[active] || null;
  const available = isOpen(vehicle), gone = status === 'vendu';
  const st = STATUS_BADGE[status] || STATUS_BADGE.disponible;
  const stLabel = STB[status] || STB.disponible;

  const priceStr = vehicle.price ? money(vehicle.price, vehicle.currency) : '';
  const pageUrl = `https://fikconciergerie.com/vente-voitures/${vehicle.id}`;
  const veh = `${name}${vehicle.year ? ` (${vehicle.year})` : ''}`;
  const waMsg = encodeURIComponent(
    lang === 'ar'
      ? `مرحباً Fik Conciergerie،\n\nأنا مهتم بالسيارة المعروضة للبيع:\n*${veh}*${priceStr ? `\nالسعر: ${priceStr}` : ''}\n\nهل ما زالت متوفرة؟`
      : lang === 'en'
      ? `Hello Fik Conciergerie,\n\nI'm interested in this vehicle for sale:\n*${veh}*${priceStr ? `\nPrice: ${priceStr}` : ''}\n\nIs it still available?`
      : es(lang, `Bonjour Fik Conciergerie,\n\nJe suis intéressé(e) par le véhicule à vendre :\n*${veh}*${priceStr ? `\nPrix : ${priceStr}` : ''}\n\nEst-il toujours disponible ?`)
  );
  const waUrl = `https://wa.me/${WHATSAPP}?text=${waMsg}${encodeURIComponent(`\n${pageUrl}`)}`;

  const specs = [
    vehicle.year     && { icon: Calendar, label: t('d.year'),       value: vehicle.year },
    vehicle.mileage != null && { icon: Gauge, label: t('d.mileage'), value: `${Number(vehicle.mileage).toLocaleString('fr-FR')} km` },
    vehicle.fuel     && { icon: Fuel,     label: t("d.fuel"),   value: localizeValue(vehicle.fuel, lang) },
    vehicle.transmission && { icon: Settings, label: t('d.transmission'),   value: localizeValue(vehicle.transmission, lang) },
    vehicle.city     && { icon: MapPin,   label: t('d.city'),       value: cityLabel(vehicle.city, lang) },
    vehicle.condition && { icon: CheckCircle, label: t('d.condition'),    value: localizeValue(vehicle.condition, lang) !== vehicle.condition ? localizeValue(vehicle.condition, lang) : (condTr || vehicle.condition) },
  ].filter(Boolean);
  const L = (fr, ar, en, esT) => ({ ar, en, es: esT }[lang] || fr);

  return (
    <>
      <Head>
        <title>{`${veh} — ${L('À vendre à Oran', 'للبيع في وهران', 'For sale in Oran', 'En venta en Orán')} | Fik Conciergerie`}</title>
        <meta name="description" content={`${veh} ${L('à vendre à', 'للبيع في', 'for sale in', 'en venta en')} ${cityLabel(vehicle.city || 'Oran', lang)}${priceStr ? ` — ${priceStr}` : ''}${vehicle.mileage != null ? ` · ${Number(vehicle.mileage).toLocaleString('fr-FR')} km` : ''}${vehicle.fuel ? ` · ${localizeValue(vehicle.fuel, lang)}` : ''}. Fik Conciergerie.`} />
        {cover && <meta property="og:image" key="og-image" content={cover} />}
        {cover && <meta name="twitter:image" key="tw-image" content={cover} />}
        <meta property="og:title" key="og-title" content={`${veh} — ${L('À vendre', 'للبيع', 'For sale', 'En venta')}`} />
        <meta property="og:description" key="og-desc" content={`${priceStr || t('b.price_request')} · Fik Conciergerie Oran`} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'Car',
          name,
          ...(vehicle.description ? { description: vehicle.description } : {}),
          ...(vehicle.fuel ? { fuelType: vehicle.fuel } : {}),
          ...(vehicle.transmission ? { vehicleTransmission: vehicle.transmission } : {}),
          itemCondition: key(vehicle.condition) === 'neuf' ? 'https://schema.org/NewCondition' : 'https://schema.org/UsedCondition',
          brand: { '@type': 'Brand', name: vehicle.brand },
          model: vehicle.model,
          ...(vehicle.year ? { vehicleModelDate: String(vehicle.year), productionDate: String(vehicle.year) } : {}),
          ...(vehicle.mileage ? { mileageFromOdometer: { '@type': 'QuantitativeValue', value: Number(vehicle.mileage), unitCode: 'KMT' } } : {}),
          ...(cover ? { image: allPhotos.filter((u) => !isVideo(u)).slice(0, 6) } : {}),
          ...(vehicle.price ? { offers: {
            '@type': 'Offer',
            price: Number(vehicle.price),
            priceCurrency: vehicle.currency === 'EUR' ? 'EUR' : 'DZD',
            availability: available ? 'https://schema.org/InStock' : 'https://schema.org/SoldOut',
            url: `https://fikconciergerie.com/vente-voitures/${vehicle.id}`,
            seller: { '@type': 'Organization', name: 'Fik Conciergerie' },
          } } : {}),
        }) }} />
      </Head>

      <div className="grain min-h-screen bg-[#0a0a0a]">
        <Navbar />

        {/* Sticky CTA mobile */}
        {!gone && (
          <div className="fixed bottom-0 left-0 right-0 z-40 md:hidden bg-[#0a0a0a]/95 backdrop-blur-xl border-t border-white/[0.08] px-5 py-4 flex items-center justify-between gap-4">
          <style>{'@media(max-width:767px){.fab-wa{display:none}}'}</style>
            <div>
              <p className="text-white/40 text-xs">{t('d.sale_price')}</p>
              <p className="font-body font-bold tracking-tight text-gold-400 text-xl leading-none tabular-nums" dir={priceStr ? 'ltr' : undefined}>{priceStr || t('b.price_request')}</p>
              <AltPrice id={vehicle.id} amount={vehicle.price} currency={vehicle.currency} className="block text-white/65 text-xs mt-1" />
            </div>
            <a href={waUrl} target="_blank" rel="noopener noreferrer" className="btn-gold py-3 px-6 text-sm flex-1 justify-center max-w-[200px]"><MessageCircle size={15} /> {t('d.contact_short')}</a>
          </div>
        )}

        <div className="pt-24 pb-0 px-5 max-w-6xl mx-auto">
          <Link href="/vente-voitures" className="inline-flex items-center gap-2 text-white/40 hover:text-white transition-colors text-sm mb-6 group">
            <ArrowLeft size={15} className="rtl:rotate-180 group-hover:-translate-x-1 transition-transform" /> {t('d.back_sale')}
          </Link>
        </div>

        <div className="px-5 pb-36 md:pb-24 max-w-6xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12">

            {/* Gallery */}
            <div className="space-y-3">
              <div className="relative rounded-2xl overflow-hidden bg-[#141414] border border-white/[0.06]" style={{ aspectRatio: '4/3' }}>
                {src ? (
                  isVideo(src)
                    ? <video src={src} controls playsInline className="w-full h-full object-cover bg-black" />
                    : <img src={thumb(src, 1200)} alt={name} onClick={() => setLb(true)} className="w-full h-full object-cover cursor-zoom-in" loading="eager" />
                ) : <div className="w-full h-full flex items-center justify-center"><Tag size={56} className="text-white/[0.07]" /></div>}
                <span className={`absolute top-4 start-4 text-xs font-bold px-3 py-1.5 rounded-lg border ${st.cls}`}>{stLabel}</span>
                {vehicle.featured && <span className="absolute top-4 end-4 text-xs font-bold px-3 py-1.5 rounded-lg bg-gold-500 text-noir-950">{t('b.featured')}</span>}
              </div>
              {allPhotos.length > 1 && (
                <div className="flex gap-2 overflow-x-auto pb-1">
                  {allPhotos.map((s, i) => (
                    <button key={i} aria-label={`${name} ${i + 1}`} onClick={() => setActive(i)} className={`relative flex-shrink-0 w-16 h-12 rounded-xl overflow-hidden border-2 transition-all ${i === active ? 'border-gold-500' : 'border-white/[0.06] opacity-60 hover:opacity-100'}`}>
                      {isVideo(s)
                        ? <><video src={s} muted className="w-full h-full object-cover" /><span className="absolute inset-0 flex items-center justify-center text-white text-lg">▶</span></>
                        : <img src={thumb(s, 200)} alt={`${vehicle.model} ${i + 1}`} loading="lazy" decoding="async" className="w-full h-full object-cover" />}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Details */}
            <div className="flex flex-col gap-6">
              <div>
                <p className="text-white/30 text-xs tracking-widest uppercase mb-2">{t('sale.badge')} · {cityLabel(vehicle.city || 'Oran', lang)}</p>
                <h1 className="font-display text-3xl md:text-4xl lg:text-5xl font-bold text-white mb-3 leading-tight">{name}</h1>
                <div className="mb-4 flex flex-wrap items-center gap-2"><FavButton id={vehicle.id} type="vente" /><ShareButtons title={name} /></div>
                <div className="flex items-baseline gap-2">
                  {vehicle.price ? (
                    <span className="font-display font-black text-gold-gradient leading-none" dir="ltr" style={{ fontSize: 'clamp(34px, 4vw, 52px)' }}>{priceStr}</span>
                  ) : <span className="font-display font-black text-gold-gradient text-3xl">{t('b.price_request')}</span>}
                </div>
                <AltPrice id={vehicle.id} amount={vehicle.price} currency={vehicle.currency} className="block text-white/70 text-lg mt-2" />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {specs.map(({ icon: Icon, label, value }) => (
                  <div key={label} className="bg-[#141414] border border-white/[0.06] rounded-xl p-4">
                    <Icon size={16} className="text-gold-500 mb-2" />
                    <p className="text-white/30 text-xs mb-0.5">{label}</p>
                    <p className="text-white font-semibold text-sm first-letter:uppercase">{value}</p>
                  </div>
                ))}
              </div>

              {vehicle.description && (
                <div className="bg-[#141414] border border-white/[0.06] rounded-xl p-5">
                  <h2 className="text-gold-500 font-semibold text-sm mb-3 tracking-wide uppercase">{t('d.description')}</h2>
                  <p className="text-white/55 leading-relaxed text-sm whitespace-pre-wrap">{descTr}</p>
                </div>
              )}

              <Equipment id={vehicle.id} lang={lang} />

              <div className="hidden md:flex flex-col sm:flex-row gap-3 mt-auto pt-2">
                {!gone ? (
                  <a href={waUrl} target="_blank" rel="noopener noreferrer" className="btn-gold flex-1 py-4 text-base justify-center"><MessageCircle size={18} /> {t('d.contact')}</a>
                ) : (
                  <div className="flex-1 py-4 text-base bg-white/[0.04] text-white/30 rounded-xl text-center font-semibold">{stLabel}</div>
                )}
              </div>
              {!gone && (
                <div className="space-y-2.5">
                  <LeadCapture category="voiture_vente" criteria={veh}
                    budget_max={vehicle.price} currency={vehicle.currency} city={vehicle.city} whatsappUrl={waUrl} />
                  <StartDossier kind="voiture" subject={veh} listing_id={vehicle.id} budget={vehicle.price} currency={vehicle.currency} />
                </div>
              )}
              <p className="text-white/55 text-xs text-center">{{ en: 'Quick reply · 7/7 in Oran', ar: 'رد سريع · 7/7 في وهران', es: 'Respuesta rápida · Todos los días en Orán' }[lang] || 'Réponse rapide · 7j/7 à Oran'}</p>
            </div>
          </div>
          <SimilarListings title={gone ? L('Vendue, mais regardez celles-ci', 'بيعت، لكن شاهد هذه', 'Sold, but have a look at these', 'Vendido, pero mire estos') : L('Vous aimerez aussi', 'قد يعجبك أيضاً', 'You may also like', 'También le puede gustar')}
            items={(others || []).map((v) => ({ id: v.id, amount: v.price, currency: v.currency, href: `/vente-voitures/${v.id}`, img: v.cover, title: `${vehName(v)}${v.year ? ` ${v.year}` : ''}`, sub: cityLabel(v.city || 'Oran', lang), price: v.price ? money(v.price, v.currency) : t('b.price_request') }))} />
        </div>
      </div>
      <Footer />
      {lb && <Lightbox photos={allPhotos} startIndex={active} onClose={() => setLb(false)} />}
    </>
  );
}

export async function getServerSideProps({ params, res }) {
  try {
    const client = supabase;
    const [{ data: vehicle, error }, all] = await Promise.all([
      client.from('vehicles_for_sale').select(`${PUBLIC_SALE}, vehicle_sale_photos(url, position)`).eq('id', params.id).single(),
      client.from('vehicles_for_sale').select('id, brand, model, year, price, currency, fuel, city, status, image_url, created_at, vehicle_sale_photos(url, position)').order('created_at', { ascending: false }).limit(60),
    ]);
    if (!vehicle) { res.statusCode = !error || ['PGRST116', '22P02'].includes(error.code) ? 404 : 503; return { props: { vehicle: null, photos: [], others: [] } }; }
    res.setHeader('Cache-Control', 'public, s-maxage=10');   // 27/12 : prix ou statut changé → visible en quelques secondes
    const { vehicle_sale_photos: rows, ...v } = vehicle, near = (a, b) => (a && b ? 1 - Math.min(1, Math.abs(a - b) / Math.max(a, b)) : 0);
    const others = similar(all.data, v, (x) => (key(x.brand) === key(v.brand) ? 2 : 0) + (key(x.fuel) === key(v.fuel) ? 0.5 : 0) + (x.currency === v.currency ? 2 * near(Number(x.price), Number(v.price)) : 0))
      .map(({ vehicle_sale_photos: ph, image_url, ...x }) => ({ ...x, cover: coverOf(ph, image_url) }));
    return { props: { vehicle: v, photos: photosOf(rows, v.image_url), others } };
  } catch {
    res.statusCode = 503;
    return { props: { vehicle: null, photos: [], others: [] } };
  }
}
