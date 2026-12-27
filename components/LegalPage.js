import { es } from '../lib/es';
import Head from 'next/head';
import Navbar from './Navbar';
import Footer from './Footer';
import { useLang } from '../lib/i18n';

// Gabarit commun des pages légales / institutionnelles (typo lisible, dark/gold).
const MONTH = { ar: 'جوان 2026', en: 'June 2026', es: 'junio de 2026' };

export default function LegalPage({ title, subtitle, updated, children }) {
  const { lang } = useLang();
  const updatedLabel = lang === 'ar' ? 'آخر تحديث' : lang === 'en' ? 'Last updated' : es(lang, 'Dernière mise à jour');
  return (
    <>
      <Head>
        <title>{`${title} — Fik Conciergerie`}</title>
        <meta name="description" content={(subtitle?.length > 70 ? subtitle : `${title} de Fik Conciergerie, conciergerie à Oran : location et vente de voitures, immobilier, importation et packs séjour.`).slice(0, 160)} />
      </Head>
      <div className="grain min-h-screen bg-[#0e0e0e]">
        <Navbar />
        <div className="pt-28 pb-20 px-5 max-w-3xl mx-auto">
          <span className="section-badge mb-4 inline-block">Fik Conciergerie</span>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-white mb-2">{title}</h1>
          {subtitle && <p className="text-white/40 text-sm mb-2">{subtitle}</p>}
          {updated && <p className="text-white/25 text-xs mb-8">{updatedLabel} : {MONTH[lang] && updated === 'Juin 2026' ? MONTH[lang] : updated}</p>}
          <div className="legal-content space-y-6 mt-8">{children}</div>
        </div>
      </div>
      <Footer />
      <style jsx global>{`
        .legal-content h2 { color: #e9b949; font-size: 1.05rem; font-weight: 700; margin-top: 1.6rem; margin-bottom: .5rem; }
        .legal-content p, .legal-content li { color: rgba(255,255,255,.55); font-size: .95rem; line-height: 1.7; }
        .legal-content ul { list-style: disc; padding-left: 1.3rem; }
        .legal-content li { margin-bottom: .4rem; }
        .legal-content strong { color: rgba(255,255,255,.85); }
        .legal-content a:not(.btn-gold):not(.btn-outline):not(.btn-ghost) { color: #e9b949; }
        .legal-content a.btn-gold { color: #0a0a0a; }
      `}</style>
    </>
  );
}
