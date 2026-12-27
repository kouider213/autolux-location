// Fiche d'un bien à louer : le client voit les dates libres ou prises, choisit son séjour, voit le prix et envoie sa demande (27/12/2026).
// Prix au jour → arrivée puis départ. Prix au mois → arrivée puis nombre de mois.
import AltPrice from './AltPrice';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, Loader2, MessageCircle, Minus, Plus, CalendarDays } from 'lucide-react';
import StayCalendar from './StayCalendar';
import { addDays, addMonths, clashOf, firstFree, isDay, lengthTxt, minStay, nightTaken, perDay, quote, todayDz } from '../lib/stay';
import { niceDate } from '../lib/date';
import { money } from '../lib/listing';

const TX = {
  fr: { h: 'Choisissez vos dates', a: 'Touchez le jour de votre arrivée.', d: 'Touchez maintenant le jour de votre départ.', am: 'Touchez le jour de votre entrée dans le logement.', next: (d) => `Prochaine date libre : ${d}`, arr: 'Arrivée', dep: 'Départ', dur: 'Durée', less: 'Un mois de moins', more: 'Un mois de plus', total: 'Total', ask: 'Prix sur demande : on vous répond avec le montant.', dep2: (m) => `Caution de ${m} en plus, rendue au départ.`, charges: 'Charges non comprises.', min: (n) => `Séjour minimum : ${n}. Choisissez un départ plus tard.`, clash: (d) => `Déjà pris à partir du ${d} : raccourcissez la durée ou changez d'arrivée.`, clash2: (d) => `Déjà pris à partir du ${d}. Choisissez une autre arrivée.`, reset: 'Effacer les dates', name: 'Votre nom', phone: 'Téléphone / WhatsApp', email: 'E-mail (facultatif)', guests: 'Nombre de personnes', notes: 'Un message, votre heure d’arrivée… (facultatif)', send: 'Envoyer ma demande', free: 'Rien à payer maintenant. On vous répond sous 1 h sur WhatsApp.', need: 'Il manque votre nom ou un numéro complet.', mail: 'Cette adresse e-mail n’est pas complète.', taken: 'Ces dates viennent d’être prises. Le calendrier est à jour : choisissez-en d’autres.', closed: 'Ce logement n’est plus à louer pour le moment.', many: 'Trop de demandes d’un coup. Réessayez dans quelques minutes ou écrivez-nous sur WhatsApp.', fail: 'Votre demande n’est pas partie. Vérifiez votre connexion et réessayez.', load: 'On regarde les dates libres…', down: 'Le calendrier ne répond pas. Réessayez, ou écrivez-nous sur WhatsApp.', retry: 'Réessayer', ok: 'Demande envoyée', ok2: 'On vérifie et on vous répond sous 1 h. Vos dates sont bloquées dès notre accord.', track: 'Suivre ma demande', wa: 'Continuer sur WhatsApp', cta: 'Voir les dates' },
  ar: { h: 'اختاروا تواريخكم', a: 'اضغطوا على يوم الوصول.', d: 'اضغطوا الآن على يوم المغادرة.', am: 'اضغطوا على يوم دخولكم إلى السكن.', next: (d) => `أقرب تاريخ متاح: ${d}`, arr: 'الوصول', dep: 'المغادرة', dur: 'المدة', less: 'شهر أقل', more: 'شهر إضافي', total: 'المجموع', ask: 'السعر عند الطلب: نجيبكم بالمبلغ.', dep2: (m) => `زائد ضمان قدره ${m} يُرجع عند المغادرة.`, charges: 'الأعباء غير مشمولة.', min: (n) => `أقل مدة: ${n}. اختاروا مغادرة لاحقة.`, clash: (d) => `محجوز ابتداءً من ${d}: قلّصوا المدة أو غيّروا يوم الوصول.`, clash2: (d) => `محجوز ابتداءً من ${d}. اختاروا يوم وصول آخر.`, reset: 'مسح التواريخ', name: 'اسمكم', phone: 'الهاتف / واتساب', email: 'البريد الإلكتروني (اختياري)', guests: 'عدد الأشخاص', notes: 'رسالة أو ساعة الوصول… (اختياري)', send: 'إرسال الطلب', free: 'لا تدفعون شيئاً الآن. نجيبكم خلال ساعة عبر واتساب.', need: 'ينقص الاسم أو رقم هاتف كامل.', mail: 'البريد الإلكتروني غير كامل.', taken: 'تم حجز هذه التواريخ للتو. التقويم محدّث: اختاروا تواريخ أخرى.', closed: 'هذا السكن لم يعد للكراء حالياً.', many: 'طلبات كثيرة دفعة واحدة. أعيدوا المحاولة بعد دقائق أو راسلونا عبر واتساب.', fail: 'لم يُرسل طلبكم. تحققوا من الاتصال وأعيدوا المحاولة.', load: 'نبحث عن التواريخ المتاحة…', down: 'التقويم لا يستجيب. أعيدوا المحاولة أو راسلونا عبر واتساب.', retry: 'إعادة المحاولة', ok: 'تم إرسال الطلب', ok2: 'نتحقق ونجيبكم خلال ساعة. تُحجز تواريخكم بعد موافقتنا.', track: 'متابعة طلبي', wa: 'المتابعة عبر واتساب', cta: 'عرض التواريخ' },
  en: { h: 'Choose your dates', a: 'Tap your arrival day.', d: 'Now tap your departure day.', am: 'Tap the day you want to move in.', next: (d) => `Next free date: ${d}`, arr: 'Arrival', dep: 'Departure', dur: 'Length', less: 'One month less', more: 'One month more', total: 'Total', ask: 'Price on request: we will reply with the amount.', dep2: (m) => `Plus a ${m} deposit, returned when you leave.`, charges: 'Utilities not included.', min: (n) => `Minimum stay: ${n}. Please choose a later departure.`, clash: (d) => `Taken from ${d}: shorten your stay or change your arrival.`, clash2: (d) => `Taken from ${d}. Please choose another arrival.`, reset: 'Clear dates', name: 'Your name', phone: 'Phone / WhatsApp', email: 'Email (optional)', guests: 'Number of people', notes: 'A message, your arrival time… (optional)', send: 'Send my request', free: 'Nothing to pay now. We reply within 1 hour on WhatsApp.', need: 'Your name or a full phone number is missing.', mail: 'This email address is not complete.', taken: 'These dates have just been taken. The calendar is up to date: please choose others.', closed: 'This place is no longer for rent at the moment.', many: 'Too many requests at once. Try again in a few minutes or message us on WhatsApp.', fail: 'Your request was not sent. Check your connection and try again.', load: 'Checking free dates…', down: 'The calendar is not responding. Try again, or message us on WhatsApp.', retry: 'Try again', ok: 'Request sent', ok2: 'We check and reply within 1 hour. Your dates are held as soon as we agree.', track: 'Track my request', wa: 'Continue on WhatsApp', cta: 'See dates' },
  es: { h: 'Elija sus fechas', a: 'Toque el día de llegada.', d: 'Ahora toque el día de salida.', am: 'Toque el día en que quiere entrar.', next: (d) => `Próxima fecha libre: ${d}`, arr: 'Llegada', dep: 'Salida', dur: 'Duración', less: 'Un mes menos', more: 'Un mes más', total: 'Total', ask: 'Precio a consultar: le respondemos con el importe.', dep2: (m) => `Más una fianza de ${m}, devuelta a la salida.`, charges: 'Gastos no incluidos.', min: (n) => `Estancia mínima: ${n}. Elija una salida más tarde.`, clash: (d) => `Ocupado a partir del ${d}: acorte la duración o cambie la llegada.`, clash2: (d) => `Ocupado a partir del ${d}. Elija otra llegada.`, reset: 'Borrar fechas', name: 'Su nombre', phone: 'Teléfono / WhatsApp', email: 'Correo (opcional)', guests: 'Número de personas', notes: 'Un mensaje, su hora de llegada… (opcional)', send: 'Enviar mi solicitud', free: 'Nada que pagar ahora. Le respondemos en 1 hora por WhatsApp.', need: 'Falta su nombre o un número completo.', mail: 'Este correo no está completo.', taken: 'Estas fechas se acaban de ocupar. El calendario está al día: elija otras.', closed: 'Este alojamiento ya no se alquila por el momento.', many: 'Demasiadas solicitudes seguidas. Inténtelo en unos minutos o escríbanos por WhatsApp.', fail: 'Su solicitud no se ha enviado. Compruebe su conexión e inténtelo de nuevo.', load: 'Buscando fechas libres…', down: 'El calendario no responde. Inténtelo de nuevo o escríbanos por WhatsApp.', retry: 'Reintentar', ok: 'Solicitud enviada', ok2: 'Lo comprobamos y le respondemos en 1 hora. Sus fechas quedan bloqueadas en cuanto aceptamos.', track: 'Seguir mi solicitud', wa: 'Continuar por WhatsApp', cta: 'Ver fechas' },
};
export const stayTx = (lang) => TX[lang] || TX.fr;

