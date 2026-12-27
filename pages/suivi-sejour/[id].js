// Espace du client pour un logement : état de sa demande, dates, prix, plan, agenda. Se met à jour tout seul (27/12/2026).
import Head from 'next/head';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import { CalendarPlus, Check, Clock, Home, MapPin, MessageCircle, Share2, X } from 'lucide-react';
import Navbar from '../../components/Navbar';
import Footer from '../../components/Footer';
import { useLang } from '../../lib/i18n';
import { useSettings, waNumber } from '../../lib/settings';
import { niceDate } from '../../lib/date';
import { lengthTxt } from '../../lib/stay';
import { cityLabel, money, typeLabel } from '../../lib/listing';
import { thumb } from '../../lib/img';

const TX = {
  fr: { h: 'Votre logement', badge: 'Espace client', PENDING: 'Demande reçue', PENDING2: 'On vérifie et on vous répond sous 1 h sur WhatsApp. Les dates seront à vous dès notre accord.', CONFIRMED: 'Logement réservé', CONFIRMED2: 'Ces dates sont à vous. Dites-nous à quelle heure vous arrivez.', REJECTED: 'Pas libre à ces dates', REJECTED2: 'Nous en sommes désolés. Écrivez-nous : on vous propose un autre logement ou d’autres dates.', CANCELLED: 'Réservation annulée', CANCELLED2: 'Une question ? Écrivez-nous sur WhatsApp.', arr: 'Arrivée', dep: 'Départ', dur: 'Durée', ppl: 'Personnes', total: 'Total', est: 'Total estimé', caution: 'Caution', name: 'Au nom de', wa: 'Écrire sur WhatsApp', cal: 'Ajouter à mon agenda', map: 'Itinéraire', share: 'Partager', see: 'Voir le logement', other: 'Voir d’autres logements', cond: 'Conditions', none: 'Demande introuvable', none2: 'Vérifiez le lien que vous avez reçu.', home: 'Accueil', msg: (r) => `Bonjour Fik Conciergerie, je vous écris pour mon logement (demande #${r}).`, stay: 'Séjour', down: 'La page ne répond pas. Elle réessaie toute seule.' },
  ar: { h: 'سكنكم', badge: 'فضاء الزبون', PENDING: 'تم استلام الطلب', PENDING2: 'نتحقق ونجيبكم خلال ساعة عبر واتساب. تصبح التواريخ لكم بعد موافقتنا.', CONFIRMED: 'تم حجز السكن', CONFIRMED2: 'هذه التواريخ لكم. أخبرونا بساعة وصولكم.', REJECTED: 'غير متاح في هذه التواريخ', REJECTED2: 'نعتذر منكم. راسلونا: نقترح عليكم سكناً آخر أو تواريخ أخرى.', CANCELLED: 'تم إلغاء الحجز', CANCELLED2: 'لديكم سؤال؟ راسلونا عبر واتساب.', arr: 'الوصول', dep: 'المغادرة', dur: 'المدة', ppl: 'الأشخاص', total: 'المجموع', est: 'المجموع التقديري', caution: 'الضمان', name: 'باسم', wa: 'مراسلة عبر واتساب', cal: 'إضافة إلى التقويم', map: 'الطريق', share: 'مشاركة', see: 'عرض السكن', other: 'مشاهدة مساكن أخرى', cond: 'الشروط', none: 'الطلب غير موجود', none2: 'تحققوا من الرابط الذي وصلكم.', home: 'الرئيسية', msg: (r) => `السلام عليكم Fik Conciergerie، أراسلكم بخصوص سكني (الطلب #${r}).`, stay: 'إقامة', down: 'الصفحة لا تستجيب. ستعيد المحاولة تلقائياً.' },
  en: { h: 'Your stay', badge: 'Client space', PENDING: 'Request received', PENDING2: 'We check and reply within 1 hour on WhatsApp. The dates are yours as soon as we agree.', CONFIRMED: 'Your stay is booked', CONFIRMED2: 'These dates are yours. Tell us what time you arrive.', REJECTED: 'Not free on these dates', REJECTED2: 'We are sorry. Write to us: we can offer another place or other dates.', CANCELLED: 'Booking cancelled', CANCELLED2: 'Any question? Message us on WhatsApp.', arr: 'Arrival', dep: 'Departure', dur: 'Length', ppl: 'People', total: 'Total', est: 'Estimated total', caution: 'Deposit', name: 'Name', wa: 'Message us on WhatsApp', cal: 'Add to my calendar', map: 'Directions', share: 'Share', see: 'See the place', other: 'See other places', cond: 'Conditions', none: 'Request not found', none2: 'Please check the link you received.', home: 'Home', msg: (r) => `Hello Fik Conciergerie, I am writing about my stay (request #${r}).`, stay: 'Stay', down: 'The page is not responding. It will try again by itself.' },
  es: { h: 'Su alojamiento', badge: 'Espacio cliente', PENDING: 'Solicitud recibida', PENDING2: 'Lo comprobamos y le respondemos en 1 hora por WhatsApp. Las fechas son suyas en cuanto aceptamos.', CONFIRMED: 'Alojamiento reservado', CONFIRMED2: 'Estas fechas son suyas. Díganos a qué hora llega.', REJECTED: 'No está libre en esas fechas', REJECTED2: 'Lo sentimos. Escríbanos: le proponemos otro alojamiento u otras fechas.', CANCELLED: 'Reserva cancelada', CANCELLED2: '¿Alguna pregunta? Escríbanos por WhatsApp.', arr: 'Llegada', dep: 'Salida', dur: 'Duración', ppl: 'Personas', total: 'Total', est: 'Total estimado', caution: 'Fianza', name: 'A nombre de', wa: 'Escribir por WhatsApp', cal: 'Añadir a mi calendario', map: 'Cómo llegar', share: 'Compartir', see: 'Ver el alojamiento', other: 'Ver otros alojamientos', cond: 'Condiciones', none: 'Solicitud no encontrada', none2: 'Compruebe el enlace que recibió.', home: 'Inicio', msg: (r) => `Hola Fik Conciergerie, les escribo por mi alojamiento (solicitud #${r}).`, stay: 'Estancia', down: 'La página no responde. Volverá a intentarlo sola.' },
};
const LOOK = { PENDING: [Clock, 'text-amber-300', 'bg-amber-500/10 border-amber-500/25'], CONFIRMED: [Check, 'text-emerald-300', 'bg-emerald-500/10 border-emerald-500/25'], REJECTED: [X, 'text-red-300', 'bg-red-500/10 border-red-500/25'], CANCELLED: [X, 'text-white/70', 'bg-white/5 border-white/10'] };

