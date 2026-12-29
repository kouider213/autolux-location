import AltPrice from './AltPrice';
import Head from 'next/head';
import Link from 'next/link';
import { Check, MessageCircle, ArrowRight, MapPin, ChevronDown } from 'lucide-react';
import { useEffect, useState } from 'react';
import Navbar from './Navbar';
import Footer from './Footer';
import { useLang } from '../lib/i18n';
import { altsFor } from '../lib/langPages';
import { T as AutoT, useTranslated } from '../lib/autoTranslate';
import { localizeValue } from '../lib/i18n';
import { useSettings, waLink } from '../lib/settings';
import { ruleText } from '../lib/rules';
import { placeText } from '../lib/agencies';
import { carHref } from '../lib/carUrl';
import { thumb } from '../lib/img';

const BASE = 'https://fikconciergerie.com';

// Page écrite en arabe ou en anglais (pageLang) : ses textes sont affichés tels quels, sans traduction automatique
const Plain = ({ children }) => children;
Plain.fikText = true;   // suit aussi les textes choisis depuis Dzaryx
const WORDS = {
  ar: { cars: 'سياراتنا', seats: (n) => `${n} مقاعد`, day: 'اليوم', faq: 'أسئلة شائعة', home: 'الرئيسية', place: 'وهران، الجزائر', rent: 'كراء' },
  en: { cars: 'Our cars', seats: (n) => `${n} seats`, day: 'day', faq: 'Frequently asked questions', home: 'Home', place: 'Oran, Algeria', rent: 'Rent' },
};

