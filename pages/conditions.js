import Head from 'next/head';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { AlertTriangle, ArrowRight, MessageCircle } from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import { useLang } from '../lib/i18n';
import { useTranslated } from '../lib/autoTranslate';
import { getRules, rentalList, ruleText } from '../lib/rules';
import CityChips from '../components/CityChips';
import { ORAN, citiesOf } from '../lib/agencies';
import { getConditions, DEFAULT_CONDITIONS } from '../lib/conditions';

const SECS = ['rental', 'sale', 'immo', 'owner'];

const SECTION_STYLE = {
  rental: { titleKey: 'cd.sec_rental', dot: 'bg-gold-500',    bullet: 'bg-gold-500/60' },
  sale:   { titleKey: 'cd.sec_sale',   dot: 'bg-purple-400',  bullet: 'bg-purple-400/60' },
  immo:   { titleKey: 'cd.sec_immo',   dot: 'bg-blue-400',    bullet: 'bg-blue-400/60' },
  owner:  { titleKey: 'cd.sec_owner',  dot: 'bg-gold-500',    bullet: 'bg-gold-500/60' },
};

export default function ConditionsPage({ cond0 }) {
  const { t, lang, rules, agency, setAgency, P } = useLang();
  const cities = citiesOf(rules);
  useEffect(() => { let v = null; try { v = new URLSearchParams(window.location.search).get('ville'); } catch {} if (v && v !== ORAN) setAgency(v); return () => setAgency(null); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const [cond, setCond] = useState(cond0 || DEFAULT_CONDITIONS);

  useEffect(() => { getConditions().then(setCond); }, []);

  // Source : arabe humain si présent, sinon français → traduit auto vers la langue courante
  const pickSrc = (item) => (lang === 'ar' ? (item.text_ar || item.text_fr) : (item.text_fr || item.text_ar)) || '';
  // Conditions de la ville choisie, puis exceptions par voiture
  const rental = rentalList(cond.rental || [], rules, agency, lang);
  const items4 = (s) => (s === 'rental' ? rental : cond[s] || []);
  const introSrc = (cond.intro && cond.intro[0]) ? pickSrc(cond.intro[0]) : t('cd.intro_d');
  const flat = [introSrc];
  const offsets = {};
  SECS.forEach((s) => { offsets[s] = flat.length; items4(s).forEach((it) => flat.push(it.text ? '' : it.exact ? pickSrc(it) : ruleText(pickSrc(it), rules, null, agency))); });
  const tr = useTranslated(flat);
  const intro = tr[0] ?? introSrc;
  const condText = (secKey, i) => items4(secKey)[i]?.text || (tr[offsets[secKey] + i] ?? '');

  return (
    <>
      <Head>
        <title>{{ en: "Terms — Fik Conciergerie", ar: "الشروط — فيك كونسيرجري", es: "Condiciones — Fik Conciergerie" }[lang] || "Conditions — Fik Conciergerie"}</title>
        <meta name="description" content={{ en: "Fik Conciergerie terms: rental, sales, real estate. Everything goes through WhatsApp.", ar: "شروط فيك كونسيرجري: الكراء، البيع، العقارات." }[lang] || "Conditions générales Fik Conciergerie : location, vente, immobilier. Tout passe par WhatsApp."} />
      </Head>

      <div className="grain min-h-screen bg-[#0e0e0e]">
        <Navbar />

        {/* Header */}
        <div className="relative pt-28 pb-16 px-5 overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-b from-[#111] to-[#0e0e0e]" />
          <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-gold-500/20 to-transparent" />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[300px] bg-gold-500/[0.04] rounded-full blur-[80px] pointer-events-none" />
          <div className="relative max-w-3xl mx-auto text-center">
            <span className="section-badge mb-5 inline-block">{t('cd.badge')}</span>
            <h1 className="font-display text-4xl md:text-5xl font-bold text-white mt-4">
              {t('cd.t1')} <span className="text-gold-gradient italic">{t('cd.t2')}</span>
            </h1>
            <p className="text-white/35 mt-5 max-w-xl mx-auto leading-relaxed">{t('cd.sub')}</p>
          </div>
        </div>

        <div className="pb-24 px-5">
          <div className="max-w-3xl mx-auto">

            {/* Intro WhatsApp (éditable) */}
            <div className="relative mb-12">
              <div className="absolute -inset-px rounded-2xl bg-gradient-to-r from-[#25D366]/20 via-[#25D366]/5 to-transparent" />
              <div className="relative bg-[#0d1510] border border-[#25D366]/20 rounded-2xl p-6 flex items-start gap-4">
                <div className="w-11 h-11 bg-[#25D366]/10 border border-[#25D366]/20 rounded-xl flex items-center justify-center flex-shrink-0">
                  <MessageCircle size={20} className="text-[#25D366]" />
                </div>
                <div>
                  <h2 className="text-white font-bold text-base mb-1.5">{t('cd.intro_t')}</h2>
                  <p className="text-white/50 text-sm leading-relaxed">{intro}</p>
                </div>
              </div>
            </div>

            <CityChips cities={cities} value={agency?.id || ORAN} onChange={(id) => setAgency(id === ORAN ? null : id)} lang={lang} className="mb-8 justify-center" />

            {/* Sections (éditables depuis l'admin) */}
            {SECS.map(secKey => {
              const items = items4(secKey);
              if (items.length === 0) return null;
              const st = SECTION_STYLE[secKey];
              return (
                <div key={secKey}>
                  <h2 className="font-display text-xl font-bold text-white mb-4 flex items-center gap-2">
                    <span className={`w-1 h-5 ${st.dot} rounded-full`} />{t(st.titleKey)}
                  </h2>
                  <div className="card-dark p-6 mb-12">
                    <ul className="space-y-3">
                      {items.map((item, i) => (
                        <li key={i} className="flex items-start gap-3">
                          <span className={`mt-1.5 w-1.5 h-1.5 ${st.bullet} rounded-full flex-shrink-0`} />
                          <span className="text-white/55 text-sm leading-relaxed">{condText(secKey, i)}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              );
            })}

            {/* Warning âge */}
            <div className="relative mb-12">
              <div className="absolute -inset-px rounded-2xl bg-gradient-to-r from-amber-500/20 via-amber-500/5 to-transparent" />
              <div className="relative bg-[#1a1500] border border-amber-500/20 rounded-2xl p-6">
                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 bg-amber-500/10 border border-amber-500/20 rounded-xl flex items-center justify-center flex-shrink-0">
                    <AlertTriangle size={18} className="text-amber-400" />
                  </div>
                  <div>
                    <h3 className="text-amber-400 font-semibold mb-2">{t('cd.important')}</h3>
                    <p className="text-white/45 text-sm leading-relaxed">{t('cd.important_d')}</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="divider-gold mb-12" />

            {/* CTA */}
            <div className="text-center">
              <p className="text-white/30 text-sm mb-6">{t('cd.cta_q')}</p>
              <Link href="/reservation" className="btn-gold px-10 py-4 text-base">
                {t('nav.book_now')}<ArrowRight size={16} />
              </Link>
              <p className="text-white/20 text-xs mt-4">{P({ ar: 'بدون كفالة', en: 'No deposit', es: 'Sin fianza' }[lang] || 'Sans caution')} • WhatsApp • {new Date().getFullYear()}</p>
            </div>
          </div>
        </div>
        <Footer />
      </div>
    </>
  );
}

export async function getStaticProps() {
  const [rules, cond0] = await Promise.all([getRules(), getConditions()]);   // 29/12 : les vraies conditions dans la page dès le départ
  return { props: { rules, cond0: JSON.parse(JSON.stringify(cond0)) }, revalidate: 300 };
}