export default function StayTracking() {
  const { id } = useRouter().query, { lang } = useLang(), wa = waNumber(useSettings()), x = TX[lang] || TX.fr;
  const [b, setB] = useState(null), [state, setState] = useState('load');
  useEffect(() => {
    if (!id) return undefined;
    let on = true;
    const load = () => fetch(`/api/immo-stay?id=${encodeURIComponent(id)}`).then(async (r) => { if (!on) return; if (r.ok) { setB(await r.json()); setState('ok'); } else setState((s) => (r.status === 404 ? 'none' : s === 'ok' ? s : 'down')); }).catch(() => { if (on) setState((s) => (s === 'ok' ? s : 'down')); });
    load(); const t = setInterval(() => { if (!document.hidden) load(); }, 30000);
    return () => { on = false; clearInterval(t); };
  }, [id]);

  const ref = String(b?.id || '').slice(0, 8).toUpperCase(), p = b?.property, [Icon, col, bg] = LOOK[b?.status] || LOOK.PENDING, open = b && ['PENDING', 'CONFIRMED'].includes(b.status);
  const place = p ? p.address || [p.district, p.city].filter(Boolean).join(', ') : '', url = b ? `https://fikconciergerie.com/suivi-sejour/${b.id}${lang !== 'fr' ? `?lang=${lang}` : ''}` : '';
  const cal = b ? `https://calendar.google.com/calendar/render?${new URLSearchParams({ action: 'TEMPLATE', text: `${x.stay} · ${b.title}`, dates: `${b.from.replace(/-/g, '')}/${b.to.replace(/-/g, '')}`, details: url, ...(place ? { location: place } : {}) })}` : '';
  const share = async () => {
    const text = `${b.title} · ${niceDate(b.from, lang)} → ${niceDate(b.to, lang)}`;
    if (navigator.share) { try { await navigator.share({ title: 'Fik Conciergerie', text, url }); return; } catch (e) { if (e?.name === 'AbortError') return; } }
    window.open(`https://wa.me/?text=${encodeURIComponent(`${text}\n${url}`)}`, '_blank');
  };
  const line = 'flex items-center justify-center gap-2 min-h-[48px] px-3 py-2 text-sm font-semibold text-gold-300 border border-gold-500/30 bg-gold-500/[0.06] hover:bg-gold-500/10 rounded-xl transition-colors';

  return (
    <>
      <Head><title>{`${x.h} — Fik Conciergerie`}</title></Head>
      <div className="grain min-h-screen bg-[#0e0e0e]">
        <Navbar />
        <div className="pt-28 pb-16 px-5 max-w-lg mx-auto min-h-[75vh]">
          {state === 'load' && <div className="flex justify-center pt-24"><div className="w-8 h-8 border-2 border-gold-500 border-t-transparent rounded-full animate-spin" /></div>}
          {(state === 'none' || state === 'down') && (
            <div className="text-center pt-16">
              <h1 className="text-white text-xl font-semibold mb-2">{state === 'none' ? x.none : x.down}</h1>
              {state === 'none' && <p className="text-white/60 text-sm mb-8">{x.none2}</p>}
              <Link href="/" className="btn-gold px-6 py-3 mt-4"><Home size={15} />{x.home}</Link>
            </div>
          )}
          {state === 'ok' && b && (<>
            <div className="text-center mb-7">
              <span className="section-badge mb-4 inline-block">{x.badge}</span>
              <h1 className="font-display text-3xl font-bold text-white mb-1">{x.h}</h1>
              <p className="text-white/55 text-sm font-mono" dir="ltr">#{ref}</p>
            </div>
            <div className={`border rounded-2xl p-5 mb-5 text-center ${bg}`}>
              <p className={`inline-flex items-center gap-2 text-lg font-bold ${col}`}><Icon size={19} />{x[b.status]}</p>
              <p className="text-white/70 text-sm mt-2 leading-relaxed">{x[`${b.status}2`]}</p>
            </div>
            <div className="bg-[#141414] border border-white/[0.06] rounded-2xl overflow-hidden mb-5">
              {p?.cover && <img src={thumb(p.cover, 900)} alt={b.title} className="w-full aspect-video object-cover" />}
              <div className="p-5">
                <h2 className="text-white font-bold text-lg">{b.title}</h2>
                {p && <p className="text-white/60 text-sm mt-1">{[typeLabel(p.type, lang), p.district, cityLabel(p.city, lang)].filter(Boolean).join(' · ')}</p>}
                <dl className="mt-5 space-y-3 text-sm">
                  {[[x.name, b.name], [x.arr, niceDate(b.from, lang)], [x.dep, niceDate(b.to, lang)], [x.dur, lengthTxt(b.n, b.unit, lang)], b.guests && [x.ppl, b.guests],
                    b.total && [b.status === 'CONFIRMED' ? x.total : x.est, money(b.total, b.currency)], open && p?.deposit && [x.caution, money(p.deposit, p.currency)]].filter(Boolean).map(([l, v]) => (
                    <div key={l} className="flex justify-between gap-4"><dt className="text-white/55 flex-shrink-0">{l}</dt><dd className="text-white font-medium text-end">{v}</dd></div>
                  ))}
                </dl>
              </div>
            </div>
            <a href={`https://wa.me/${wa}?text=${encodeURIComponent(`${x.msg(ref)}\n${url}`)}`} target="_blank" rel="noopener noreferrer" className="flex items-center justify-center gap-2 w-full bg-[#25D366] hover:bg-[#1ebe5a] text-[#062a14] font-bold py-4 rounded-xl mb-3"><MessageCircle size={18} />{x.wa}</a>
            <div className="grid grid-cols-2 gap-3">
              {b.status === 'CONFIRMED' && <a className={line} href={cal} target="_blank" rel="noopener noreferrer"><CalendarPlus size={16} />{x.cal}</a>}
              {b.status === 'CONFIRMED' && place && <a className={line} href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place)}`} target="_blank" rel="noopener noreferrer"><MapPin size={16} />{x.map}</a>}
              {open && <button type="button" className={line} onClick={share}><Share2 size={16} />{x.share}</button>}
              {open ? p && <Link className={line} href={`/immo/${p.id}`}><Home size={16} />{x.see}</Link> : <Link className={`${line} col-span-2`} href="/immo"><Home size={16} />{x.other}</Link>}
            </div>
          </>)}
        </div>
        <Footer />
      </div>
    </>
  );
}
