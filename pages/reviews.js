import { T } from '../lib/autoTranslate';
import { es } from '../lib/es';
import Head from 'next/head';
import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { Star, MessageSquarePlus, Check, Loader2, ShieldCheck } from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import { supabase } from '../lib/db';
import { useLang } from '../lib/i18n';
import { GOOGLE_REVIEW_URL } from '../lib/google';
import GoogleReviews from '../components/GoogleReviews';
import { googleReviews } from '../lib/googleReviews';

export default function ReviewsPage({ reviews: initialReviews, google = null }) {
  const { t, lang } = useLang();
  const googleLabel = lang === 'ar' ? 'اترك تقييماً على Google' : lang === 'en' ? 'Leave a Google review' : es(lang, 'Laisser un avis Google');
  const [reviews, setReviews]   = useState(initialReviews || []);
  const [form, setForm]         = useState({ client_name: '', rating: 5, comment: '' });
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted]   = useState(false);
  const [hovered, setHovered]       = useState(0);
  const [shown, setShown]           = useState(12);   // 12 avis puis « Voir plus » (41 avis = 12 000 px sur mobile)

  // Refresh client-side (comme la home) — évite la page figée par ISR
  useEffect(() => {
    if (!supabase) return;
    supabase.from('reviews').select('id, client_name, rating, comment, approved, verified, created_at').eq('approved', true).order('created_at', { ascending: false })
      .then(({ data }) => { if (data) setReviews(data); });
  }, []);

  const avgRating = reviews.length > 0
    ? (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1)
    : '5.0';

  // Répartition des notes 5 → 1 (barres de la carte « note »)
  const dist = [5, 4, 3, 2, 1].map((n) => ({ n, c: reviews.filter((r) => Math.round(r.rating) === n).length }));
  const distMax = Math.max(1, ...dist.map((d) => d.c));

  const handleSubmit = async () => {
    if (!form.client_name.trim() || !form.comment.trim()) {
      toast.error('Merci de remplir tous les champs'); return;
    }
    setSubmitting(true);
    const error = await fetch('/api/submit-review', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ clientName: form.client_name, rating: form.rating, comment: form.comment }) }).then((r) => !r.ok, () => true);
    setSubmitting(false);
    if (error) { toast.error("Erreur lors de l'envoi"); return; }
    setSubmitted(true);
    toast.success(t('rv.thanks'));
  };

  return (
    <>
      <Head>
        <title>{{ en: "Client reviews — Fik Conciergerie", ar: "آراء الزبائن — فيك كونسيرجري", es: "Opiniones de clientes — Fik Conciergerie" }[lang] || "Avis Clients — Fik Conciergerie"}</title>
        <meta name="description" content={{ en: "Real reviews from Fik Conciergerie clients in Oran: car rental, airport delivery, service. Read them and share your own experience.", ar: "آراء حقيقية لزبائن Fik Conciergerie في وهران: كراء السيارات، التسليم في المطار، الخدمة. اقرأها وشاركنا تجربتك." }[lang] || "Lisez les témoignages de nos clients satisfaits et partagez votre expérience."} />
      </Head>

      <div className="grain min-h-screen bg-[#0e0e0e]">
        <Navbar />

        {/* Header */}
        <div className="relative pt-28 lg:pt-36 pb-16 lg:pb-20 px-5 md:px-10 overflow-x-clip">
          <div className="absolute inset-0 bg-gradient-to-b from-[#111] to-[#0e0e0e]" />
          <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-gold-500/20 to-transparent" />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[300px] bg-gold-500/[0.04] rounded-full blur-[80px] pointer-events-none" />

          {/* PC : titre à gauche, carte note + répartition à droite ; téléphone : empilés */}
          <div className="relative max-w-6xl mx-auto grid lg:grid-cols-12 gap-10 items-center">
           <div className="lg:col-span-7 text-center lg:text-start">
            <span className="section-badge mb-5 inline-block">{t('rv.badge')}</span>
            <h1 className="font-display text-4xl md:text-6xl lg:text-7xl font-bold text-white mt-4 leading-tight">
              {t('rv.t1')} <span className="text-gold-gradient italic">{t('rv.t2')}</span>
            </h1>
            <a href={GOOGLE_REVIEW_URL} target="_blank" rel="noopener noreferrer"
              className="inline-flex items-center gap-2 mt-8 bg-white text-[#1a1a1a] font-bold text-sm px-6 py-3 rounded-xl hover:bg-white/90 transition-all shadow-lg">
              <svg width="18" height="18" viewBox="0 0 24 24"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/><path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"/><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/></svg>
              {googleLabel}
            </a>
           </div>

            {reviews.length > 0 && (
              <div className="lg:col-span-5 gold-frame rounded-3xl p-6 md:p-8 w-full max-w-md mx-auto lg:max-w-none">
                <div className="flex items-center gap-5 mb-6">
                  <div className="font-display text-6xl md:text-7xl font-black text-gold-gradient leading-none px-1">{avgRating}</div>
                  <div>
                    <div className="flex gap-1 mb-1.5">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star key={i} size={20} className={i < Math.round(avgRating) ? 'text-gold-500 fill-gold-500' : 'text-white/30'} />
                      ))}
                    </div>
                    <p className="text-white/45 text-sm">{reviews.length} {lang === 'ar' ? 'تقييم' : lang === 'en' ? 'reviews' : es(lang, 'avis')}</p>
                  </div>
                </div>
                <div className="space-y-2">
                  {dist.map((d) => (
                    <div key={d.n} className="flex items-center gap-3 text-sm">
                      <span className="w-6 text-white/55 tabular-nums inline-flex items-center gap-0.5">{d.n}<Star size={11} className="text-gold-500 fill-gold-500" /></span>
                      <span className="flex-1 h-2 rounded-full bg-white/[0.06] overflow-hidden"><span className="block h-full rounded-full bg-gradient-to-r from-gold-600 to-gold-300" style={{ width: `${(d.c / distMax) * 100}%` }} /></span>
                      <span className="w-6 text-end text-white/40 tabular-nums">{d.c}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="pb-24 px-5">
          <div className="max-w-6xl mx-auto">

            <GoogleReviews initial={google} max={9} className="mb-12" />

            {/* Reviews : mosaïque (colonnes de hauteurs libres) */}
            {reviews.length === 0 ? (
              <div className="text-center py-20">
                <div className="w-16 h-16 bg-white/[0.04] rounded-2xl flex items-center justify-center mx-auto mb-5">
                  <Star size={24} className="text-white/20" />
                </div>
                <p className="text-white/40 mb-1">{t('rv.none')}</p>
                <p className="text-white/25 text-sm">{lang === 'ar' ? 'كن أول من يشارك تجربته!' : lang === 'en' ? 'Be the first to share your experience!' : es(lang, 'Soyez le premier à partager votre expérience !')}</p>
              </div>
            ) : (
              <>
              <div className="columns-1 md:columns-2 lg:columns-3 gap-4 md:gap-5 mb-8">
                {reviews.slice(0, shown).map(review => (
                  <div key={review.id} className="lux-card p-6 mb-4 md:mb-5 break-inside-avoid">
                    {/* Big quote */}
                    <span className="absolute top-3 end-4 font-display text-8xl text-gold-500/[0.06] leading-none select-none pointer-events-none">"</span>

                    <div className="flex gap-0.5 mb-4">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star key={i} size={13} className={i < review.rating ? 'text-gold-500 fill-gold-500' : 'text-white/10'} />
                      ))}
                    </div>

                    <p dir="auto" className="text-white/55 text-sm leading-relaxed mb-5 italic relative z-10">
                      “<T>{review.comment}</T>”
                    </p>

                    <div className="flex items-center gap-3 pt-4 border-t border-white/[0.06]">
                      <div className="w-9 h-9 bg-gradient-to-br from-gold-500/25 to-gold-700/15 border border-gold-500/20 rounded-full flex items-center justify-center flex-shrink-0">
                        <span className="text-gold-400 font-bold text-sm">{review.client_name?.[0]?.toUpperCase()}</span>
                      </div>
                      <div>
                        <p className="text-white font-medium text-sm flex items-center gap-1.5">
                          {review.client_name}
                          {review.verified && (
                            <span className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-1.5 py-0.5 rounded-md">
                              <ShieldCheck size={9} />Vérifié
                            </span>
                          )}
                        </p>
                        {review.created_at && (
                          <p className="text-white/25 text-xs">
                            {new Date(review.created_at).toLocaleDateString(lang === 'ar' ? 'ar-DZ' : lang === 'en' ? 'en-GB' : es(lang, 'fr-FR'), { month: 'long', year: 'numeric' })}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              <div className="text-center mb-16">
                {shown < reviews.length && (
                  <button onClick={() => setShown(n => n + 12)} className="btn-outline px-7 py-3 text-sm">
                    {lang === 'ar' ? 'عرض المزيد من التقييمات' : lang === 'en' ? 'Show more reviews' : es(lang, "Voir plus d'avis")} ({reviews.length - shown})
                  </button>
                )}
              </div>
              </>
            )}

            {/* Submit form */}
            <div className="max-w-xl mx-auto">
              <div className="relative">
                <div className="relative gold-frame rounded-3xl p-6 md:p-8">
                  <div className="flex items-center gap-3 mb-7">
                    <div className="w-10 h-10 bg-gold-500/10 border border-gold-500/20 rounded-xl flex items-center justify-center">
                      <MessageSquarePlus size={18} className="text-gold-400" />
                    </div>
                    <div>
                      <h2 className="font-display text-xl font-bold text-white">{t('rv.leave')}</h2>
                      <p className="text-white/30 text-xs">{t('rv.share')}</p>
                    </div>
                  </div>

                  {submitted ? (
                    <div className="text-center py-8">
                      <div className="relative inline-block mb-6">
                        <div className="absolute inset-0 bg-gold-500/20 rounded-full blur-xl" />
                        <div className="relative w-16 h-16 bg-gold-500/10 border border-gold-500/30 rounded-full flex items-center justify-center">
                          <Check size={28} className="text-gold-400" />
                        </div>
                      </div>
                      <h3 className="text-white font-semibold text-lg mb-2">{t('rv.thanks')}</h3>
                      <p className="text-white/35 text-sm">Votre témoignage sera publié après validation par notre équipe.</p>
                    </div>
                  ) : (
                    <div className="space-y-5">
                      <div>
                        <label className="label-dark">{t('rv.name')}</label>
                        <input aria-label={t('rv.name_ph')}
                          type="text"
                          value={form.client_name}
                          onChange={e => setForm(f => ({ ...f, client_name: e.target.value }))}
                          placeholder={t('rv.name_ph')}
                          className="input-dark"
                        />
                      </div>

                      <div>
                        <label className="label-dark">{t('rv.note')}</label>
                        <div className="flex items-center gap-2 py-1">
                          {[1, 2, 3, 4, 5].map(star => (
                            <button
                              key={star}
                              type="button"
                              onClick={() => setForm(f => ({ ...f, rating: star }))}
                              onMouseEnter={() => setHovered(star)}
                              onMouseLeave={() => setHovered(0)}
                              className="p-1 rounded-lg transition-all duration-150 hover:scale-125"
                              aria-label={lang === 'ar' ? `${star} / 5 نجوم` : lang === 'en' ? `${star} star${star > 1 ? 's' : ''}` : lang === 'es' ? `${star} estrella${star > 1 ? 's' : ''}` : `${star} étoile${star > 1 ? 's' : ''}`}
                            >
                              <Star
                                size={28}
                                className={`transition-colors duration-150 ${
                                  star <= (hovered || form.rating) ? 'text-gold-500 fill-gold-500' : 'text-white/30'
                                }`}
                              />
                            </button>
                          ))}
                          <span className="text-white/40 text-sm ms-2">
                            {(hovered || form.rating)} / 5
                          </span>
                        </div>
                      </div>

                      <div>
                        <label className="label-dark">{t('rv.comment')}</label>
                        <textarea aria-label={t('rv.comment_ph')}
                          value={form.comment}
                          onChange={e => setForm(f => ({ ...f, comment: e.target.value }))}
                          rows={4}
                          placeholder={t('rv.comment_ph')}
                          className="input-dark resize-none"
                        />
                      </div>

                      <button
                        onClick={handleSubmit}
                        disabled={submitting}
                        className="btn-gold w-full py-3.5 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {submitting ? (
                          <><Loader2 size={16} className="animate-spin" /> Envoi...</>
                        ) : (
                          <><Check size={15} /> {t('rv.submit')}</>
                        )}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
        <Footer />
      </div>
    </>
  );
}

export async function getStaticProps() {
  try {
    if (!supabase) return { props: { reviews: [] }, revalidate: 30 };
    const { data: reviews } = await supabase.from('reviews').select('id, client_name, rating, comment, approved, verified, created_at').eq('approved', true).order('created_at', { ascending: false });
    return { props: { reviews: reviews || [], google: await googleReviews() }, revalidate: 30 };
  } catch {
    return { props: { reviews: [] }, revalidate: 30 };
  }
}

