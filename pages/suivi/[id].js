import { es } from '../../lib/es';
import Head from 'next/head';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import { Car, Calendar, Check, Clock, X, MessageCircle, Home, Phone, FileSignature, Camera, Wallet, ShieldCheck, AlertTriangle, Download, PenLine, CalendarPlus, ClipboardList, Plane, MapPin, LifeBuoy, Star, FileDown, UserPlus, Share2, RotateCcw, PlaneLanding } from 'lucide-react';
import Navbar from '../../components/Navbar';
import Footer from '../../components/Footer';
import { useSettings, waNumber } from '../../lib/settings';
import { localizeValue, useLang } from '../../lib/i18n';
import { rentalDays } from '../../lib/date';
import { condFor, condLines, passportFor } from '../../lib/rules';
import { daysTxt } from '../../lib/agencies';
import { CAL, googleUrl, spaceLink } from '../../lib/clientSpace';

const sevColor = { grave: '#ef4444', moyen: '#f59e0b', leger: '#eab308', aucun: '#22c55e' };
const curSym = (c) => (c === 'DZD' || c === 'DA' ? 'DA' : '€');
const money = (n) => Number(n || 0).toLocaleString('fr-FR');

const STEPS = [
  { key: 'PENDING',   labels: { fr: 'Demande reçue', ar: 'تم استلام الطلب', en: 'Request received' }, icon: Clock },
  { key: 'DEPOSIT',   labels: { fr: 'Acceptée', ar: 'مقبول', en: 'Accepted' }, icon: Check },
  { key: 'ACCEPTED',  labels: { fr: 'Voiture bloquée', ar: 'السيارة محجوزة', en: 'Car reserved' }, icon: ShieldCheck },
  { key: 'ACTIVE',    labels: { fr: 'En cours', ar: 'جارية', en: 'Ongoing' }, icon: Car },
  { key: 'COMPLETED', labels: { fr: 'Terminée', ar: 'منتهية', en: 'Completed' }, icon: Check },
];

const STATUS_INFO = {
  PENDING:   { labels: { fr: 'En attente de confirmation', ar: 'في انتظار التأكيد', en: 'Awaiting confirmation' }, color: 'text-amber-400', bg: 'bg-amber-500/10 border-amber-500/20', step: 0 },
  DEPOSIT:   { labels: { fr: 'Acceptée, acompte attendu', ar: 'مقبول، في انتظار العربون', en: 'Accepted, deposit awaited' }, color: 'text-amber-400', bg: 'bg-amber-500/10 border-amber-500/20', step: 1 },
  ACCEPTED:  { labels: { fr: 'Réservation confirmée', ar: 'تم تأكيد الحجز', en: 'Booking confirmed' }, color: 'text-emerald-400', bg: 'bg-emerald-500/10 border-emerald-500/20', step: 2 },
  CONFIRMED: { labels: { fr: 'Réservation confirmée', ar: 'تم تأكيد الحجز', en: 'Booking confirmed' }, color: 'text-emerald-400', bg: 'bg-emerald-500/10 border-emerald-500/20', step: 2 },
  ACTIVE:    { labels: { fr: 'Location en cours', ar: 'الإيجار جارٍ', en: 'Rental in progress' }, color: 'text-blue-400', bg: 'bg-blue-500/10 border-blue-500/20', step: 3 },
  COMPLETED: { labels: { fr: 'Location terminée', ar: 'انتهى الإيجار', en: 'Rental completed' }, color: 'text-white/50', bg: 'bg-white/5 border-white/10', step: 4 },
  REJECTED:  { labels: { fr: 'Indisponible à ces dates', ar: 'غير متوفّر في هذه التواريخ', en: 'Unavailable on these dates' }, color: 'text-red-400', bg: 'bg-red-500/10 border-red-500/20', step: -1 },
  CANCELLED: { labels: { fr: 'Réservation annulée', ar: 'تم إلغاء الحجز', en: 'Booking cancelled' }, color: 'text-white/70', bg: 'bg-white/5 border-white/10', step: -1 },
};

