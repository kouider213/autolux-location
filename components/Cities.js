import Link from 'next/link';
import { ArrowRight, MapPin, Plane } from 'lucide-react';
import { useLang } from '../lib/i18n';
import { es } from '../lib/es';
import { citiesOf, cityHref, cityName, countryName } from '../lib/agencies';

// « Nos villes » (accueil, contact). Invisible tant qu'Oran est la seule ville ouverte.
export default function Cities({ className = '' }) {
  const { lang, rules } = useLang(), l = citiesOf(rules);
  if (l.length < 2) return null;
  const L = (fr, en, ar) => (lang === 'ar' ? ar : lang === 'en' ? en : es(lang, fr));
  const air = (c) => (c.id === 'oran' ? cityName(c, lang) : (lang === 'ar' ? c.airport_ar : lang === 'en' ? c.airport_en : lang === 'es' ? c.airport_es : c.airport) || c.airport);
  return (
    <section className={`px-5 ${className}`}>
      <div className="max-w-6xl mx-auto">
        <h2 className="font-display text-3xl md:text-4xl font-bold text-white text-center mb-8">{L('Nos villes', 'Our cities', 'مدننا')}</h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {l.map((c) => (
            <Link key={c.id} href={cityHref(c)} className="lux-card group p-6 flex items-center gap-4">
              <span className="w-12 h-12 shrink-0 bg-gold-500/10 border border-gold-500/20 rounded-2xl flex items-center justify-center"><MapPin size={20} className="text-gold-400" /></span>
              <span className="min-w-0 flex-1">
                <span className="block text-white font-semibold text-lg">{cityName(c, lang)}</span>
                <span className="block text-white/45 text-sm">{countryName(c, lang)}</span>
                <span className="flex items-center gap-1.5 text-white/45 text-sm mt-1"><Plane size={13} className="text-gold-500/70 shrink-0" />{L('Aéroport :', 'Airport:', 'المطار:')} {air(c)}</span>
              </span>
              <ArrowRight size={16} className="text-gold-400 shrink-0 rtl:rotate-180" />
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
