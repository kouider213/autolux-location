import Link from 'next/link';
import Head from 'next/head';
import { useLang } from '../lib/i18n';
import { es } from '../lib/es';
import { Car, Home, ArrowLeft } from 'lucide-react';

export default function NotFound() {
  const { lang } = useLang();
  const L = (fr, ar, en) => (lang === 'ar' ? ar : lang === 'en' ? en : es(lang, fr));
  return (
    <>
      <Head><title>{`${L('Page introuvable', 'الصفحة غير موجودة', 'Page not found')} — Fik Conciergerie`}</title><meta name="robots" content="noindex" /></Head>
      <div className="grain min-h-screen bg-[#0e0e0e] flex flex-col items-center justify-center px-5 text-center">
        <div className="relative mb-8">
          <div className="absolute inset-0 bg-gold-500/10 rounded-full blur-3xl" />
          <div className="relative w-24 h-24 bg-gold-500/[0.08] border border-gold-500/20 rounded-2xl flex items-center justify-center">
            <Car size={40} className="text-gold-400/60" />
          </div>
        </div>
        <p aria-hidden="true" className="font-display text-8xl font-black text-gold-500/20 mb-4 leading-none">404</p>
        <h1 className="font-display text-2xl font-bold text-white mb-3">{L('Page introuvable', 'الصفحة غير موجودة', 'Page not found')}</h1>
        <p className="text-white/60 text-sm max-w-xs mb-8 font-body leading-relaxed">
          {L("Cette page n'existe pas ou a été déplacée.", 'هذه الصفحة غير موجودة أو تم نقلها.', 'This page does not exist or has moved.')}
        </p>
        <div className="flex flex-col sm:flex-row gap-3">
          <Link href="/" className="btn-gold px-8 py-3"><Home size={16} />{L('Accueil', 'الرئيسية', 'Home')}</Link>
          <Link href="/cars" className="btn-outline px-8 py-3"><Car size={15} />{L('Nos véhicules', 'سياراتنا', 'Our cars')}</Link>
        </div>
        <div className="flex flex-wrap justify-center gap-2 mt-8 max-w-md">
          {[['/location-voiture-aeroport-oran', L('Aéroport d’Oran', 'مطار وهران', 'Oran airport')], ['/immo', L('Immobilier', 'عقارات', 'Real estate')], ['/vente-voitures', L('Voitures à vendre', 'سيارات للبيع', 'Cars for sale')], ['/mes-reservations', L('Suivre ma demande', 'تتبّع طلبي', 'Track my request')], ['/contact', L('Contact', 'اتصل بنا', 'Contact')]].map(([h, l]) => (
            <Link key={h} href={h} className="text-sm text-white/70 hover:text-gold-400 border border-white/[0.12] rounded-full px-4 py-2.5">{l}</Link>
          ))}
        </div>
      </div>
    </>
  );
}