export default function StayBooking({ property: p, lang, whatsapp, title }) {
  const x = stayTx(lang), daily = perDay(p), min = minStay(p), today = todayDz();
  const [busy, setBusy] = useState(null), [down, setDown] = useState(false);
  const [from, setFrom] = useState(''), [end, setEnd] = useState(''), [months, setMonths] = useState(min);
  const [f, setF] = useState({ name: '', phone: '', email: '', guests: '', notes: '', website: '' });
  const [err, setErr] = useState(''), [sending, setSending] = useState(false), [done, setDone] = useState(null);
  const box = useRef(null);

  const load = () => { setDown(false); return fetch(`/api/immo-busy?id=${p.id}${busy ? `&t=${Date.now()}` : ''}`).then((r) => (r.ok ? r.json() : Promise.reject())).then((b) => { setBusy(b); return b; }).catch(() => { setDown(true); return null; }); };
  useEffect(() => {
    let on = true;
    setBusy(null); setFrom(''); setEnd(''); setMonths(min); setDone(null); setErr('');
    load().then((b) => {   // dates déjà choisies dans la liste des biens
      if (!on || !b) return;
      const q = new URLSearchParams(window.location.search), a = q.get('from'), z = q.get('to');
      if (isDay(a) && a >= todayDz() && !b.some((r) => a >= r.from && a < r.to)) { setFrom(a); if (daily && isDay(z) && z > a && !clashOf(b, a, z)) setEnd(z); }
    });
    return () => { on = false; };
  }, [p.id]);   // eslint-disable-line react-hooks/exhaustive-deps

  const to = daily ? end : from ? addMonths(from, months) : '', hit = from && to ? clashOf(busy, from, to) : null;
  const q = from && to ? quote(p, from, to) : null, short = q && q.n < min, good = q && !hit && !short;
  const canEnd = (d) => daily && !!from && !end && d > from && !clashOf(busy, from, d);
  const pick = (d) => {
    setErr('');
    if (daily && from && !end && d > from && !clashOf(busy, from, d)) return setEnd(d);
    if (nightTaken(busy, d)) return undefined;
    setEnd(''); return setFrom(d);
  };
  const nd = (d) => niceDate(d, lang, ''), set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }));
  const waHref = (id) => `https://wa.me/${whatsapp}?text=${encodeURIComponent(`${title}\n${x.arr} : ${nd(from)}\n${x.dep} : ${nd(to)}\nhttps://fikconciergerie.com/${id ? `suivi-sejour/${id}` : `immo/${p.id}`}`)}`;

  const send = async (e) => {
    e.preventDefault(); if (!good || sending) return;
    if (!f.name.trim() || f.phone.replace(/\D/g, '').length < 8) { setErr(x.need); return; }
    if (f.email.trim() && !/^\S+@\S+\.\S+$/.test(f.email.trim())) { setErr(x.mail); return; }
    setErr(''); setSending(true);
    try {
      const r = await fetch('/api/immo-reserve', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...f, property_id: p.id, from, to, lang }) }), j = await r.json().catch(() => ({}));
      if (r.ok && j.id) { setDone(j); setTimeout(() => box.current?.scrollIntoView({ block: 'center', behavior: 'smooth' }), 50); }
      else if (j.error === 'pris') { await load(); setFrom(''); setEnd(''); setErr(x.taken); }
      else setErr(j.error === 'ferme' ? x.closed : j.error === 'trop' ? x.many : j.error === 'contact' ? x.need : j.error === 'duree' ? x.min(lengthTxt(min, daily ? 'jour' : 'mois', lang)) : x.fail);
    } catch { setErr(x.fail); }
    setSending(false);
  };

  const inp = 'w-full min-w-0 bg-white/[0.05] border border-white/[0.12] focus:border-gold-500/60 rounded-xl px-4 h-12 text-white text-base placeholder-white/45 outline-none transition-colors';
  const step = 'w-11 h-11 rounded-full border border-white/[0.15] text-white flex items-center justify-center hover:border-gold-500/60 disabled:opacity-25 disabled:pointer-events-none';
  const open = busy ? firstFree(busy, today) : today;

  return (
    <section id="dates" ref={box} className="scroll-mt-28 rounded-2xl border border-gold-500/25 bg-gold-500/[0.04] p-4 sm:p-6" aria-label={x.h}>
      <h2 className="flex items-center gap-2.5 text-white font-semibold text-lg mb-1"><CalendarDays size={19} className="text-gold-400" />{done ? x.ok : x.h}</h2>
      {done ? (
        <div role="status">
          <p className="flex items-start gap-2.5 text-white/75 text-sm leading-relaxed mt-3"><CheckCircle2 size={20} className="text-emerald-400 flex-shrink-0" />{x.ok2}</p>
          <dl className="my-5 space-y-2 text-sm">
            {[[x.arr, nd(from)], [x.dep, nd(to)], [x.dur, lengthTxt(q.n, q.unit, lang)], done.total && [x.total, money(done.total, done.currency)]].filter(Boolean).map(([l, v]) => <div key={l} className="flex justify-between gap-4"><dt className="text-white/55">{l}</dt><dd className="text-white font-medium text-end">{v}</dd></div>)}
          </dl>
          <div className="grid sm:grid-cols-2 gap-3">
            <Link href={`/suivi-sejour/${done.id}`} className="btn-gold justify-center py-3.5">{x.track}</Link>
            <a href={waHref(done.id)} target="_blank" rel="noopener noreferrer" className="flex items-center justify-center gap-2 bg-[#25D366] hover:bg-[#1ebe5a] text-[#062a14] font-bold rounded-xl py-3.5 text-sm"><MessageCircle size={16} />{x.wa}</a>
          </div>
        </div>
      ) : down ? (
        <div className="py-6 text-center"><p role="alert" className="text-amber-300/90 text-sm mb-4">{x.down}</p><button type="button" onClick={load} className="btn-outline px-6 py-3">{x.retry}</button></div>
      ) : !busy ? (
        <p role="status" className="flex items-center gap-2 text-white/60 text-sm py-10 justify-center"><Loader2 size={16} className="animate-spin" />{x.load}</p>
      ) : (<>
        <p className="text-white/65 text-sm mb-5">{!from ? (daily ? x.a : x.am) : daily && !end ? x.d : `${nd(from)} → ${nd(to)}`}{!from && open > today && <span className="block text-gold-300 mt-1">{x.next(nd(open))}</span>}</p>
        <StayCalendar busy={busy} from={from} to={hit ? '' : to} pick={pick} canEnd={canEnd} lang={lang} start={open} />

        {!daily && from && (
          <div className="flex items-center justify-between gap-3 mt-5 pt-5 border-t border-white/[0.08]">
            <span className="text-white/75 text-sm">{x.dur}</span>
            <div className="flex items-center gap-3">
              <button type="button" className={step} disabled={months <= min} onClick={() => setMonths((n) => n - 1)} aria-label={x.less}><Minus size={16} /></button>
              <span className="text-white font-semibold min-w-[84px] text-center" aria-live="polite">{lengthTxt(months, 'mois', lang)}</span>
              <button type="button" className={step} disabled={months >= 36} onClick={() => setMonths((n) => n + 1)} aria-label={x.more}><Plus size={16} /></button>
            </div>
          </div>
        )}
        <div aria-live="polite">
          {hit && <p className="mt-4 text-amber-300/90 text-sm leading-relaxed">{(months > min ? x.clash : x.clash2)(nd(hit.from))}</p>}
          {!hit && short && <p className="mt-4 text-amber-300/90 text-sm leading-relaxed">{x.min(lengthTxt(min, daily ? 'jour' : 'mois', lang))}</p>}
          {good && (
            <div className="mt-5 pt-5 border-t border-white/[0.08]">
              {q.total ? (
                <div className="flex items-end justify-between gap-3 flex-wrap">
                  <span className="text-white/70 text-sm">{lengthTxt(q.n, q.unit, lang)} × <span dir="ltr">{money(p.price, p.currency)}</span></span>
                  <span className="font-bold text-gold-400 text-3xl leading-none tabular-nums" dir="ltr">{money(q.total, p.currency)}</span>
                  <AltPrice id={p.id} amount={q.total} currency={p.currency} className="basis-full text-end text-white/70 text-sm" />
                </div>
              ) : <p className="text-white/75 text-sm">{x.ask}</p>}
              {p.deposit ? <p className="text-white/55 text-xs mt-3">{x.dep2(money(p.deposit, p.currency))}</p> : null}
              {!daily && p.charges_amount && !p.charges_included ? <p className="text-white/55 text-xs mt-1">{x.charges}</p> : null}
            </div>
          )}
        </div>
        {from && <button type="button" onClick={() => { setFrom(''); setEnd(''); setErr(''); }} className="text-white/60 hover:text-white text-sm underline underline-offset-4 py-3">{x.reset}</button>}

        {good && (
          <form onSubmit={send} noValidate className="space-y-3 mt-2">
            <div className="grid sm:grid-cols-2 gap-3">
              <input className={inp} value={f.name} onChange={set('name')} placeholder={x.name} aria-label={x.name} autoComplete="name" maxLength={80} />
              <input className={inp} value={f.phone} onChange={set('phone')} placeholder={x.phone} aria-label={x.phone} type="tel" inputMode="tel" autoComplete="tel" maxLength={30} />
              <input className={inp} value={f.email} onChange={set('email')} placeholder={x.email} aria-label={x.email} type="email" autoComplete="email" maxLength={120} />
              <input className={inp} value={f.guests} onChange={(e) => setF((s) => ({ ...s, guests: e.target.value.replace(/\D/g, '').slice(0, 2) }))} placeholder={x.guests} aria-label={x.guests} inputMode="numeric" />
            </div>
            <textarea className={`${inp} h-auto py-3`} rows={2} value={f.notes} onChange={set('notes')} placeholder={x.notes} aria-label={x.notes} maxLength={1000} />
            <input value={f.website} onChange={set('website')} name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
            <button type="submit" disabled={sending} className="btn-gold w-full justify-center py-4 text-base disabled:opacity-60">{sending && <Loader2 size={17} className="animate-spin" />}{x.send}</button>
            <p className="text-white/55 text-xs text-center">{x.free}</p>
          </form>
        )}
      </>)}
      {!done && err && <p role="alert" className="mt-4 text-amber-300 text-sm leading-relaxed">{err}</p>}
    </section>
  );
}