export default function SuiviPage() {
  const router   = useRouter();
  const settings = useSettings(), WHATSAPP = waNumber(settings);
  const { lang, setAgency, rules } = useLang();
  const ar = lang === 'ar', en = lang === 'en';
  const L = (fr, arT, enT) => (ar ? arT : en ? enT : es(lang, fr));
  const { id }   = router.query;
  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [docs, setDocs] = useState(null);
  const [lightbox, setLightbox] = useState(null);
  const [pdf, setPdf] = useState('');
  const ua = typeof navigator === 'undefined' ? '' : navigator.userAgent, ios = /iPhone|iPad|iPod/i.test(ua), android = /Android/i.test(ua);

  // Documents client (paiement, état des lieux, contrat) — via API service-role
  useEffect(() => {
    if (!id) return;
    fetch(`/api/booking-documents?id=${id}`)
      .then(r => r.json())
      .then(d => { if (d?.ok) setDocs(d); })
      .catch(() => {});
  }, [id]);

  useEffect(() => {
    if (!id) return;
    let on = true;
    const load = () => fetch(`/api/suivi?id=${encodeURIComponent(id)}`).then(async r => {
      if (!on) return;
      if (r.ok) { const b = await r.json(); setAgency(b.city || null); setBooking(b); setLoading(false); } else if (r.status === 404) { setNotFound(true); setLoading(false); }
    }).catch(() => {});   // réseau coupé : on réessaie au prochain passage
    load();
    const t = setInterval(() => { if (!document.hidden) load(); }, 30000);   // le statut se met à jour tout seul
    return () => { on = false; clearInterval(t); };
  }, [id]);

  if (loading) return (
    <div className="grain min-h-screen bg-[#0e0e0e] flex items-center justify-center">
      <div className="w-8 h-8 border-2 border-gold-500 border-t-transparent rounded-full animate-spin" />
    </div>
  );

  if (notFound) return (
    <div className="grain min-h-screen bg-[#0e0e0e] flex flex-col items-center justify-center px-5 text-center">
      <p className="text-6xl font-black text-white/10 mb-4">404</p>
      <Head><title>{`${L('Réservation introuvable', 'الحجز غير موجود', 'Booking not found')} — Fik Conciergerie`}</title></Head>
      <h1 className="text-white font-semibold mb-2">{L('Réservation introuvable', 'الحجز غير موجود', 'Booking not found')}</h1>
      <p className="text-white/55 text-sm mb-8">{L('Vérifiez le lien reçu par WhatsApp.', 'تحقّق من الرابط المُستلَم عبر واتساب.', 'Check the link received via WhatsApp.')}</p>
      <div className="flex flex-col sm:flex-row gap-3">
        <a href={`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(L('Bonjour, mon lien de réservation ne s\'ouvre pas.', 'مرحباً، رابط حجزي لا يفتح.', 'Hello, my booking link does not open.'))}`} target="_blank" rel="noopener noreferrer" className="btn-gold px-6 py-3"><MessageCircle size={15} />WhatsApp</a>
        <Link href="/" className="btn-outline px-6 py-3"><Home size={15} />{L('Accueil', 'الرئيسية', 'Home')}</Link>
      </div>
    </div>
  );

  const wait = !!booking.wait;   // acceptée, mais la voiture n'est bloquée qu'une fois l'acompte reçu
  const status = (wait && STATUS_INFO.DEPOSIT) || STATUS_INFO[booking.status] || STATUS_INFO.PENDING;
  const currentStep = status.step;
  const isRejected = booking.status === 'REJECTED' || booking.status === 'CANCELLED';

  const days = (() => {
    if (!booking.start_date || !booking.end_date) return 0;
    if (Number(booking.nb_days) > 0) return Number(booking.nb_days);
    return rentalDays(booking.start_date, booking.end_date);
  })();

  const wref = booking.id?.substring(0, 8).toUpperCase();
  const whatsappMsg = L(`Bonjour Fik Conciergerie, je souhaite avoir des informations sur ma réservation #${wref}.`, `السلام عليكم، أريد معلومات عن حجزي #${wref}.`, `Hello Fik Conciergerie, I would like some information about my booking #${wref}.`);
  const waTo = (txt) => `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(txt)}`;
  const ref = wref;
  const dmy = (iso) => (iso ? new Date(`${String(iso).slice(0, 10)}T12:00:00`).toLocaleDateString(ar ? 'ar-DZ' : en ? 'en-GB' : lang === 'es' ? 'es-ES' : 'fr-FR', { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' }) : '—');
  const confirmed = !wait && (booking.status === 'ACCEPTED' || booking.status === 'CONFIRMED'), active = booking.status === 'ACTIVE', completed = booking.status === 'COMPLETED';
  const left = booking.start_date ? Math.round((Date.parse(`${String(booking.start_date).slice(0, 10)}T12:00:00Z`) - Date.parse(`${new Date().toLocaleDateString('en-CA')}T12:00:00Z`)) / 86400000) : -1;
  const airport = booking.pickup === 'airport', placeName = (k) => (k === 'airport' ? L('Aéroport', 'المطار', 'Airport') : L('Agence', 'الوكالة', 'Agency'));
  const mapHref = booking.city ? settings.maps_url : airport ? 'https://www.google.com/maps/search/?api=1&query=A%C3%A9roport+Oran+Ahmed+Ben+Bella' : settings.maps_url;
  const calHref = googleUrl({ id: booking.id, car: booking.cars?.name, start_date: booking.start_date, end_date: booking.end_date }, lang, airport && !booking.city ? (CAL[lang] || CAL.fr).air : '');
  // Envoyer la réservation à la personne qui voyage avec lui (menu de partage du téléphone, sinon WhatsApp)
  const share = async () => {
    const url = spaceLink(booking.id, lang), text = `${booking.cars?.name || 'Fik Conciergerie'} · ${dmy(booking.start_date)} → ${dmy(booking.end_date)}`;
    if (navigator.share) { try { await navigator.share({ title: 'Fik Conciergerie', text, url }); return; } catch (e) { if (e?.name === 'AbortError') return; } }
    window.open(`https://wa.me/?text=${encodeURIComponent(`${text}\n${url}`)}`, '_blank');
  };
  const getVoucher = async () => {
    setPdf('busy');
    try { (await (await import('../../lib/voucher')).voucherPdf(booking, docs?.payment, lang, spaceLink(booking.id, lang), { settings, whatsapp: WHATSAPP, terms: condLines(condFor(rules, booking.car_id), ar ? 'en' : ['en', 'es'].includes(lang) ? lang : 'fr'), keeps: passportFor(rules, booking.car_id) })).save(`reservation-fik-${ref}.pdf`); setPdf(''); }
    catch { setPdf('err'); }
  };
  const btnCls = 'flex items-center justify-center gap-2 w-full min-h-[48px] px-3 py-2 text-center border border-gold-500/30 bg-gold-500/[0.06] hover:bg-gold-500/10 text-gold-300 font-semibold rounded-xl transition-colors';
  const goldCls = 'flex items-center justify-center gap-2 w-full min-h-[50px] px-3 bg-gold-500 hover:bg-gold-400 text-noir-950 font-bold rounded-xl transition-colors';
  const statusLabel = (status.labels && status.labels[lang]) || es(lang, status.labels?.fr) || '';

  return (
    <>
      <Head><title>{`${L('Suivi réservation', 'تتبّع الحجز', 'Booking tracking')} — Fik Conciergerie`}</title></Head>
      <div className="grain min-h-screen bg-[#0e0e0e]" dir={ar ? 'rtl' : 'ltr'}>
        <Navbar />
        <div className="pt-24 pb-16 px-5 max-w-lg mx-auto">

          {/* Header */}
          <div className="text-center mb-8">
            <span className="section-badge mb-4 inline-block">{L('Espace client', 'فضاء الزبون', 'Client space')}</span>
            <h1 className="font-display text-3xl font-bold text-white mb-1">{L('Votre réservation', 'حجزك', 'Your booking')}</h1>
            <p className="text-white/55 text-sm font-mono">#{booking.id?.substring(0,8).toUpperCase()}</p>
          </div>

          {/* Status card */}
          <div className={`border rounded-2xl p-5 mb-6 text-center ${status.bg}`}>
            <div className={`text-lg font-bold mb-1 ${status.color}`}>{statusLabel}</div>
            {booking.status === 'PENDING' && (
              <p className="text-white/60 text-sm">{L('Notre équipe vous répond sur WhatsApp sous 1 h pour confirmer.', 'سيتواصل معك فريقنا عبر واتساب خلال ساعة للتأكيد.', 'Our team will reply on WhatsApp within 1 hour to confirm.')}</p>
            )}
            {confirmed && (
              <p className="text-white/60 text-sm">{L('Votre réservation est validée. Bonne location !', 'تم تأكيد حجزك. رحلة سعيدة!', 'Your booking is confirmed. Enjoy!')}</p>
            )}
            {confirmed && left >= 0 && (
              <p className="text-emerald-300 text-sm font-semibold mt-2">{left === 0 ? L("Votre location commence aujourd'hui", 'كراؤك يبدأ اليوم', 'Your rental starts today') : left === 1 ? L('Votre location commence demain', 'كراؤك يبدأ غداً', 'Your rental starts tomorrow') : L(`Départ dans ${left} jours`, `الانطلاق بعد ${left} ${left <= 10 ? 'أيام' : 'يوماً'}`, `Pick-up in ${left} days`)}</p>
            )}
            {wait && (
              <>
                <p className="text-white/70 text-sm leading-relaxed">{L("Nous pouvons prendre votre réservation. Le véhicule sera bloqué à votre nom dès réception de l'acompte, déduit du total.", 'يمكننا قبول حجزك. ستُحجز السيارة باسمك فور استلام العربون، ويُخصم من المجموع.', 'We can take your booking. The vehicle will be reserved in your name as soon as we receive the deposit, deducted from the total.')}</p>
                {booking.deposit > 0 && <p className="text-amber-300 text-xl font-bold mt-3">{L('Acompte', 'العربون', 'Deposit')} : {money(booking.deposit)} {curSym(booking.currency)}</p>}
                <div className="mt-4 space-y-2">
                  <a href={waTo(L(`Bonjour, réservation #${ref} : je souhaite verser l'acompte. Pouvez-vous m'envoyer vos coordonnées bancaires ?`, `السلام عليكم، الحجز #${ref}: أريد دفع العربون. هل يمكنكم إرسال معلوماتكم البنكية؟`, `Hello, booking #${ref}: I would like to pay the deposit. Could you send me your bank details?`))} target="_blank" rel="noopener noreferrer" className={goldCls}><Wallet size={17} />{L("Verser l'acompte", 'دفع العربون', 'Pay the deposit')}</a>
                  <a href={waTo(L(`Bonjour, réservation #${ref} : j'ai envoyé l'acompte, voici la preuve du virement.`, `السلام عليكم، الحجز #${ref}: أرسلت العربون، هذا إثبات التحويل.`, `Hello, booking #${ref}: I have sent the deposit, here is the proof of transfer.`))} target="_blank" rel="noopener noreferrer" className={btnCls}><Check size={17} />{L("J'ai envoyé l'acompte", 'أرسلت العربون', 'I have sent the deposit')}</a>
                </div>
              </>
            )}
            {booking.status === 'CANCELLED' && (
              <p className="text-white/60 text-sm">{L('Une question ? Écrivez-nous sur WhatsApp.', 'لديك سؤال؟ راسلنا عبر واتساب.', 'Any question? Message us on WhatsApp.')}</p>
            )}
            {booking.status === 'REJECTED' && (
              <p className="text-white/60 text-sm">{L("Nous ne sommes pas disponibles à ces dates. Contactez-nous pour d'autres dates.", 'لسنا متاحين في هذه التواريخ. تواصل معنا لتواريخ أخرى.', 'We are not available on these dates. Contact us for other dates.')}</p>
            )}
          </div>

          {/* Étapes */}
          {!isRejected && (
            <ol className="flex items-start mb-8">
              {STEPS.map((step, i) => {
                const Icon = step.icon, done = i <= currentStep, current = i === currentStep;
                return (
                  <li key={step.key} aria-current={current ? 'step' : undefined} className="relative flex flex-col items-center gap-2 flex-1">
                    {i > 0 && <span aria-hidden="true" className={`absolute top-4 end-1/2 w-full h-0.5 ${done ? 'bg-gold-500' : 'bg-white/15'}`} />}
                    <span className={`relative z-10 w-8 h-8 rounded-full flex items-center justify-center border-2 ${done ? 'bg-gold-500 border-gold-500' : 'bg-[#0e0e0e] border-white/25'} ${current ? 'ring-2 ring-gold-500/30 ring-offset-2 ring-offset-[#0e0e0e]' : ''}`}>
                      <Icon size={14} className={done ? 'text-noir-950' : 'text-white/50'} />
                    </span>
                    <span className={`text-[11px] text-center leading-tight ${done ? 'text-gold-400' : 'text-white/55'}`}>{(step.labels && step.labels[lang]) || es(lang, step.labels?.fr)}</span>
                  </li>
                );
              })}
            </ol>
          )}

          {/* Car */}
          {booking.cars && (
            <div className="bg-[#141414] border border-white/[0.06] rounded-2xl overflow-hidden mb-5">
              {booking.cars.image_url && (
                <div className="aspect-video w-full overflow-hidden">
                  <img src={booking.cars.image_url} alt={booking.cars.name} className="w-full h-full object-cover" />
                </div>
              )}
              <div className="p-4">
                <h2 className="text-white font-bold text-lg">{booking.cars.name}</h2>
                <p className="text-white/55 text-sm capitalize">{localizeValue(booking.cars.category, lang)} · {booking.cars.seats} {L('places', 'مقاعد', 'seats')} · {localizeValue(booking.cars.fuel, lang)}</p>
              </div>
            </div>
          )}

          {/* Details */}
          <div className="bg-[#141414] border border-white/[0.06] rounded-2xl p-5 mb-5 space-y-3">
            <p className="text-white/55 text-xs uppercase tracking-widest font-medium">{L('Détails', 'التفاصيل', 'Details')}</p>
            {[
              [L('Client', 'العميل', 'Client'),  booking.client_name],
              [L('Départ', 'الانطلاق', 'Pick-up'),  dmy(booking.start_date)],
              [L('Retour', 'الإرجاع', 'Return'),  dmy(booking.end_date)],
              booking.pickup && [L('Lieu de prise', 'مكان الاستلام', 'Pick-up place'), placeName(booking.pickup)],
              booking.dropoff && [L('Lieu de retour', 'مكان الإرجاع', 'Return place'), placeName(booking.dropoff)],
              [L('Durée', 'المدة', 'Duration'),   daysTxt(days, lang)],
              [booking.status === 'PENDING' ? L('Total estimé', 'المجموع التقديري', 'Estimated total') : L('Total', 'المجموع', 'Total'),   booking.final_price ? `${money(booking.final_price)} ${curSym(booking.currency)}` : L('À confirmer', 'للتأكيد', 'To confirm')],
            ].filter(Boolean).map(([label, value]) => (
              <div key={label} className="flex justify-between gap-4 text-sm">
                <span className="text-white/55 flex-shrink-0">{label}</span>
                <span className="text-white font-medium text-end">{value}</span>
              </div>
            ))}
          </div>

          {/* ── À préparer + agenda (réservation confirmée, avant le départ) ── */}
          {confirmed && (
            <div className="bg-[#141414] border border-gold-500/25 rounded-2xl p-5 mb-5">
              <div className="flex items-center gap-2 mb-4">
                <ClipboardList size={15} className="text-gold-400" />
                <h2 className="text-white/90 text-sm font-semibold">{L('À préparer avant le départ', 'ما يجب تحضيره قبل الانطلاق', 'Before pick-up')}</h2>
              </div>
              <ul className="space-y-3 text-sm text-white/80">
                {[
                  passportFor(rules, booking.car_id) ? L('Votre passeport : il est gardé pendant la location.', 'جواز سفرك: يُحفظ خلال مدة الكراء.', 'Your passport: it is kept during the rental.') : L('Votre passeport : il est vérifié puis rendu.', 'جواز سفرك: يُرجع بعد التحقق.', 'Your passport: it is checked and returned.'),
                  L('Le permis de conduire de chaque conducteur.', 'رخصة سياقة كل سائق.', 'The driving licence of every driver.'),
                  docs?.payment?.remaining > 0 && `${L('Le reste à payer', 'المبلغ المتبقّي', 'The remaining balance')} : ${money(docs.payment.remaining)} ${curSym(docs.currency)}.`,
                  !booking.flight && L("Vous arrivez en avion ? Envoyez-nous votre numéro de vol sur WhatsApp.", 'قادم بالطائرة؟ أرسل لنا رقم رحلتك عبر واتساب.', 'Flying in? Send us your flight number on WhatsApp.'),
                ].filter(Boolean).map((x) => <li key={x} className="flex gap-2.5"><Check size={15} className="text-gold-400 flex-shrink-0 mt-0.5" /><span>{x}</span></li>)}
              </ul>
              <p className="mt-5 mb-2 flex items-center gap-2 text-white/80 text-sm font-semibold"><CalendarPlus size={16} className="text-gold-400" />{L('Ajouter à mon agenda', 'أضف إلى تقويمي', 'Add to my calendar')}</p>
              <div className="grid grid-cols-2 gap-2">
                <a href={`/api/ics?id=${booking.id}&lang=${lang}`} className={`${btnCls} ${android ? 'order-2' : ''}`}>{ios ? L('Calendrier iPhone', 'تقويم iPhone', 'iPhone Calendar') : 'iPhone / Outlook'}</a>
                <a href={calHref} target="_blank" rel="noopener noreferrer" className={btnCls}>{L('Google Agenda', 'تقويم Google', 'Google Calendar')}</a>
              </div>
              <div className="mt-2 space-y-2">
                {left === 0 && booking.pickup !== 'agency' && (
                  <a href={waTo(L(`Bonjour, réservation #${ref} : j'ai atterri, je récupère mes bagages.`, `السلام عليكم، الحجز #${ref}: وصلت، راني نجيب الحقائب.`, `Hello, booking #${ref}: I have landed and I am collecting my luggage.`))} target="_blank" rel="noopener noreferrer" className={btnCls}><PlaneLanding size={17} />{L("J'ai atterri, prévenir l'agence", 'وصلت، أخبر الوكالة', "I've landed, tell the agency")}</a>
                )}
                {!booking.flight && booking.pickup !== 'agency' && (
                  <a href={waTo(L(`Bonjour, réservation #${ref} : mon numéro de vol est `, `السلام عليكم، الحجز #${ref}: رقم رحلتي هو `, `Hello, booking #${ref}: my flight number is `))} target="_blank" rel="noopener noreferrer" className={btnCls}><Plane size={17} />{L('Envoyer mon numéro de vol', 'إرسال رقم رحلتي', 'Send my flight number')}</a>
                )}
                {booking.pickup && mapHref && (!airport || !booking.city) && (
                  <a href={mapHref} target="_blank" rel="noopener noreferrer" className={btnCls}><MapPin size={17} />{airport ? L("Itinéraire vers l'aéroport", 'الطريق إلى المطار', 'Directions to the airport') : L("Itinéraire vers l'agence", 'الطريق إلى الوكالة', 'Directions to the agency')}</a>
                )}
              </div>
            </div>
          )}

          {/* ── Bon de réservation, puis gestes utiles pendant et après la location ── */}
          {(confirmed || active || completed) && (
            <div className="space-y-2 mb-5">
              {active && <>
                <a href={waTo(L(`Bonjour, réservation #${ref} : je voudrais prolonger ma location jusqu'au `, `السلام عليكم، الحجز #${ref}: أريد تمديد الكراء إلى غاية `, `Hello, booking #${ref}: I would like to extend my rental until `))} target="_blank" rel="noopener noreferrer" className={btnCls}><CalendarPlus size={17} />{L('Demander une prolongation', 'طلب تمديد الكراء', 'Ask to extend my rental')}</a>
                <a href={waTo(L(`Bonjour, réservation #${ref} : j'ai besoin d'aide avec la voiture. `, `السلام عليكم، الحجز #${ref}: أحتاج مساعدة بخصوص السيارة. `, `Hello, booking #${ref}: I need help with the car. `))} target="_blank" rel="noopener noreferrer" className={btnCls}><LifeBuoy size={17} />{L("Besoin d'aide sur la route", 'مساعدة على الطريق', 'Help on the road')}</a>
              </>}
              {completed && <Link href={`/avis/${booking.id}`} className={goldCls}><Star size={17} />{L('Donner mon avis', 'إبداء رأيي', 'Leave a review')}</Link>}
              <button type="button" onClick={getVoucher} disabled={pdf === 'busy'} className={completed ? btnCls : goldCls}><FileDown size={17} />{pdf === 'busy' ? L('Préparation du PDF…', 'جارٍ تحضير الملف…', 'Preparing the PDF…') : pdf === 'err' ? L('Échec, touchez pour réessayer', 'فشل، المس لإعادة المحاولة', 'Failed, tap to retry') : L('Mon bon de réservation (PDF)', 'وصل الحجز (PDF)', 'My booking voucher (PDF)')}</button>
              {(confirmed || active) && <div className="grid grid-cols-2 gap-2">
                <a href="/api/contact" className={btnCls}><UserPlus size={17} className="shrink-0" />{L('Enregistrer notre contact', 'حفظ رقمنا', 'Save our contact')}</a>
                <button type="button" onClick={share} className={btnCls}><Share2 size={17} className="shrink-0" />{L('Partager avec un proche', 'مشاركة مع قريب', 'Share with family')}</button>
              </div>}
            </div>
          )}

          {/* ── Paiement ───────────────────────────────────────── */}
          {booking.status !== 'PENDING' && !isRejected && docs?.payment && (docs.payment.finalPrice > 0 || docs.payment.totalPaid > 0) && (
            <div className="bg-[#141414] border border-white/[0.06] rounded-2xl p-5 mb-5">
              <div className="flex items-center gap-2 mb-4">
                <Wallet size={15} className="text-gold-400" />
                <p className="text-white/70 text-sm font-semibold">{L('Paiement', 'الدفع', 'Payment')}</p>
              </div>
              <div className="space-y-2.5 text-sm">
                {docs.payment.finalPrice > 0 && (
                  <div className="flex justify-between"><span className="text-white/55">{L('Total location', 'إجمالي الإيجار', 'Rental total')}</span>
                    <span className="text-white font-medium">{money(docs.payment.finalPrice)} {curSym(docs.currency)}</span></div>
                )}
                {docs.payment.depositPaid > 0 && docs.payment.depositPaid !== docs.payment.totalPaid && (
                  <div className="flex justify-between"><span className="text-white/55">{L('Acompte versé', 'العربون المدفوع', 'Deposit paid')}</span>
                    <span className="text-emerald-400 font-medium">{money(docs.payment.depositPaid)} {curSym(docs.currency)}</span></div>
                )}
                <div className="flex justify-between"><span className="text-white/55">{L('Déjà payé', 'المدفوع', 'Already paid')}</span>
                  <span className="text-emerald-400 font-medium">{money(docs.payment.totalPaid)} {curSym(docs.currency)}</span></div>
                {docs.payment.remaining !== null && (
                  <div className="flex justify-between pt-2.5 border-t border-white/[0.06]">
                    <span className="text-white/50 font-semibold">{L('Reste à payer', 'المتبقّي', 'Remaining')}</span>
                    <span className={`font-bold ${docs.payment.remaining > 0 ? 'text-amber-400' : 'text-emerald-400'}`}>
                      {docs.payment.remaining > 0 ? `${money(docs.payment.remaining)} ${curSym(docs.currency)}` : L('Soldé ✓', 'مُسدَّد ✓', 'Settled ✓')}
                    </span>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ── Contrat / signature électronique ───────────────── */}
          {docs?.contract && (
            <div className="bg-[#141414] border border-white/[0.06] rounded-2xl p-5 mb-5">
              <div className="flex items-center gap-2 mb-4">
                <FileSignature size={15} className="text-gold-400" />
                <p className="text-white/70 text-sm font-semibold">{L('Contrat de location', 'عقد الإيجار', 'Rental contract')}</p>
              </div>
              {docs.contract.signed ? (
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-emerald-500/15 flex items-center justify-center shrink-0">
                    <ShieldCheck size={16} className="text-emerald-400" />
                  </div>
                  <div className="flex-1">
                    <p className="text-emerald-400 text-sm font-semibold">{L('Contrat signé', 'تم توقيع العقد', 'Contract signed')}</p>
                    {docs.contract.signedAt && (
                      <p className="text-white/55 text-xs">{L('le', 'بتاريخ', 'on')} {new Date(docs.contract.signedAt).toLocaleDateString(ar ? 'ar' : en ? 'en-GB' : es(lang, 'fr-FR'))}</p>
                    )}
                  </div>
                  {docs.contract.signatureUrl && (
                    <a href={docs.contract.signatureUrl} target="_blank" rel="noopener noreferrer"
                      className="text-white/60 hover:text-gold-400 p-2"><Download size={16} /></a>
                  )}
                </div>
              ) : docs.contract.signLink ? (
                <a href={docs.contract.signLink} target="_blank" rel="noopener noreferrer"
                  className="flex items-center justify-center gap-2 w-full bg-gold-500 hover:bg-gold-400 text-noir-950 font-semibold py-3 rounded-xl transition-colors">
                  <PenLine size={16} />{L('Signer mon contrat', 'توقيع عقدي', 'Sign my contract')}
                </a>
              ) : (
                <p className="text-white/55 text-sm">{L('En attente de préparation par notre équipe.', 'في انتظار التحضير من قِبل فريقنا.', 'Awaiting preparation by our team.')}</p>
              )}
            </div>
          )}

          {/* ── État des lieux avant / après (photos + dégâts) ──── */}
          {docs?.inspections?.length > 0 && (
            <div className="bg-[#141414] border border-white/[0.06] rounded-2xl p-5 mb-5">
              <div className="flex items-center gap-2 mb-4">
                <Camera size={15} className="text-gold-400" />
                <p className="text-white/70 text-sm font-semibold">{L('État des lieux', 'محضر الحالة', 'Condition report')}</p>
              </div>
              <div className="space-y-5">
                {docs.inspections.map((insp, ix) => (
                  <div key={ix}>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-bold uppercase tracking-wider text-white/60">
                        {insp.type === 'after' ? L('Au retour', 'عند الإرجاع', 'On return') : L('Au départ', 'عند الانطلاق', 'At pick-up')}
                      </span>
                      {insp.accident && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-red-400 bg-red-500/10 px-2 py-0.5 rounded-md">
                          <AlertTriangle size={10} /> {L('Accident signalé', 'حادث مُبلَّغ عنه', 'Accident reported')}
                        </span>
                      )}
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      {insp.photos.map((url, pi) => (
                        <button key={pi} onClick={() => setLightbox(url)}
                          className="relative aspect-[4/3] rounded-xl overflow-hidden border border-white/[0.06] group">
                          <img src={url} alt={`État ${insp.type}`} className="w-full h-full object-cover" />
                          {/* Marqueurs dégâts (boîtes normalisées 0..1) */}
                          {insp.boxes.filter(b => (b.photo_index ?? 0) === pi).map((b, bi) => b.box && (
                            <span key={bi} className="absolute border-2 rounded"
                              style={{
                                left: `${b.box.x * 100}%`, top: `${b.box.y * 100}%`,
                                width: `${b.box.w * 100}%`, height: `${b.box.h * 100}%`,
                                borderColor: sevColor[b.severity] || '#f59e0b',
                              }} />
                          ))}
                        </button>
                      ))}
                    </div>
                    {insp.damages.length > 0 && (
                      <ul className="mt-2 space-y-1">
                        {insp.damages.slice(0, 5).map((d, di) => (
                          <li key={di} className="text-white/60 text-xs flex gap-1.5"><span className="text-amber-400">•</span>{d}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                ))}
              </div>
              <p className="text-white/55 text-[11px] mt-4 text-center">{L('Photos prises et analysées par Fik Conciergerie — transparence garantie.', 'صور مُلتقَطة ومُحلَّلة من Fik Conciergerie — شفافية مضمونة.', 'Photos taken and analysed by Fik Conciergerie — guaranteed transparency.')}</p>
            </div>
          )}

          {/* Lightbox plein écran */}
          {lightbox && (
            <div onClick={() => setLightbox(null)}
              className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4" role="dialog">
              <img src={lightbox} alt="" className="max-h-[85vh] max-w-full rounded-xl" />
              <button className="absolute top-5 end-5 text-white/70 p-2"><X size={24} /></button>
            </div>
          )}

          {/* Contact */}
          <a href={`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(whatsappMsg)}`}
            target="_blank" rel="noopener noreferrer"
            className="flex items-center justify-center gap-2 w-full bg-[#25D366] hover:bg-[#1ebe5a] text-[#062a14] font-semibold py-3.5 rounded-xl transition-colors shadow-[0_4px_16px_rgba(37,211,102,0.25)]">
            <MessageCircle size={17} />{L('Contacter Fik Conciergerie', 'تواصل مع Fik Conciergerie', 'Contact Fik Conciergerie')}
          </a>

          {/* Seul flux qui pré-remplit les infos client : après la location, ou pour d'autres dates si ce n'est pas possible */}
          {booking.car_id && (completed || isRejected) && (
            <Link href={`/reservation?car=${booking.car_id}&name=${encodeURIComponent(booking.client_name || '')}&phone=${encodeURIComponent(booking.client_phone || '')}`} className={`${btnCls} mt-3`}>
              <RotateCcw size={17} />{completed ? L('Relouer cette voiture', 'كراء نفس السيارة مرة أخرى', 'Rent this car again') : L("Choisir d'autres dates", 'اختيار تواريخ أخرى', 'Choose other dates')}
            </Link>
          )}

          <p className="text-center text-white/55 text-xs mt-4">
            {L('Cette page se met à jour toute seule.', 'تتحدّث هذه الصفحة تلقائياً.', 'This page updates by itself.')}
          </p>
        </div>
      </div>
      <Footer />
    </>
  );
}
