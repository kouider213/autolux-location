import { useState } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { Newspaper, ArrowRight } from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import { useLang } from '../lib/i18n';
import { useTranslated } from '../lib/autoTranslate';
import { getPublishedPosts, pickTitle, pickExcerpt } from '../lib/blog';
import { thumb } from '../lib/img';
import { dateOf, KIND_NAMES, kindOf, minutesOf, say, W } from '../lib/blogHtml';

export default function BlogPage({ posts }) {
  const { t, lang, P } = useLang();
  const list = posts || [], [kind, setKind] = useState('');
  const kinds = Object.keys(KIND_NAMES).filter((k) => list.some((p) => p.kind === k)), shown = list.map((p, i) => ({ p, i })).filter(({ p }) => !kind || p.kind === kind);
  // Traduction auto des titres/extraits (source = FR si pas de version dans la langue)
  const srcTitles   = list.map(p => pickTitle(p, lang));
  const srcExcerpts = list.map(p => pickExcerpt(p, lang));
  const trTitles    = useTranslated(srcTitles);
  const trExcerpts  = useTranslated(srcExcerpts);

  return (
    <>
      <Head>
        <title>{t('blog.meta_title')}</title>
        <meta name="description" content={t('blog.meta_desc')} />
      </Head>

      <div className="grain min-h-screen bg-[#0e0e0e]">
        <Navbar />

        <div className="relative pt-28 pb-14 px-5 overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-b from-[#111] to-[#0e0e0e]" />
          <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-gold-500/20 to-transparent" />
          <div className="relative max-w-4xl mx-auto text-center">
            <span className="section-badge mb-5 inline-block">{t('blog.badge')}</span>
            <h1 className="font-display text-4xl md:text-5xl font-bold text-white mt-4">
              {t('blog.t1')} <span className="text-gold-gradient italic">{t('blog.t2')}</span>
            </h1>
            <p className="text-white/35 mt-5 max-w-xl mx-auto leading-relaxed">{t('blog.sub')}</p>
          </div>
        </div>

        <div className="pb-24 px-5">
          <div className="max-w-5xl mx-auto">
            {list.length === 0 ? (
              <div className="text-center py-16">
                <div className="w-20 h-20 bg-gold-500/[0.08] border border-gold-500/20 rounded-3xl flex items-center justify-center mx-auto mb-6"><Newspaper size={32} className="text-gold-400" /></div>
                <p className="text-white/40">{t('blog.empty')}</p>
              </div>
            ) : (
              <>
              {kinds.length > 1 && (
                <div className="flex gap-2 overflow-x-auto no-scrollbar -mx-5 px-5 mb-8 sm:justify-center">
                  {['', ...kinds].map((k) => (
                    <button key={k} type="button" aria-pressed={kind === k} onClick={() => setKind(k)}
                      className={`shrink-0 min-h-[44px] px-5 rounded-full text-sm font-semibold border transition-colors ${kind === k ? 'bg-gold-500 border-gold-500 text-black' : 'border-white/15 text-white/70 hover:border-gold-500/40'}`}>
                      {say(k ? KIND_NAMES[k] : W.all, lang)}
                    </button>
                  ))}
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {shown.map(({ p, i }, n) => (
                  <Link key={p.id} href={`/blog/${p.slug}`}
                    className={`group bg-[#141414] border border-white/[0.06] rounded-2xl overflow-hidden hover:border-gold-500/25 hover:-translate-y-1.5 transition-all duration-300${n === 0 && !kind ? ' sm:col-span-2' : ''}`}>
                    <div className="relative overflow-hidden" style={{ aspectRatio: n === 0 && !kind ? '16/9' : '16/10' }}>
                      {p.cover_url ? (
                        <img src={thumb(p.cover_url, 700)} alt={trTitles[i] || pickTitle(p, lang)} loading="lazy" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                      ) : (
                        <div className="w-full h-full bg-[#111] flex items-center justify-center"><Newspaper size={28} className="text-white/[0.06]" /></div>
                      )}
                    </div>
                    <div className="p-5">
                      <p className="text-white/45 text-xs mb-2"><span className="text-gold-400 font-semibold">{say(KIND_NAMES[p.kind], lang)}</span>{p.created_at ? ` · ${dateOf(p.created_at, lang)}` : ''} · {p.minutes} {say(W.min, lang)}</p>
                      <h2 className="text-white font-bold text-base leading-snug mb-2 line-clamp-2">{P(trTitles[i] || pickTitle(p, lang))}</h2>
                      <p className="text-white/40 text-sm leading-relaxed line-clamp-3">{P(trExcerpts[i] || pickExcerpt(p, lang))}</p>
                      <span className="mt-3 inline-flex items-center gap-1 text-gold-400 text-sm font-medium">{t('blog.read')} <ArrowRight size={13} /></span>
                    </div>
                  </Link>
                ))}
              </div>
              </>
            )}
          </div>
        </div>
        <Footer />
      </div>
    </>
  );
}

export async function getStaticProps() {
  const posts = await getPublishedPosts();
  return { props: { posts: posts.map(({ body_fr, body_ar, ...p }) => ({ ...p, kind: kindOf(p), minutes: minutesOf(body_fr || body_ar) })) }, revalidate: 30 };
}
