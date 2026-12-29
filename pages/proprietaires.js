import { getRules } from '../lib/rules';
import Head from 'next/head';
import { useState } from 'react';
import { Camera, MessageCircle, KeyRound, Sparkles, FileText, Eye, Check, ArrowRight, MapPin } from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import { useLang } from '../lib/i18n';
import { useSettings, waLink } from '../lib/settings';
import { trackEvent } from '../lib/tracker';

// 27/12 : page des propriétaires. Les pubs disent « L'annonce, les voyageurs, le ménage : c'est nous. Pas loué ? Tu ne paies rien. » : tout est ici, avec le formulaire.
// Même offre que celle envoyée par Dzaryx (gestion-biens.ts). Le pourcentage n'est pas affiché : il est dans le devis. Textes : [français, arabe, anglais, espagnol].
const X = {
  title: ['Gestion d’appartement à Oran pour propriétaires | Fik', 'تسيير الشقق في وهران للملّاك | Fik', 'Property management in Oran for owners | Fik', 'Gestión de pisos en Orán para propietarios | Fik'],
  desc: ['Confiez votre appartement ou villa à Oran : annonce, voyageurs, clés, ménage et relevé chaque mois. Pas loué, rien à payer. Idéal si vous vivez loin.', 'سلّمنا شقتك أو فيلتك في وهران: الإعلان، الزوار، المفاتيح، التنظيف وكشف شهري. غير مؤجّر؟ لا تدفع شيئاً.', 'Entrust us with your flat or villa in Oran: listing, guests, keys, cleaning and a monthly statement. Not rented, nothing to pay.', 'Confíenos su piso o villa en Orán: anuncio, viajeros, llaves, limpieza e informe mensual. Si no se alquila, no paga nada.'],
  place: ['Oran, Algérie', 'وهران، الجزائر', 'Oran, Algeria', 'Orán, Argelia'],
  h1a: ['Votre bien à Oran,', 'عقارك في وهران،', 'Your property in Oran,', 'Su inmueble en Orán,'], h1b: ['géré à votre place', 'نسيّره بدلاً عنك', 'managed for you', 'gestionado por usted'],
  intro: ['Votre appartement est vide ou vous vivez loin ? On s’occupe de l’annonce, des voyageurs et du ménage. Vous suivez tout à distance.', 'شقتك فارغة أو تعيش بعيداً؟ نتكفل بالإعلان والزوار والتنظيف، وأنت تتابع كل شيء عن بعد.', 'Is your flat empty, or do you live far away? We handle the listing, the guests and the cleaning. You follow everything remotely.', '¿Su piso está vacío o vive lejos? Nos ocupamos del anuncio, los viajeros y la limpieza. Usted lo sigue todo a distancia.'],
  cta: ['Confier mon bien', 'أسلّم عقاري', 'Entrust my property', 'Confiar mi inmueble'],
  wa: ['Bonjour Fik Conciergerie, je suis propriétaire à Oran et je souhaite vous confier mon bien.', 'السلام عليكم، أملك عقاراً في وهران وأريد أن أسلّمه لكم للتسيير.', 'Hello Fik Conciergerie, I own a property in Oran and would like you to manage it.', 'Hola Fik Conciergerie, soy propietario en Orán y quiero confiarles mi inmueble.'],
  zero: ['Pas loué, rien à payer', 'غير مؤجّر؟ لا تدفع شيئاً', 'Not rented, nothing to pay', 'Sin alquilar, nada que pagar'],
  zeroS: ['Notre commission se prend seulement sur les loyers encaissés. Elle est écrite dans votre devis, avant de commencer.', 'عمولتنا تؤخذ فقط من الإيجارات المحصّلة، وهي مكتوبة في عرضك قبل البدء.', 'Our commission is only taken on rent actually collected. It is written in your quote before we start.', 'Nuestra comisión se cobra solo sobre los alquileres cobrados. Está escrita en su presupuesto antes de empezar.'],
  what: ['Ce que l’on fait pour vous', 'ما نقوم به من أجلك', 'What we do for you', 'Lo que hacemos por usted'],
  how: ['Comment on commence', 'كيف نبدأ', 'How we start', 'Cómo empezamos'],
  form: ['Parlez-nous de votre bien', 'حدّثنا عن عقارك', 'Tell us about your property', 'Háblenos de su inmueble'], formS: ['On vous répond sur WhatsApp avec une offre écrite.', 'نجيبك عبر واتساب بعرض مكتوب.', 'We reply on WhatsApp with a written offer.', 'Le respondemos por WhatsApp con una oferta escrita.'],
  type: ['Votre bien', 'عقارك', 'Your property', 'Su inmueble'], goal: ['Vous voulez', 'تريد', 'You want to', 'Usted quiere'],
  area: ['Quartier', 'الحي', 'Neighbourhood', 'Barrio'], rooms: ['Nombre de pièces', 'عدد الغرف', 'Number of rooms', 'Número de habitaciones'],
  name: ['Votre nom', 'اسمك', 'Your name', 'Su nombre'], tel: ['Votre WhatsApp', 'رقم واتساب', 'Your WhatsApp', 'Su WhatsApp'],
  send: ['Envoyer', 'إرسال', 'Send', 'Enviar'], sending: ['Envoi…', 'جارٍ الإرسال…', 'Sending…', 'Enviando…'],
  need: ['Il manque votre nom ou un numéro WhatsApp complet.', 'ينقص اسمك أو رقم واتساب كامل.', 'Your name or a full WhatsApp number is missing.', 'Falta su nombre o un número de WhatsApp completo.'],
  fail: ['L’envoi n’a pas marché. Réessayez, ou écrivez-nous sur WhatsApp.', 'لم يتم الإرسال. حاول مجدداً أو راسلنا عبر واتساب.', 'It did not go through. Try again, or write to us on WhatsApp.', 'No se ha enviado. Inténtelo de nuevo o escríbanos por WhatsApp.'],
  ok: ['C’est bien reçu', 'وصلنا طلبك', 'We have received it', 'Recibido'], okS: ['On vous écrit sur WhatsApp pour préparer votre offre.', 'سنراسلك عبر واتساب لتحضير عرضك.', 'We will write to you on WhatsApp to prepare your offer.', 'Le escribiremos por WhatsApp para preparar su oferta.'],
};
const DO = [
  [Camera, ['L’annonce et les photos', 'الإعلان والصور', 'The listing and photos', 'El anuncio y las fotos'], ['On prépare l’annonce et on la met en ligne.', 'نحضّر الإعلان وننشره.', 'We prepare the listing and put it online.', 'Preparamos el anuncio y lo publicamos.']],
  [MessageCircle, ['Les voyageurs', 'الزوار', 'The guests', 'Los viajeros'], ['On répond aux messages et on gère les réservations.', 'نرد على الرسائل ونسيّر الحجوزات.', 'We answer messages and handle bookings.', 'Respondemos a los mensajes y gestionamos las reservas.']],
  [KeyRound, ['L’accueil et les clés', 'الاستقبال والمفاتيح', 'Welcome and keys', 'La acogida y las llaves'], ['On est sur place pour remettre et reprendre les clés.', 'نحن في عين المكان لتسليم المفاتيح واستلامها.', 'We are on site to hand over and collect the keys.', 'Estamos allí para entregar y recoger las llaves.']],
  [Sparkles, ['Le ménage', 'التنظيف', 'The cleaning', 'La limpieza'], ['Entre chaque séjour, le logement est nettoyé.', 'يُنظَّف المسكن بين كل إقامة وأخرى.', 'The place is cleaned between stays.', 'La vivienda se limpia entre cada estancia.']],
  [Eye, ['Un œil sur votre bien', 'عين على عقارك', 'An eye on your property', 'Un ojo en su inmueble'], ['Un souci ? On vous prévient avant de dépenser.', 'مشكلة؟ نخبرك قبل أي مصروف.', 'A problem? We tell you before spending.', '¿Un problema? Le avisamos antes de gastar.']],
  [FileText, ['Un relevé chaque mois', 'كشف كل شهر', 'A monthly statement', 'Un informe cada mes'], ['Loyers, frais et ce qui vous revient, noir sur blanc.', 'الإيجارات والمصاريف وما يعود إليك، مكتوبة بوضوح.', 'Rent, costs and what is yours, in writing.', 'Alquileres, gastos y lo que le corresponde, por escrito.']],
];
const HOW = [
  ['Vous nous décrivez votre bien, sur cette page ou sur WhatsApp.', 'تصف لنا عقارك، هنا أو عبر واتساب.', 'You describe your property here or on WhatsApp.', 'Nos describe su inmueble aquí o por WhatsApp.'],
  ['On passe le voir à Oran et on vous envoie une offre écrite.', 'نزوره في وهران ونرسل لك عرضاً مكتوباً.', 'We visit it in Oran and send you a written offer.', 'Lo visitamos en Orán y le enviamos una oferta escrita.'],
  ['Vous êtes d’accord : on prépare l’annonce et on s’occupe du reste.', 'إذا وافقت: نحضّر الإعلان ونتكفل بالباقي.', 'You agree: we prepare the listing and handle the rest.', 'Si está de acuerdo: preparamos el anuncio y nos ocupamos del resto.'],
];
const TYPES = [['Appartement', 'شقة', 'Flat', 'Piso'], ['Villa', 'فيلا', 'Villa', 'Villa'], ['Local', 'محل', 'Commercial unit', 'Local'], ['Plusieurs biens', 'عدة عقارات', 'Several properties', 'Varios inmuebles']];
const GOALS = [['Le louer à des voyageurs', 'كراؤه للزوار', 'Rent it to travellers', 'Alquilarlo a viajeros'], ['Le louer à l’année', 'كراؤه سنوياً', 'Rent it by the year', 'Alquilarlo por años'], ['Le vendre', 'بيعه', 'Sell it', 'Venderlo'], ['Je ne sais pas encore', 'لا أعرف بعد', 'I do not know yet', 'Aún no lo sé']];
const inp = 'w-full bg-white/[0.04] border border-white/[0.14] focus:border-gold-500/60 rounded-xl px-4 py-3 text-white text-base outline-none transition-colors';
const URL = 'https://fikconciergerie.com/proprietaires';

