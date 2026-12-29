import Head from 'next/head';
import Link from 'next/link';
import { ArrowLeft, Calendar, MessageCircle } from 'lucide-react';
import Navbar from '../../components/Navbar';
import Footer from '../../components/Footer';
import ShareButtons from '../../components/ShareButtons';
import { useLang } from '../../lib/i18n';
import { useTranslated } from '../../lib/autoTranslate';
import { useSettings, waNumber } from '../../lib/settings';
import { thumb } from '../../lib/img';
import { getPublishedPosts, getPostBySlug, pickTitle, pickBody, pickExcerpt } from '../../lib/blog';

const BASE = 'https://fikconciergerie.com';

export default function BlogPost({ post }) {
  const { t, lang, P } = useLang();
  const WHATSAPP = waNumber(useSettings());

  if (!post) {
    return (
      <div className="grain min-h-screen bg-[#0e0e0e]">
        <Navbar />
        <div className="flex items-center justify-center min-h-screen text-center px-5">
          <div>
            <p className="text-white/50 mb-4">{t('blog.notfound')}</p>
            <Link href="/blog" className="text-gold-400 hover:text-gold-300 text-sm">← {t('blog.back')}</Link>
          </div>
        </div>
      </div>
    );
  }

  // Traduction auto FR→AR/EN (le blog n'a que FR + AR en base ; EN et AR manquant = auto)
  const [title, body, excerpt] = useTranslated([pickTitle(post, lang), pickBody(post, lang), pickExcerpt(post, lang)]).map((x) => P(x));   // 29/12 : un article suit aussi les conditions du moment
  const isHtml = /<\/?(h2|h3|p|ul|ol|li|strong|em|br)\b/i.test(body || '');
  const paragraphs = body.split(/\n{2,}/).filter(Boolean);

  return (
    <>
      <Head>
        <title>{title.length > 70 ? `${title.slice(0, 68).replace(/\s+\S*$/, '')}…` : title.length > 48 ? title : `${title} — Fik Conciergerie`}</title>
        <meta name="description" content={excerpt || title} />
        <meta property="og:type" content="article" />
        <meta property="og:title" key="og-title" content={title} />
        <meta property="og:description" key="og-desc" content={excerpt || title} />
        {post.cover_url && <meta property="og:image" content={thumb(post.cover_url, 1200).replace(/^\//, `${BASE}/`)} key="og-image" />}
        <link rel="canonical" href={`${BASE}/blog/${post.slug}`} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({
          '@context': 'https://schema.org', '@type': 'BlogPosting',
          headline: title, description: excerpt || title,
          image: post.cover_url || `${BASE}/logo.png`,
          datePublished: post.created_at, dateModified: post.updated_at || post.created_at,
          author: { '@type': 'Organization', name: 'Fik Conciergerie' },
          publisher: { '@type': 'Organization', name: 'Fik Conciergerie', logo: { '@type': 'ImageObject', url: `${BASE}/logo.png` } },
          mainEntityOfPage: `${BASE}/blog/${post.slug}`,
        }) }} />
      </Head>

      <div className="grain min-h-screen bg-[#0e0e0e]">
        <Navbar />

        <article className="pt-24 pb-24 px-5">
          <div className="max-w-2xl mx-auto">
            <Link href="/blog" className="inline-flex items-center gap-1.5 text-white/40 hover:text-gold-400 text-sm mb-6 transition-colors">
              <ArrowLeft size={14} /> {t('blog.back')}
            </Link>

            {post.created_at && <span className="flex items-center gap-1.5 text-white/30 text-xs mb-3"><Calendar size={12} /> {new Date(post.created_at).toLocaleDateString(lang === 'ar' ? 'ar-DZ' : 'fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}</span>}

            <h1 className="font-display text-3xl md:text-4xl font-bold text-white leading-tight mb-4">{title}</h1>

            <div className="mb-6"><ShareButtons url={`${BASE}/blog/${post.slug}`} title={title} /></div>

            {post.cover_url && (
              <div className="rounded-2xl overflow-hidden mb-8 border border-white/[0.06]">
                <img src={thumb(post.cover_url, 1000)} alt={title} className="w-full object-cover" />
              </div>
            )}

            {isHtml ? (
              <div className="blog-content text-white/65 text-base leading-relaxed space-y-4"
                dir={lang === 'ar' ? 'rtl' : 'ltr'}
                dangerouslySetInnerHTML={{ __html: body.replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>') }} />
            ) : (
              <div className="space-y-5">
                {paragraphs.map((p, i) => {
                  // Une ligne entière entre ** ** = un titre ; au milieu d'une phrase = du gras
                  const h = /^\s*\*\*([^*\n]+)\*\*\s*$/.exec(p);
                  return h
                    ? <h2 key={i} className="font-display text-xl font-bold text-white pt-3">{h[1]}</h2>
                    : <p key={i} className="text-white/65 text-base leading-relaxed whitespace-pre-line">{p.split(/\*\*([^*\n]+)\*\*/).map((x, k) => (k % 2 ? <strong key={k} className="text-white/85">{x}</strong> : x))}</p>;
                })}
              </div>
            )}

            {/* CTA */}
            <div className="mt-12 pt-8 border-t border-white/[0.06] text-center">
              <p className="text-white/40 text-sm mb-5">{t('blog.cta')}</p>
              <a href={`https://wa.me/${WHATSAPP}`} target="_blank" rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 bg-[#25D366] hover:bg-[#1ebe5a] text-[#062a14] font-bold py-3.5 px-8 rounded-xl transition-all">
                <MessageCircle size={17} /> {t('blog.cta_btn')}
              </a>
            </div>
          </div>
        </article>
        <Footer />
      </div>
    </>
  );
}

export async function getStaticPaths() {
  const posts = await getPublishedPosts();
  return {
    paths: posts.map(p => ({ params: { slug: p.slug } })),
    fallback: 'blocking',
  };
}

export async function getStaticProps({ params }) {
  const post = await getPostBySlug(params.slug);
  if (!post) return { notFound: true, revalidate: 30 };
  return { props: { post }, revalidate: 30 };
}
