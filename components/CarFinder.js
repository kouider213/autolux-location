// « Trouver ma voiture » (27/12/2026) : trois questions, trois voitures expliquées. Pour le visiteur qui hésite devant la liste.
// Tout vient des vraies fiches (places, boîte, catégorie, prix). On n'écrit jamais « disponible » : on vérifie et on confirme.
import AltPrice from './AltPrice';
import { useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Check, Heart, MapPin, MessageCircle, RotateCcw, Route, Share2, Sparkles, Users, Wallet } from 'lucide-react';
import { thumb } from '../lib/img';
import { carHref } from '../lib/carUrl';
import { trackEvent } from '../lib/tracker';

const TXT = {
  fr: { open: 'Vous hésitez ? Trouver ma voiture', sub: '3 questions, 20 secondes', q1: 'Combien serez-vous ?', p: ['1 à 2', '3 à 4', '5', '6 à 7', '8 à 9'], q2: 'Pour quoi faire surtout ?', use: { city: 'Rouler en ville', road: 'Faire de la route', bags: 'Famille et valises', wedding: 'Un mariage', price: 'Le meilleur prix' }, q3: 'Boîte de vitesses ?', gear: { any: 'Peu importe', auto: 'Automatique' },
    res: 'Nos conseils pour vous', best: 'Notre conseil', none: 'Aucune voiture ne correspond à tout. Écrivez-nous, on cherche pour vous.', again: 'Recommencer', book: 'Réserver', see: 'Voir la fiche', ask: 'Demander un conseil sur WhatsApp', share: 'Demander l’avis d’un proche', back: 'Retour', step: (n) => `Question ${n} sur 3`, day: 'par jour',
    why: { seats: (n) => `${n} places`, auto: 'Boîte automatique', city: 'Facile à garer', road: 'À l’aise sur la route', bags: 'De la place pour les valises', wedding: 'Pour un grand jour', price: 'Parmi les moins chères' },
    wa: (c) => `Bonjour, j'hésite entre ces voitures : ${c}. Que me conseillez-vous ?`, sh: 'Tu prendrais laquelle ?' },
  en: { open: 'Not sure? Find my car', sub: '3 questions, 20 seconds', q1: 'How many of you?', p: ['1 to 2', '3 to 4', '5', '6 to 7', '8 to 9'], q2: 'What is it mostly for?', use: { city: 'City driving', road: 'Long drives', bags: 'Family and luggage', wedding: 'A wedding', price: 'The best price' }, q3: 'Gearbox?', gear: { any: 'No preference', auto: 'Automatic' },
    res: 'Our picks for you', best: 'Our pick', none: 'No car matches everything. Write to us and we will look for you.', again: 'Start again', book: 'Book', see: 'View details', ask: 'Ask for advice on WhatsApp', share: 'Ask a friend', back: 'Back', step: (n) => `Question ${n} of 3`, day: 'per day',
    why: { seats: (n) => `${n} seats`, auto: 'Automatic gearbox', city: 'Easy to park', road: 'Comfortable on the road', bags: 'Room for luggage', wedding: 'For a big day', price: 'Among the cheapest' },
    wa: (c) => `Hello, I am hesitating between these cars: ${c}. Which one do you recommend?`, sh: 'Which one would you take?' },
  es: { open: '¿Duda? Encontrar mi coche', sub: '3 preguntas, 20 segundos', q1: '¿Cuántos serán?', p: ['1 a 2', '3 a 4', '5', '6 a 7', '8 a 9'], q2: '¿Para qué sobre todo?', use: { city: 'Moverse por la ciudad', road: 'Hacer carretera', bags: 'Familia y maletas', wedding: 'Una boda', price: 'El mejor precio' }, q3: '¿Cambio de marchas?', gear: { any: 'Me da igual', auto: 'Automático' },
    res: 'Nuestros consejos para usted', best: 'Nuestro consejo', none: 'Ningún coche cumple todo. Escríbanos y buscamos por usted.', again: 'Empezar de nuevo', book: 'Reservar', see: 'Ver la ficha', ask: 'Pedir consejo por WhatsApp', share: 'Pedir opinión a un amigo', back: 'Atrás', step: (n) => `Pregunta ${n} de 3`, day: 'por día',
    why: { seats: (n) => `${n} plazas`, auto: 'Cambio automático', city: 'Fácil de aparcar', road: 'Cómodo en carretera', bags: 'Espacio para maletas', wedding: 'Para un gran día', price: 'Entre los más baratos' },
    wa: (c) => `Hola, dudo entre estos coches: ${c}. ¿Cuál me aconseja?`, sh: '¿Tú cuál elegirías?' },
  ar: { open: 'محتار؟ ابحث عن سيارتك', sub: '3 أسئلة، 20 ثانية', q1: 'كم سيكون عددكم؟', p: ['1 إلى 2', '3 إلى 4', '5', '6 إلى 7', '8 إلى 9'], q2: 'ما هو الاستعمال الرئيسي؟', use: { city: 'التنقل في المدينة', road: 'السفر لمسافات طويلة', bags: 'العائلة والحقائب', wedding: 'حفل زفاف', price: 'أفضل سعر' }, q3: 'علبة السرعة؟', gear: { any: 'لا يهم', auto: 'أوتوماتيك' },
    res: 'اقتراحاتنا لكم', best: 'نصيحتنا', none: 'لا توجد سيارة تناسب كل الاختيارات. راسلونا ونبحث لكم.', again: 'إعادة', book: 'احجز', see: 'التفاصيل', ask: 'اطلبوا نصيحة عبر واتساب', share: 'اسأل أحد الأقارب', back: 'رجوع', step: (n) => `السؤال ${n} من 3`, day: 'في اليوم',
    why: { seats: (n) => `${n} مقاعد`, auto: 'علبة أوتوماتيك', city: 'سهلة الركن', road: 'مريحة في الطريق', bags: 'مساحة للحقائب', wedding: 'ليوم مميز', price: 'من بين الأرخص' },
    wa: (c) => `السلام عليكم، أنا محتار بين هذه السيارات: ${c}. بماذا تنصحونني؟`, sh: 'أي سيارة تختار؟' },
};
const NEED = [2, 4, 5, 7, 9], ICON = { city: MapPin, road: Route, bags: Users, wedding: Heart, price: Wallet };
const low = (s) => String(s || '').toLowerCase(), isWed = (c) => /mariage/.test(low(c.name)), isAuto = (c) => /^auto/.test(low(c.transmission));