export default function Proprietaires() {
  const { lang } = useLang(), i = { fr: 0, ar: 1, en: 2, es: 3 }[lang] ?? 0, t = (k) => X[k][i], settings = useSettings();
  const [f, setF] = useState({ type: 0, goal: 0, area: '', rooms: '', name: '', tel: '' }), [st, setSt] = useState('');
  const set = (k) => (e) => { setF((s) => ({ ...s, [k]: e.target.value })); setSt(''); };
  const send = async (e) => {
    e.preventDefault();
    if (!f.name.trim() || f.tel.replace(/\D/g, '').length < 8) { setSt('need'); return; }
    setSt('sending');
    try {
      const r = await fetch('/api/lead', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ client_name: f.name.trim(), client_phone: f.tel.trim(), category: 'immo_gestion', criteria: `PROPRIÉTAIRE : ${TYPES[f.type][0]}, ${GOALS[f.goal][0].toLowerCase()}`, notes: [f.area && `Quartier : ${f.area.trim()}`, f.rooms && `Pièces : ${f.rooms.trim()}`].filter(Boolean).join(' · '), city: 'Oran', lang }) });
      if (!r.ok) throw new Error(); setSt('ok'); trackEvent('owner_lead', {});
    } catch { setSt('fail'); }
  };
  const picks = (k, list) => <div className="flex flex-wrap gap-2" role="group" aria-label={t(k)}>{list.map((x, n) => <button key={n} type="button" aria-pressed={f[k] === n} onClick={() => setF((s) => ({ ...s, [k]: n }))} className={`px-3.5 py-2.5 rounded-xl text-sm border transition-colors ${f[k] === n ? 'bg-gold-500 border-gold-500 text-noir-950 font-bold' : 'border-white/[0.14] text-white/75 hover:border-gold-500/40'}`}>{x[i]}</button>)}</div>;
  const schema = { '@context': 'https://schema.org', '@type': 'Service', name: 'Gestion de biens à Oran', description: X.desc[0], provider: { '@type': 'LocalBusiness', name: 'Fik Conciergerie', address: { '@type': 'PostalAddress', addressLocality: 'Oran', addressCountry: 'DZ' } }, areaServed: { '@type': 'City', name: 'Oran' }, url: URL };
  return (
    <>
      <Head>
        <title>{t('title')}</title><meta name="description" content={t('desc')} /><link rel="canonical" href={URL} key="canonical" />
        <meta property="og:title" content={t('title')} key="og-title" /><meta property="og:description" content={t('desc')} key="og-desc" />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }} />
      </Head>
      <div className="grain min-h-screen bg-[#0a0a0a]" dir={lang === 'ar' ? 'rtl' : 'ltr'}>
        <Navbar />
        <header className="relative pt-32 pb-16 px-5 overflow-hidden">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/import/appartement.jpg" alt="" fetchPriority="high" className="absolute inset-0 w-full h-full object-cover opacity-70" />
          <div className="absolute inset-0 bg-gradient-to-b from-[#0a0a0a]/85 via-[#0a0a0a]/60 to-[#0a0a0a]" />
          <div className="relative max-w-4xl mx-auto text-center">
            <p className="inline-flex items-center gap-2 text-gold-300 text-sm font-semibold mb-5"><MapPin size={14} />{t('place')}</p>
            <h1 className="font-display text-4xl md:text-6xl font-bold text-white leading-tight mb-5">{t('h1a')} <span className={`text-gold-gradient ${lang === 'ar' ? 'pb-1' : 'italic'}`}>{t('h1b')}</span></h1>
            <p className="text-white/85 max-w-2xl mx-auto text-base leading-relaxed mb-8">{t('intro')}</p>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <a href="#confier" className="btn-gold py-3.5 px-7 inline-flex items-center gap-2">{t('cta')} <ArrowRight size={15} /></a>
              <a href={waLink(settings, t('wa'))} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 bg-[#25D366] text-[#062a14] font-bold py-3.5 px-7 rounded-xl"><MessageCircle size={16} /> WhatsApp</a>
            </div>
          </div>
        </header>
        <main className="max-w-4xl mx-auto px-5 pb-28">
          <section className="mb-16"><h2 className="font-display text-2xl md:text-3xl font-bold text-white">{t('what')}</h2>
            <ul className="mt-7 grid grid-cols-1 sm:grid-cols-2 gap-x-10 gap-y-7">{DO.map(([I, a, b], n) => <li key={n} className="flex gap-4"><span className="w-11 h-11 shrink-0 rounded-full border border-gold-500/35 bg-gold-500/10 flex items-center justify-center"><I size={19} className="text-gold-400" /></span><div><h3 className="text-white font-bold">{a[i]}</h3><p className="text-white/65 text-sm leading-relaxed mt-1">{b[i]}</p></div></li>)}</ul></section>
          <section className="mb-16 rounded-3xl border border-gold-500/25 bg-gold-500/[0.06] p-6 sm:p-9"><h2 className="font-display text-2xl md:text-4xl font-bold text-gold-300">{t('zero')}</h2><p className="text-white/80 text-base leading-relaxed mt-3 max-w-2xl">{t('zeroS')}</p></section>
          <section className="mb-16"><h2 className="font-display text-2xl md:text-3xl font-bold text-white">{t('how')}</h2>
            <ol className="mt-6 space-y-4">{HOW.map((x, n) => <li key={n} className="flex gap-4 items-start"><span className="font-display text-2xl font-bold text-gold-400 w-6 shrink-0 leading-tight">{n + 1}</span><p className="text-white/80 leading-relaxed">{x[i]}</p></li>)}</ol></section>
          <section id="confier" className="scroll-mt-28 bg-[#111]/80 border border-white/[0.1] rounded-3xl p-5 sm:p-8">
            {st === 'ok' ? <div aria-live="polite" className="text-center py-10"><Check size={40} className="text-emerald-400 mx-auto mb-4" /><h2 className="font-display text-2xl font-bold text-white">{t('ok')}</h2><p className="text-white/75 mt-2">{t('okS')}</p></div> : (
              <form onSubmit={send} noValidate className="space-y-5">
                <div><h2 className="font-display text-2xl font-bold text-white">{t('form')}</h2><p className="text-white/65 text-sm mt-1">{t('formS')}</p></div>
                <div><p className="text-white/75 text-sm font-semibold mb-2">{t('type')}</p>{picks('type', TYPES)}</div>
                <div><p className="text-white/75 text-sm font-semibold mb-2">{t('goal')}</p>{picks('goal', GOALS)}</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">{[['area', 'text'], ['rooms', 'numeric'], ['name', 'text'], ['tel', 'tel']].map(([k, m]) => <label key={k} className="block"><span className="block text-white/75 text-sm font-semibold mb-1.5">{t(k)}</span><input className={inp} inputMode={m} dir={k === 'tel' ? 'ltr' : undefined} autoComplete={k === 'name' ? 'name' : k === 'tel' ? 'tel' : 'off'} value={f[k]} onChange={set(k)} /></label>)}</div>
                {(st === 'need' || st === 'fail') && <p role="alert" className="text-red-300 text-sm">{t(st)}</p>}
                <button type="submit" disabled={st === 'sending'} className="btn-gold py-3.5 px-8 w-full sm:w-auto justify-center">{t(st === 'sending' ? 'sending' : 'send')}</button>
              </form>)}
          </section>
        </main>
        <Footer />
      </div>
    </>
  );
}

// 29/12 : page refaite toutes les 5 minutes (et tout de suite après un réglage changé) : elle gardait l'adresse, le numéro et les conditions du dernier envoi du site.
export async function getStaticProps() {
  return { props: { rules: await getRules() }, revalidate: 300 };
}