// Page d'atterrissage SEO (1 mot-clé = 1 page). Contenu FR auto-traduit AR/EN via <T>.
export default function SeoLanding({
  slug, metaTitle, metaDesc, h1a, h1b, intro, bullets = [], why = [], faq = [],
  ctaPrimary, ctaSecondary, breadcrumbName, serviceType = 'Service',
  guide = [], cars = [], carsTitle, related = [], carsFirst = false,
  pageLang = null, children = null, updated = '', place = '', country = false, heroImg = '',
  ctaTitle = 'Prêt à réserver ?', ctaText = 'Réponse rapide sur WhatsApp, 7j/7. Sans caution, papiers gérés sur place.',
}) {
  const { lang, rules, agency, P } = useLang();
  const W = WORDS[pageLang], T = W ? Plain : AutoT, val = (x) => (W ? String(localizeValue(x, pageLang)).toLowerCase() : String(x).toLowerCase());
  const R = (o) => (typeof o === 'string' ? ruleText(o, rules, null, agency) : Array.isArray(o) ? o.map(R) : o && typeof o === 'object' ? Object.fromEntries(Object.entries(o).map(([k, v]) => [k, R(v)])) : o);
  intro = R(intro); bullets = R(bullets); why = R(why); faq = R(faq); guide = R(guide);
  h1b = R(h1b); ctaText = R(ctaText); metaTitle = R(metaTitle); metaDesc = R(metaDesc);
  if (agency) { h1a = P(h1a); metaTitle = P(metaTitle); metaDesc = P(metaDesc); breadcrumbName = P(breadcrumbName); carsTitle = P(carsTitle); related = related.map((r) => (r.keep ? r : R(r))); ctaPrimary = R(ctaPrimary); ctaSecondary = R(ctaSecondary); }
  if (metaTitle.length > 62) metaTitle = metaTitle.replace(/\s*\|\s*Fik Conciergerie$/, ' | Fik');   // Google coupe après ~60 caractères
  const esTitle = useTranslated(pageLang ? '' : breadcrumbName || h1a);   // titre de l'onglet dans la langue du visiteur
  const settings = useSettings();
  const wa = (msg) => waLink(settings, msg);
  const [open, setOpen] = useState(0);
  // Cette page existe en vraie version arabe / anglaise : le visiteur qui lit dans cette langue y va
  useEffect(() => {
    const to = !pageLang && lang !== 'fr' && altsFor(`/${slug}`)?.[lang];
    if (!to) return;
    const q = new URLSearchParams(window.location.search); q.delete('lang');
    window.location.replace(to + (q.toString() ? `?${q}` : ''));
  }, [lang, slug, pageLang]);

  // Voitures (vraies, depuis la base) : liens directs vers chaque fiche
  const carsBlock = cars.length > 0 && (
    <div className="mb-16">
      <h2 className="font-display text-2xl font-bold text-white mb-6"><T>{carsTitle || W?.cars || 'Nos voitures'}</T></h2>
      <div className={`grid gap-3 ${cars.length === 1 ? 'grid-cols-1 max-w-xl mx-auto' : cars.length === 2 ? 'grid-cols-1 sm:grid-cols-2' : cars.length === 3 ? 'grid-cols-1 sm:grid-cols-3' : 'grid-cols-2 md:grid-cols-3'}`}>
        {cars.map((c) => (
          <Link key={c.id} href={carHref(c)} className="group block bg-[#111]/80 border border-white/[0.07] rounded-2xl overflow-hidden hover:border-gold-500/30 transition-colors">
            {c.image_url && <div className="aspect-[4/3] overflow-hidden bg-[#161616]"><img src={thumb(c.image_url, 900)} alt={`${W ? W.rent : 'Location'} ${c.name} ${agency?.city || 'Oran'}`} loading={carsFirst ? 'eager' : 'lazy'} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]" /></div>}
            <div className="p-4">
              <p className="text-white font-semibold">{c.name}</p>
              {c.seats ? <p className="text-white/55 text-xs mt-1"><T>{W ? W.seats(c.seats) : `${c.seats} places`}</T>{c.transmission ? <> · <T>{val(c.transmission)}</T></> : null}{c.fuel ? <> · <T>{val(c.fuel)}</T></> : null}</p> : null}
              {c.resale_price ? <p className="text-gold-400 font-bold mt-2 whitespace-nowrap">{Number(c.resale_price).toLocaleString('fr-FR')} {c.currency === 'EUR' ? '€' : 'DA'}<span className="text-white/50 text-xs font-normal"> / <T>{W ? W.day : 'jour'}</T></span></p> : null}
              <AltPrice id={c.id} amount={c.resale_price} currency={c.currency} className="block text-white/60 text-xs mt-0.5" />
            </div>
          </Link>
        ))}
      </div>
    </div>
  );

  const schema = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': serviceType,
        name: `${h1a} ${h1b}`.trim(),
        description: metaDesc,
        provider: { '@type': 'LocalBusiness', name: 'Fik Conciergerie', address: { '@type': 'PostalAddress', addressLocality: agency?.city || 'Oran', addressCountry: agency?.country || 'DZ' } },
        ...(pageLang ? { availableLanguage: pageLang } : {}),
        areaServed: country ? { '@type': 'Country', name: 'Algérie' } : { '@type': 'City', name: agency?.city || 'Oran' },
        url: `${BASE}/${slug}`,
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: W ? W.home : 'Accueil', item: BASE },
          { '@type': 'ListItem', position: 2, name: breadcrumbName, item: `${BASE}/${slug}` },
        ],
      },
      faq.length > 0 ? {
        '@type': 'FAQPage',
        mainEntity: faq.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
      } : null,
    ].filter(Boolean),
  };

  return (
    <>
      <Head>
        <title>{lang !== 'fr' && !pageLang && esTitle ? `${esTitle} | Fik Conciergerie` : metaTitle}</title>
        <meta name="description" content={metaDesc} />
        <link rel="canonical" href={`${BASE}/${slug}`} key="canonical" />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }} />
        <meta property="og:title" content={metaTitle} key="og-title" />
        <meta property="og:description" content={metaDesc} key="og-desc" />
      </Head>

      <div className="grain min-h-screen bg-[#0a0a0a]" dir={lang === 'ar' ? 'rtl' : 'ltr'}>
        <Navbar />

        {/* Hero */}
        <div className="relative pt-32 pb-16 px-5 overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-b from-[#0f0f0f] to-[#0a0a0a]" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {heroImg && <><img src={heroImg} alt="" fetchPriority="high" className="absolute inset-0 w-full h-full object-cover object-[50%_60%] opacity-70" /><div className="absolute inset-0 bg-gradient-to-b from-[#0a0a0a]/85 via-[#0a0a0a]/55 to-[#0a0a0a]" /></>}
          <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-gold-500/25 to-transparent" />
          <div className="absolute top-20 end-1/3 w-72 h-72 bg-gold-500/[0.05] rounded-full blur-[100px] pointer-events-none" />
          <div className="relative max-w-4xl mx-auto text-center">
            <div className="inline-flex items-center gap-2 bg-gold-500/10 border border-gold-500/20 text-gold-400 text-xs font-bold uppercase tracking-widest px-4 py-2 rounded-full mb-6">
              <MapPin size={11} /> <T>{place || (W ? W.place : placeText('Oran, Algérie', agency))}</T>
            </div>
            <h1 className="font-display text-4xl md:text-6xl font-bold text-white leading-tight mb-5">
              <T>{h1a}</T> <span className={`bg-gradient-to-r from-gold-300 via-gold-400 to-gold-600 bg-clip-text text-transparent ${pageLang === 'ar' ? 'pb-1' : 'italic'}`}><T>{h1b}</T></span>
            </h1>
            <p className={`${heroImg ? 'text-white/85' : 'text-white/60'} max-w-2xl mx-auto text-base leading-relaxed mb-8`}><T>{intro}</T></p>
            <div className="flex flex-wrap items-center justify-center gap-3">
              {ctaPrimary && <Link href={ctaPrimary.href} className="inline-flex items-center gap-2 btn-gold py-3.5 px-7"><T>{ctaPrimary.label}</T> <ArrowRight size={15} /></Link>}
              {ctaSecondary && <a href={wa(ctaSecondary.wa)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 bg-[#25D366] text-[#062a14] font-bold py-3.5 px-7 rounded-xl"><MessageCircle size={16} /> WhatsApp</a>}
            </div>
          </div>
        </div>

        <div className="pb-28 px-5">
          <div className="max-w-4xl mx-auto">

            {children}
            {carsFirst && carsBlock}

            {/* Bullets */}
            {bullets.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-16">
                {bullets.map((b, i) => (
                  <div key={i} className="flex items-start gap-3 bg-[#111]/80 border border-white/[0.07] rounded-2xl p-5">
                    <span className="w-7 h-7 shrink-0 bg-gold-500/10 border border-gold-500/20 rounded-lg flex items-center justify-center"><Check size={14} className="text-gold-400" /></span>
                    <p className="text-white/60 text-sm leading-relaxed"><T>{b}</T></p>
                  </div>
                ))}
              </div>
            )}

            {/* Why / paragraphes */}
            {why.length > 0 && (
              <div className="space-y-5 mb-16">
                {why.map((w, i) => (
                  <div key={i}>
                    {w.h && <h2 className="font-display text-xl md:text-2xl font-bold text-white mb-2"><T>{w.h}</T></h2>}
                    <p className="text-white/60 text-sm leading-relaxed"><T>{w.p}</T></p>
                  </div>
                ))}
              </div>
            )}

            {!carsFirst && carsBlock}

            {/* Guide : vrai contenu texte (ce que Google lit pour classer la page) */}
            {guide.length > 0 && (
              <div className="space-y-8 mb-16">
                {guide.map((g, i) => (
                  <section key={i}>
                    <h2 className="font-display text-xl md:text-2xl font-bold text-white mb-3"><T>{g.h}</T></h2>
                    {g.p && <p className="text-white/60 text-sm leading-relaxed mb-3"><T>{g.p}</T></p>}
                    {g.list && (
                      <ol className="space-y-2 list-decimal ps-5 text-white/60 text-sm leading-relaxed">
                        {g.list.map((li, j) => <li key={j}><T>{li}</T></li>)}
                      </ol>
                    )}
                  </section>
                ))}
              </div>
            )}

            {/* FAQ */}
            {faq.length > 0 && (
              <div className="mb-16">
                <h2 className="font-display text-2xl font-bold text-white text-center mb-8"><T>{W ? W.faq : 'Questions fréquentes'}</T></h2>
                <div className="space-y-2.5">
                  {faq.map((f, i) => (
                    <div key={i} className="bg-[#111]/70 border border-white/[0.07] rounded-2xl overflow-hidden">
                      <button onClick={() => setOpen(open === i ? -1 : i)} aria-expanded={open === i} className="w-full flex items-center justify-between gap-3 p-4 text-start">
                        <span className="text-white font-semibold text-sm"><T>{f.q}</T></span>
                        <ChevronDown size={16} className={`text-gold-400 shrink-0 transition-transform ${open === i ? 'rotate-180' : ''}`} />
                      </button>
                      <div className={`px-4 pb-4 text-white/60 text-sm leading-relaxed ${open === i ? '' : 'hidden'}`}><T>{f.a}</T></div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {updated && <p className="text-white/50 text-xs leading-relaxed mb-8 text-center"><T>{updated}</T></p>}

            {/* CTA final */}
            <div className="bg-gradient-to-br from-gold-500/[0.08] to-transparent border border-gold-500/15 rounded-3xl p-8 md:p-10 text-center">
              <h2 className="font-display text-2xl font-bold text-white mb-3"><T>{ctaTitle}</T></h2>
              <p className="text-white/60 text-sm mb-6"><T>{ctaText}</T></p>
              <div className="flex flex-wrap items-center justify-center gap-3">
                {ctaPrimary && <Link href={ctaPrimary.href} className="inline-flex items-center gap-2 btn-gold py-3 px-6"><T>{ctaPrimary.label}</T></Link>}
                {ctaSecondary && <a href={wa(ctaSecondary.wa)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 bg-[#25D366] text-[#062a14] font-bold py-3 px-6 rounded-xl"><MessageCircle size={15} /> WhatsApp</a>}
              </div>
            </div>

            {/* Liens vers les pages proches (maillage interne) */}
            {related.length > 0 && (
              <div className="mt-10 flex flex-wrap justify-center gap-2">
                {related.map((r) => (
                  <Link key={r.href} href={r.href} className="text-sm text-white/70 hover:text-gold-400 border border-white/[0.12] rounded-full px-4 py-2.5"><T>{r.label}</T></Link>
                ))}
              </div>
            )}

          </div>
        </div>
        <Footer />
      </div>
    </>
  );
}