/** Meilleures voitures pour ces réponses. Places et boîte = obligatoires ; l'usage départage ; à égalité, la moins chère. */
export function pickCars(cars, { people, use, gear }) {
  const need = NEED[people] ?? 2;
  const ok = cars.filter((c) => c.available !== false && Number(c.seats) >= need && (gear !== 'auto' || isAuto(c)) && (use === 'wedding' ? isWed(c) || low(c.category) === 'premium' : !isWed(c)));
  const cat = { city: { citadine: 3, berline: 1 }, road: { suv: 3, berline: 2, familiale: 2, premium: 2 }, bags: { familiale: 3, suv: 2, berline: 1 }, wedding: { premium: 1 }, price: {} }[use] || {};
  // le prix se compare dans une même monnaie : rang parmi les voitures affichées dans cette monnaie
  const rank = (c) => { const l = ok.filter((x) => x.currency === c.currency).sort((a, b) => a.resale_price - b.resale_price); return l.length > 1 ? 1 - l.indexOf(c) / (l.length - 1) : 1; };
  const score = (c) => (cat[low(c.category)] || 0) + (use === 'wedding' && isWed(c) ? 4 : 0) + rank(c) * (use === 'price' ? 4 : 1) - Math.max(0, Number(c.seats) - Math.max(need, 5)) * 0.6;
  // « parmi les moins chères » se juge sur TOUTE la flotte, pas sur les deux voitures qui restent
  const cheap = (c) => { const l = cars.filter((x) => x.currency === c.currency && x.available !== false).map((x) => Number(x.resale_price)).sort((a, b) => a - b); return l.length > 3 && Number(c.resale_price) <= l[Math.floor(l.length / 4)]; };
  return ok.map((c) => ({ c, s: score(c), cheap: cheap(c) })).sort((a, b) => b.s - a.s).slice(0, 3)
    .map(({ c, cheap }) => ({ car: c, why: [Number(c.seats) >= 7 || need >= 5 ? ['seats', c.seats] : null, isAuto(c) ? ['auto'] : null, use !== 'price' && (cat[low(c.category)] || (use === 'wedding' && isWed(c))) ? [use] : null, cheap ? ['price'] : null].filter(Boolean).slice(0, 3) }));
}

