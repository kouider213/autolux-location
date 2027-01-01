// Ramadan / Aïd sur l'accueil (01/01/2027) : les familles réservent des semaines avant. Date calculée (lib/fetes.js), affichée 75 jours avant, puis disparaît.
import Link from 'next/link';
import { ArrowRight, Moon } from 'lucide-react';
import { feteTexte } from '../lib/fetes';

const TXT = {
  fr: ['Vous rentrez à Oran pour les fêtes ? Envoyez vos dates dès maintenant.', 'Préparer mon séjour'],
  ar: ['هل ستعودون إلى وهران في هذه المناسبة؟ أرسلوا تواريخكم من الآن.', 'تحضير إقامتي'],
  en: ['Coming back to Oran for the holidays? Send us your dates now.', 'Plan my stay'],
  es: ['¿Vuelve a Orán para las fiestas? Envíenos sus fechas ya.', 'Preparar mi estancia'],
};
export default function FeteStrip({ fete, lang }) {
  if (!fete) return null;
  const [s, cta] = TXT[lang] || TXT.fr;
  return (
    <Link prefetch={false} href="/location-voiture-ramadan-aid-oran" className="mt-3 flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.03] hover:border-gold-500/40 px-4 py-3.5 transition-colors">
      <Moon size={20} className="text-gold-400 flex-shrink-0" aria-hidden="true" />
      <span className="flex-1 min-w-0">
        <span className="block text-white font-semibold text-sm md:text-base">{feteTexte(fete, TXT[lang] ? lang : 'fr')}</span>
        <span className="block text-white/65 text-sm font-body leading-snug mt-0.5">{s}</span>
      </span>
      <span className="hidden sm:inline text-gold-300 text-sm font-semibold whitespace-nowrap">{cta}</span>
      <ArrowRight size={16} className="text-gold-400 flex-shrink-0" aria-hidden="true" />
    </Link>
  );
}
