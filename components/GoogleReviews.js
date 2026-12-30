// Avis Google : montrés à part, avec le nom de Google, leur auteur et un lien vers TOUS les avis (bons et mauvais).
// Rien ne s'affiche tant qu'il n'y en a pas : jamais de bloc vide.
import { useEffect, useRef, useState } from 'react';
import { Star } from 'lucide-react';
import { useLang } from '../lib/i18n';
import { es } from '../lib/es';

export const GoogleG = ({ size = 18 }) => <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" /><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" /><path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" /><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" /></svg>;
const safe = (u) => (/^https:\/\/([\w-]+\.)*(google\.[a-z.]+|goo\.gl)\//.test(u || '') ? u : undefined);

export default function GoogleReviews({ max = 6, className = '', initial = null }) {
  const { lang } = useLang(), L = (fr, ar, en) => (lang === 'ar' ? ar : lang === 'en' ? en : es(lang, fr));
  const [d, setD] = useState(initial), box = useRef(null);
  useEffect(() => {
    if (initial?.reviews?.length) return undefined;   // déjà dans la page
    // demandé seulement quand on s'en approche : la page ne ralentit pas
    const go = () => fetch('/api/google-reviews').then((r) => r.json()).then(setD).catch(() => {});
    if (!('IntersectionObserver' in window)) { go(); return undefined; }
    const o = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) { o.disconnect(); go(); } }, { rootMargin: '900px' });
    if (box.current) o.observe(box.current); return () => o.disconnect();
  }, []);
  const list = (d?.reviews || []).slice(0, max), url = safe(d?.url);
  if (!list.length) return <div ref={box} className="min-h-px" />;
  return (
    <section ref={box} className={className} aria-label={L('Avis Google', 'تقييمات Google', 'Google reviews')}>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <p className="flex items-center gap-2.5 text-white font-semibold text-base"><GoogleG />{L('Avis Google', 'تقييمات Google', 'Google reviews')}
          <span className="inline-flex items-center gap-1 text-white/60 text-sm font-normal"><Star size={13} className="text-gold-500 fill-gold-500" />{Number(d.rating).toFixed(1)}/5 · {d.total} {L('avis', 'تقييم', d.total > 1 ? 'reviews' : 'review')}</span></p>
        {url && <a href={url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center min-h-[44px] text-sm text-gold-400 underline underline-offset-4">{L('Tous les avis sur Google', 'كل التقييمات على Google', 'All reviews on Google')}</a>}
      </div>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {list.map((r) => (
          <article key={r.id} className="lux-card p-6">
            <div className="flex gap-0.5 mb-4" role="img" aria-label={`${r.rating}/5`}>{[1, 2, 3, 4, 5].map((n) => <Star key={n} size={13} className={n <= r.rating ? 'text-gold-500 fill-gold-500' : 'text-white/10'} />)}</div>
            <p dir="auto" className="text-white/70 text-[15px] leading-relaxed mb-5 whitespace-pre-line line-clamp-[8]">{r.text}</p>
            <div className="flex items-center gap-3 pt-4 border-t border-white/[0.06]">
              <span className="w-9 h-9 rounded-full bg-gold-500/15 border border-gold-500/20 text-gold-400 font-bold text-sm flex items-center justify-center shrink-0">{[...(r.author || 'G')][0].toUpperCase()}</span>
              <span className="min-w-0 flex-1">{safe(r.authorUrl) ? <a dir="auto" href={r.authorUrl} target="_blank" rel="noopener noreferrer" className="block text-white font-medium text-sm truncate hover:text-gold-300">{r.author}</a> : <span dir="auto" className="block text-white font-medium text-sm truncate">{r.author}</span>}
                {lang === 'fr' && r.when && <span className="block text-white/45 text-xs">{r.when}</span>}</span>
              <GoogleG size={16} />
            </div>
          </article>))}
      </div>
      <p className="text-white/45 text-xs mt-4">{L('Une sélection d’avis positifs laissés sur Google. Tous les avis sont à lire sur notre fiche.', 'مجموعة مختارة من التقييمات الإيجابية على Google. كل التقييمات متوفرة على صفحتنا.', 'A selection of positive reviews left on Google. Read all of them on our listing.')}</p>
    </section>
  );
}