export default function CarFinder({ cars, lang, whatsapp }) {
  const x = TXT[lang] || TXT.fr, [open, setOpen] = useState(false), [step, setStep] = useState(0), [a, setA] = useState({}), box = useRef(null);
  const uses = Object.keys(x.use).filter((u) => u !== 'wedding' || cars.some(isWed)), autos = cars.some(isAuto);
  const list = useMemo(() => (step === 3 ? pickCars(cars, a) : []), [step, a, cars]);
  const go = (patch, next) => { const n = { ...a, ...patch }; setA(n); if (next === 2 && !autos) next = 3; setStep(next); if (next === 3) trackEvent('car_finder', { people: x.p[n.people], use: n.use, gear: n.gear || 'any' }); setTimeout(() => box.current?.querySelector('h2')?.focus?.({ preventScroll: true }), 30); };
  const names = list.map((l) => l.car.name).join(', ');
  const share = async () => {
    const text = `${x.sh}\n${list.map((l) => `${l.car.name} : https://fikconciergerie.com${carHref(l.car)}`).join('\n')}`;
    if (navigator.share) { try { await navigator.share({ text }); return; } catch (e) { if (e?.name === 'AbortError') return; } }
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
  };
  if (!cars.length) return null;
  if (!open) return (
    <button type="button" onClick={() => { setOpen(true); trackEvent('car_finder_open'); }} className="group w-full mb-6 min-h-[72px] flex items-center gap-4 rounded-2xl border border-gold-500/30 bg-gold-500/[0.06] hover:bg-gold-500/10 px-5 py-4 text-start transition-colors">
      <span className="w-11 h-11 flex-shrink-0 rounded-xl bg-gold-500 text-noir-950 flex items-center justify-center"><Sparkles size={19} /></span>
      <span className="flex-1 min-w-0"><span className="block text-white font-semibold text-base font-body">{x.open}</span><span className="block text-white/60 text-sm font-body mt-0.5">{x.sub}</span></span>
      <ArrowRight size={18} className="text-gold-400" />
    </button>);
  const opt = 'min-h-[56px] rounded-xl border border-white/[0.12] bg-white/[0.04] hover:border-gold-500/60 hover:bg-gold-500/10 px-4 py-3 text-white text-[15px] font-semibold font-body transition-colors flex items-center gap-3 text-start';
  const H = ({ children }) => <h2 tabIndex={-1} className="text-white font-semibold text-xl font-body mb-4 outline-none">{children}</h2>;
  return (
    <section ref={box} aria-label={x.open} className="mb-8 rounded-2xl border border-gold-500/30 bg-[#121212] p-5 md:p-7">
      <div className="flex items-center justify-between gap-3 mb-4 min-h-[44px]">
        <span className="text-gold-400 text-sm font-semibold font-body" aria-live="polite">{step < 3 ? x.step(step + 1) : x.res}</span>
        {step > 0 && <button type="button" onClick={() => (step === 3 ? (setA({}), setStep(0)) : setStep(step - 1))} className="min-h-[44px] px-3 -me-3 inline-flex items-center gap-2 text-white/70 hover:text-white text-sm font-body">{step === 3 && <RotateCcw size={14} />}{step === 3 ? x.again : x.back}</button>}
      </div>
      <div className="flex gap-1.5 mb-6" aria-hidden="true">{[0, 1, 2].map((i) => <span key={i} className={`h-1 flex-1 rounded-full transition-colors ${i < step || step === 3 ? 'bg-gold-500' : i === step ? 'bg-gold-500/50' : 'bg-white/10'}`} />)}</div>
      {step === 0 && <><H>{x.q1}</H><div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">{x.p.map((p, i) => <button key={p} type="button" className={`${opt} justify-center`} onClick={() => go({ people: i }, 1)}>{p}</button>)}</div></>}
      {step === 1 && <><H>{x.q2}</H><div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5">{uses.map((u) => { const I = ICON[u]; return <button key={u} type="button" className={opt} onClick={() => go({ use: u }, 2)}><I size={18} className="text-gold-400 flex-shrink-0" />{x.use[u]}</button>; })}</div></>}
      {step === 2 && <><H>{x.q3}</H><div className="grid sm:grid-cols-2 gap-2.5">{Object.keys(x.gear).map((g) => <button key={g} type="button" className={`${opt} justify-center`} onClick={() => go({ gear: g }, 3)}>{x.gear[g]}</button>)}</div></>}
      {step === 3 && (<>
        {!list.length && <p className="text-white/75 text-base font-body leading-relaxed mb-5">{x.none}</p>}
        <div className="grid md:grid-cols-3 gap-3 mb-5">
          {list.map(({ car, why }, i) => (
            <article key={car.id} className={`rounded-2xl overflow-hidden border ${i === 0 ? 'border-gold-500/70' : 'border-white/[0.1]'} bg-[#181818] flex flex-col`}>
              <Link href={carHref(car)} className="relative block aspect-[16/10] bg-[#111]">
                {car.image_url && <img src={thumb(car.image_url, 700)} alt={car.name} className="w-full h-full object-cover" loading="lazy" />}
                {i === 0 && <span className="absolute top-3 start-3 bg-gold-500 text-noir-950 text-xs font-bold font-body px-3 py-1.5 rounded-full">{x.best}</span>}
              </Link>
              <div className="p-4 flex flex-col flex-1">
                <div className="flex items-baseline justify-between gap-3"><h3 className="text-white font-semibold text-lg font-body leading-tight">{car.name}</h3>
                  <span className="text-gold-400 font-bold text-lg font-body whitespace-nowrap tabular-nums">{Number(car.resale_price).toLocaleString('fr-FR')} {car.currency === 'EUR' ? '€' : 'DA'}</span></div>
                <span className="text-white/55 text-xs font-body text-end">{x.day}<AltPrice id={car.id} amount={car.resale_price} currency={car.currency} className="block text-white/65 text-xs mt-0.5" /></span>
                <ul className="my-3 space-y-1.5">{why.map(([k, v]) => <li key={k} className="flex items-center gap-2 text-white/80 text-sm font-body"><Check size={14} className="text-gold-400 flex-shrink-0" />{typeof x.why[k] === 'function' ? x.why[k](v) : x.why[k]}</li>)}</ul>
                <div className="mt-auto grid grid-cols-2 gap-2">
                  <Link href={carHref(car)} className="min-h-[46px] rounded-xl border border-white/[0.14] text-white text-sm font-semibold font-body flex items-center justify-center text-center px-2 hover:border-white/30">{x.see}</Link>
                  <Link href={`/reservation?car=${car.id}`} className="min-h-[46px] rounded-xl bg-gold-500 hover:bg-gold-400 text-noir-950 text-sm font-bold font-body flex items-center justify-center px-2">{x.book}</Link>
                </div>
              </div>
            </article>))}
        </div>
        <div className="grid sm:grid-cols-2 gap-2.5">
          <a href={`https://wa.me/${whatsapp}?text=${encodeURIComponent(x.wa(names || '…'))}`} target="_blank" rel="noopener noreferrer" className={`${opt} justify-center`}><MessageCircle size={17} className="text-gold-400" />{x.ask}</a>
          {list.length > 0 && <button type="button" onClick={share} className={`${opt} justify-center`}><Share2 size={17} className="text-gold-400" />{x.share}</button>}
        </div>
      </>)}
    </section>);
}
