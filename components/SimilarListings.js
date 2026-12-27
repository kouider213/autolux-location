import AltPrice from './AltPrice';
import Link from 'next/link';
import { ArrowRight, MapPin } from 'lucide-react';
import { es } from '../lib/es';
import { useLang } from '../lib/i18n';
import { thumb } from '../lib/img';
import { T } from '../lib/autoTranslate';

// Annonces proches, sous une fiche : [{ id, href, img, title, sub, price }]
export default function SimilarListings({ items, title }) {
  const { lang } = useLang();
  if (!items?.length) return null;
  return (
    <section className="mt-14 pt-10 border-t border-white/[0.06]">
      <h2 className="font-display text-2xl md:text-3xl font-bold text-white mb-6">{title}</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {items.map((x) => (
          <Link key={x.id} href={x.href} className="group lux-card block">
            <div className="relative overflow-hidden bg-[#111]" style={{ aspectRatio: '4/3' }}>
              {x.img ? <img src={thumb(x.img, 700)} alt={x.title} loading="lazy" decoding="async" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" /> : <span aria-hidden="true" className="absolute inset-0 flex items-center justify-center font-display text-3xl text-gold-500/20">FIK</span>}
            </div>
            <div className="p-4">
              <h3 className="text-white font-bold text-base leading-tight mb-1 line-clamp-1">{x.translate ? <T>{x.title}</T> : x.title}</h3>
              {x.sub && <p className="flex items-center gap-1 text-white/60 text-xs mb-3"><MapPin size={11} className="text-gold-500/70" />{x.sub}</p>}
              <div className="flex items-center justify-between gap-2">
                <span className="text-gold-400 font-bold">{x.price}<AltPrice id={x.id} amount={x.amount} currency={x.currency} className="block text-white/60 text-xs font-normal mt-0.5" /></span>
                <span className="inline-flex items-center gap-1 text-white/70 text-sm font-semibold">{{ en: 'Details', ar: 'التفاصيل', es: 'Ver' }[lang] || es(lang, 'Voir')} <ArrowRight size={14} className="rtl:rotate-180" /></span>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
