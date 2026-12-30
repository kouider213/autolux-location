import Head from 'next/head';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, ChevronDown, Clock, MessageCircle } from 'lucide-react';
import Navbar from '../../components/Navbar';
import Footer from '../../components/Footer';
import ShareButtons from '../../components/ShareButtons';
import { useLang } from '../../lib/i18n';
import { useTranslated } from '../../lib/autoTranslate';
import { useSettings, waNumber } from '../../lib/settings';
import { thumb } from '../../lib/img';
import { adaptAll, loadImportRules } from '../../lib/importRules';
import { blocksOf, captionOf, coverAt, dateOf, faqOf, KIND_LINK, KIND_NAMES, kindOf, minutesOf, nb, partsOf, sameShape, say, W } from '../../lib/blogHtml';
import { getPublishedPosts, getPostBySlug, pickTitle, pickBody, pickExcerpt } from '../../lib/blog';

const BASE = 'https://fikconciergerie.com';

export default function BlogPost({ post, more = [], importRules = null }) {
  const { t, lang, P } = useLang();
  const WHATSAPP = waNumber(useSettings());
  // Découpé en blocs, avec la règle d'importation en vigueur si l'article en parle
  const body0 = post ? pickBody(post, lang) : '', src = [post ? pickTitle(post, lang) : '', post ? pickExcerpt(post, lang) : '', ...more.map((m) => (lang === 'ar' && m.title_ar) || m.title_fr)];
  const cut = blocksOf(body0), raw = importRules ? adaptAll(cut, importRules) : cut;
  const tr = useTranslated([...src, ...raw]);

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

  // Pas de version dans la langue du visiteur = traduction automatique ; 29/12 : un article suit aussi les conditions du moment (P)
  const ok = tr.length === src.length + raw.length ? tr : [...src, ...raw];
  const [title, excerpt] = ok.map((x) => P(x)), moreTitles = ok.slice(2, src.length).map((x) => P(x));
  const shown = raw.map((x, i) => { const y = ok[src.length + i]; return P(typeof y === 'string' && sameShape(x, y) ? y : x); });
  const hero = coverAt(raw, post.cover_url), caption = hero >= 0 ? captionOf(shown[hero]) : '', parts = partsOf(raw, shown, hero);
  const toc = parts.filter((x) => x.k === 'h2'), faq = faqOf(raw).map((x) => ({ q: P(x.q), a: P(x.a) })), kind = kindOf(post);
  const upd = post.updated_at && Date.parse(post.updated_at) - Date.parse(post.created_at) > 7 * 86400e3;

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
        {faq.length > 0 && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({
          '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq.map((x) => ({ '@type': 'Question', name: x.q, acceptedAnswer: { '@type': 'Answer', text: x.a } })),
        }).replace(/</g, '\\u003c') }} />}
      </Head>

      <div className="grain min-h-screen bg-[#0e0e0e]">
        <Navbar />

        <article className="pt-24 pb-24 px-5">
          <div className="max-w-2xl mx-auto">
            <Link href="/blog" className="inline-flex items-center gap-1.5 text-white/40 hover:text-gold-400 text-sm mb-6 transition-colors">
              <ArrowLeft size={14} /> {t('blog.back')}
            </Link>

            <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-white/45 text-sm mb-3">
              <span className="text-gold-400 font-semibold">{say(KIND_NAMES[kind], lang)}</span>
              {post.created_at && <span>{upd ? `${say(W.upd, lang)} ${dateOf(post.updated_at, lang)}` : dateOf(post.created_at, lang)}</span>}
              <span className="inline-flex items-center gap-1.5"><Clock size={13} /> {minutesOf(body0)} {say(W.min, lang)}</span>
            </p>

            <h1 className="font-display text-3xl md:text-4xl font-bold text-white leading-tight mb-4">{nb(title)}</h1>
            {excerpt && <p className="text-white/60 text-lg leading-relaxed mb-5">{nb(excerpt)}</p>}

            <div className="mb-6"><ShareButtons url={`${BASE}/blog/${post.slug}`} title={title} /></div>

            {post.cover_url && (
              <figure className="mb-8"><div className="rounded-2xl overflow-hidden border border-white/[0.06]">
                <img src={thumb(post.cover_url, 1000)} alt={title} fetchPriority="high" className="w-full object-cover" style={{ aspectRatio: '16/10' }} />
              </div>{caption && <figcaption className="text-white/50 text-sm mt-2 [&_a]:underline" dangerouslySetInnerHTML={{ __html: caption }} />}</figure>
            )}

            {toc.length > 3 && (
              <details className="blog-toc group mb-8" open>
                <summary>{say(W.toc, lang)}<ChevronDown size={18} className="transition-transform group-open:rotate-180" /></summary>
                <ol>{toc.map((x) => <li key={x.id}><a href={`#${x.id}`}>{x.text}</a></li>)}</ol>
              </details>
            )}

            <div className="blog-content text-white/70 text-[17px] leading-relaxed" dir={lang === 'ar' ? 'rtl' : 'ltr'}>
              {parts.map((x, i) => (x.k === 'h2' ? <h2 key={i} id={x.id}>{x.text}</h2>
                : x.k === 'faq' ? <details key={i} className="blog-faq group"><summary>{x.q}<ChevronDown size={18} className="transition-transform group-open:rotate-180" /></summary><div dangerouslySetInnerHTML={{ __html: x.a.join('') }} /></details>
                  : <div key={i} dangerouslySetInnerHTML={{ __html: x.html }} />))}
            </div>

            {/* CTA */}
            <div className="mt-12 pt-8 border-t border-white/[0.06] text-center">
              <p className="text-white/40 text-sm mb-5">{t('blog.cta')}</p>
              <div className="flex flex-wrap items-center justify-center gap-3">
              <Link href={KIND_LINK[kind]} className="inline-flex items-center justify-center gap-2 border border-gold-500/40 hover:border-gold-400 text-gold-400 font-bold py-3.5 px-8 rounded-xl transition-all">
                {say(W.go[kind], lang)} <ArrowRight size={17} className="rtl:rotate-180" />
              </Link>
              <a href={`https://wa.me/${WHATSAPP}`} target="_blank" rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 bg-[#25D366] hover:bg-[#1ebe5a] text-[#062a14] font-bold py-3.5 px-8 rounded-xl transition-all">
                <MessageCircle size={17} /> {t('blog.cta_btn')}
              </a>
              </div>
            </div>

            {more.length > 0 && (
              <div className="mt-14">
                <h2 className="font-display text-2xl font-bold text-white mb-5">{say(W.more, lang)}</h2>
                <div className="grid gap-4 sm:grid-cols-3">
                  {more.map((m, i) => (
                    <Link key={m.slug} href={`/blog/${m.slug}`} className="group flex sm:block gap-4 items-center">
                      {m.cover_url && <img src={thumb(m.cover_url, 500)} alt="" loading="lazy" className="w-28 sm:w-full shrink-0 rounded-xl object-cover" style={{ aspectRatio: '16/10' }} />}
                      <span className="block text-white font-semibold text-[15px] leading-snug sm:mt-3 group-hover:text-gold-300 transition-colors">{moreTitles[i]}</span>
                    </Link>
                  ))}
                </div>
              </div>
            )}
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
  const kind = kindOf(post), all = (await getPublishedPosts()).filter((p) => p.slug !== post.slug);
  // Lien vers un article pas encore publié : le texte reste, sans lien mort
  const live = new Set(all.map((p) => p.slug)); for (const k of ['body_fr', 'body_ar']) if (post[k]) post[k] = post[k].replace(/<a href="\/blog\/([^"#?]+)[^"]*">([\s\S]*?)<\/a>/g, (m, g, t) => (live.has(g) ? m : t));
  const more = [...all.filter((p) => kindOf(p) === kind), ...all.filter((p) => kindOf(p) !== kind)].slice(0, 3).map(({ slug, title_fr, title_ar, cover_url }) => ({ slug, title_fr: title_fr || title_ar || '', title_ar: title_ar || '', cover_url: cover_url || '' }));
  const importRules = kind === 'import' ? await loadImportRules() : null;
  return { props: { post, more, importRules }, revalidate: 30 };
}
