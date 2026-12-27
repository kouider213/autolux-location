import { useState } from 'react';
import Link from 'next/link';
import { MessageCircle, Calculator, ShieldCheck, ArrowRight, CheckCircle2, AlertTriangle, XCircle } from 'lucide-react';
import { useLang } from '../lib/i18n';
import { estimate, check, adaptText, DEFAULT_RULES } from '../lib/importRules';
import { trackEvent } from '../lib/tracker';
import { useSettings, waLink } from '../lib/settings';

// [français, arabe, anglais, espagnol]
const X = {
  calcT: ['Calculez la douane', 'احسب الجمارك', 'Work out the customs cost', 'Calcule la aduana'],
  calcS: ['Une estimation en quelques secondes. Votre devis écrit donne le vrai chiffre.', 'تقدير في ثوانٍ قليلة. العرض المكتوب هو الذي يعطيك الرقم الدقيق.', 'An estimate in seconds. Your written quote gives the real figure.', 'Una estimación en segundos. Su presupuesto escrito da la cifra real.'],
  price: ['Prix de la voiture (€)', 'سعر السيارة (€)', 'Car price (€)', 'Precio del coche (€)'],
  transport: ['Transport jusqu’en Algérie (€)', 'النقل إلى الجزائر (€)', 'Transport to Algeria (€)', 'Transporte hasta Argelia (€)'],
  opt: ['si vous le connaissez', 'إن كنت تعرفه', 'if you know it', 'si lo conoce'],
  engine: ['Moteur', 'المحرك', 'Engine', 'Motor'],
  petit: ['Essence ou hybride, 1,8 L ou moins', 'بنزين أو هجين، 1.8 لتر أو أقل', 'Petrol or hybrid, 1.8 L or less', 'Gasolina o híbrido, 1,8 L o menos'],
  gros: ['Essence ou hybride, plus de 1,8 L', 'بنزين أو هجين، أكثر من 1.8 لتر', 'Petrol or hybrid, over 1.8 L', 'Gasolina o híbrido, más de 1,8 L'],
  electrique: ['100 % électrique', 'كهربائية 100 %', '100% electric', '100 % eléctrico'],
  duty: ['Douane estimée', 'الجمارك المقدّرة', 'Estimated customs', 'Aduana estimada'],
  total: ['Total estimé, avant notre service', 'المجموع التقديري، قبل أتعاب خدمتنا', 'Estimated total, before our service', 'Total estimado, sin nuestro servicio'],
  noT: ['Transport non compté : ajoutez-le pour un total plus juste.', 'النقل غير محسوب: أضفه لمجموع أدق.', 'Transport not included: add it for a more accurate total.', 'Transporte no incluido: añádalo para un total más exacto.'],
  note: ['Repère indicatif pour un résident qui importe une voiture de moins de 3 ans. La douane se paie en dinars et peut retenir sa propre valeur du véhicule.', 'تقدير إرشادي لمقيم يستورد سيارة أقل من 3 سنوات. تُدفع الجمارك بالدينار، ويمكنها اعتماد قيمتها الخاصة للسيارة.', 'A guide for a resident importing a car under 3 years old. Customs is paid in dinars, and the customs office may use its own value for the car.', 'Orientativo para un residente que importa un coche de menos de 3 años. La aduana se paga en dinares y puede aplicar su propio valor del vehículo.'],
  quote: ['Recevoir mon devis écrit', 'أريد عرضاً مكتوباً', 'Get my written quote', 'Recibir mi presupuesto escrito'],
  wa: ['Envoyer ce calcul sur WhatsApp', 'أرسل هذا الحساب عبر واتساب', 'Send this estimate on WhatsApp', 'Enviar este cálculo por WhatsApp'],
  waMsg: ['Bonjour Fik Conciergerie, j’ai fait le calcul sur votre site. Voiture : {p}. Transport : {t}. Moteur : {e}. Total estimé : {x}. Pouvez-vous me faire un devis ?', 'السلام عليكم، قمت بالحساب على موقعكم. السيارة: {p}. النقل: {t}. المحرك: {e}. المجموع التقديري: {x}. هل يمكنكم إعداد عرض لي؟', 'Hello Fik Conciergerie, I used the calculator on your site. Car: {p}. Transport: {t}. Engine: {e}. Estimated total: {x}. Can you send me a quote?', 'Hola Fik Conciergerie, he hecho el cálculo en su web. Coche: {p}. Transporte: {t}. Motor: {e}. Total estimado: {x}. ¿Pueden hacerme un presupuesto?'],
  noTr: ['à voir', 'يُحدد لاحقاً', 'to be confirmed', 'por confirmar'],
  chkT: ['Puis-je importer cette voiture ?', 'هل يمكنني استيراد هذه السيارة؟', 'Can I import this car?', '¿Puedo importar este coche?'],
  chkS: ['Répondez à 4 questions avant de payer quoi que ce soit.', 'أجب عن 4 أسئلة قبل أن تدفع أي مبلغ.', 'Answer 4 questions before you pay for anything.', 'Responda a 4 preguntas antes de pagar nada.'],
  who: ['Votre situation', 'وضعيتك', 'Your situation', 'Su situación'],
  resident: ['Je réside en Algérie', 'أقيم في الجزائر', 'I live in Algeria', 'Resido en Argelia'],
  retour: ['Je rentre définitivement (CCR)', 'أعود نهائياً (CCR)', 'I am moving back for good (CCR)', 'Vuelvo definitivamente (CCR)'],
  etranger: ['Je vis à l’étranger', 'أعيش في الخارج', 'I live abroad', 'Vivo en el extranjero'],
  fuel: ['Carburant', 'الوقود', 'Fuel', 'Combustible'],
  essence: ['Essence', 'بنزين', 'Petrol', 'Gasolina'], hybride: ['Hybride essence', 'هجين بنزين', 'Petrol hybrid', 'Híbrido gasolina'], elec: ['Électrique', 'كهربائي', 'Electric', 'Eléctrico'], diesel: ['Diesel', 'ديزل', 'Diesel', 'Diésel'],
  reg: ['Première immatriculation', 'أول تسجيل', 'First registration', 'Primera matriculación'],
  month: ['Mois', 'الشهر', 'Month', 'Mes'], year: ['Année', 'السنة', 'Year', 'Año'],
  done: ['Voiture importée depuis moins de 3 ans ?', 'هل استوردت سيارة خلال آخر 3 سنوات؟', 'Imported a car in the last 3 years?', '¿Ha importado un coche en los últimos 3 años?'],
  yes: ['Oui', 'نعم', 'Yes', 'Sí'], non: ['Non', 'لا', 'No', 'No'],
  go: ['Vérifier', 'تحقّق', 'Check', 'Comprobar'],
  ok: ['Oui, a priori vous pouvez l’importer', 'نعم، مبدئياً يمكنك استيرادها', 'Yes, in principle you can import it', 'Sí, en principio puede importarlo'],
  warn: ['Peut-être : un point est à vérifier', 'ربما: هناك نقطة يجب التحقق منها', 'Maybe: something needs checking', 'Quizá: hay un punto que comprobar'],
  no: ['Non, pas dans ces conditions', 'لا، ليس بهذه الشروط', 'No, not under these conditions', 'No, no en estas condiciones'],
  c_closed: ['L’importation par un particulier est suspendue en ce moment. Écrivez-nous : on vous prévient dès que ça rouvre.', 'استيراد السيارات من طرف الأفراد معلّق حالياً. راسلنا وسنخبرك فور استئنافه.', 'Imports by private individuals are suspended for now. Write to us and we will tell you when they reopen.', 'La importación por particulares está suspendida por ahora. Escríbanos y le avisaremos cuando se reabra.'],
  c_abroad: ['Cette voie est réservée aux personnes qui résident en Algérie, à leur propre nom. Si vous rentrez définitivement, choisissez « CCR ».', 'هذه الطريقة مخصصة للمقيمين في الجزائر وباسمهم الشخصي. إذا كنت عائداً نهائياً، اختر «CCR».', 'This route is only for people living in Algeria, in their own name. If you are moving back for good, choose “CCR”.', 'Esta vía es solo para residentes en Argelia, a su propio nombre. Si vuelve definitivamente, elija «CCR».'],
  c_diesel: ['Le diesel est refusé pour les voitures de moins de 3 ans.', 'الديزل مرفوض للسيارات الأقل من 3 سنوات.', 'Diesel is refused for cars under 3 years old.', 'El diésel no se admite para coches de menos de 3 años.'],
  c_dieselCcr: ['Diesel avec un CCR : à confirmer auprès du consulat et de la douane avant d’acheter.', 'الديزل مع CCR: يجب التأكد من القنصلية والجمارك قبل الشراء.', 'Diesel with a CCR: confirm with the consulate and customs before buying.', 'Diésel con CCR: confírmelo con el consulado y la aduana antes de comprar.'],
  c_done3y: ['Une seule voiture tous les 3 ans par personne.', 'سيارة واحدة فقط كل 3 سنوات لكل شخص.', 'Only one car every 3 years per person.', 'Solo un coche cada 3 años por persona.'],
  c_old: ['La voiture dépasse la limite d’âge. La loi de finances 2027 prévoit une tolérance de 6 mois avec un supplément, pour une voiture expédiée à temps : à vérifier au cas par cas.', 'السيارة تجاوزت الحد الأقصى للعمر. ينص قانون المالية 2027 على تسامح 6 أشهر مع زيادة، لسيارة شُحنت في الوقت المحدد: يُدرس كل ملف على حدة.', 'The car is over the age limit. The 2027 finance law provides a 6-month tolerance with a surcharge, for a car shipped in time: to be checked case by case.', 'El coche supera el límite de edad. La ley de finanzas de 2027 prevé una tolerancia de 6 meses con recargo, si se envió a tiempo: se comprueba caso por caso.'],
  c_tight: ['Il reste peu de temps avant la limite d’âge. Le transport peut prendre plusieurs semaines : il faut calculer avant d’acheter.', 'لم يبق وقت كثير قبل بلوغ الحد الأقصى للعمر. قد يستغرق النقل عدة أسابيع: يجب الحساب قبل الشراء.', 'Little time is left before the age limit. Transport can take several weeks: work it out before buying.', 'Queda poco tiempo antes del límite de edad. El transporte puede tardar varias semanas: calcúlelo antes de comprar.'],
  c_future: ['Vérifiez la date : elle est dans le futur.', 'تحقق من التاريخ: إنه في المستقبل.', 'Check the date: it is in the future.', 'Compruebe la fecha: está en el futuro.'],
  c_noDate: ['Il manque la date de première immatriculation : c’est elle qui décide de l’âge.', 'ينقص تاريخ أول تسجيل: هو الذي يحدد عمر السيارة.', 'The first registration date is missing: it decides the car’s age.', 'Falta la fecha de primera matriculación: es la que decide la edad.'],
  c_ccr: ['Le CCR a ses propres conditions, fixées par le consulat. On les revoit avec vous avant l’achat.', 'لنظام CCR شروطه الخاصة التي تحددها القنصلية. نراجعها معك قبل الشراء.', 'The CCR has its own conditions, set by the consulate. We go through them with you before the purchase.', 'El CCR tiene sus propias condiciones, fijadas por el consulado. Las revisamos con usted antes de la compra.'],
  limit: ['Limite d’âge atteinte en', 'تبلغ الحد الأقصى للعمر في', 'Age limit reached in', 'Límite de edad en'],
};
const IDX = { fr: 0, ar: 1, en: 2, es: 3 };
const box = 'bg-[#111]/80 border border-white/[0.08] rounded-3xl p-5 sm:p-7';
const inp = 'w-full bg-white/[0.04] border border-white/[0.1] focus:border-gold-500/50 rounded-xl px-4 py-3 text-white text-base placeholder-white/30 outline-none transition-colors';
const Lab = ({ t, h, children }) => <label className="block"><span className="block text-white/70 text-sm font-semibold mb-1.5">{t}{h && <span className="text-white/45 font-normal"> ({h})</span>}</span>{children}</label>;
const Pick = ({ t, value, onChange, options }) => (
  <div><p className="text-white/70 text-sm font-semibold mb-1.5">{t}</p>
    <div className="flex flex-wrap gap-2" role="group" aria-label={t}>{options.map(([v, l]) => (
      <button key={String(v)} type="button" aria-pressed={value === v} onClick={() => onChange(v)} className={`px-3.5 py-2.5 rounded-xl text-sm border transition-colors ${value === v ? 'bg-gold-500 border-gold-500 text-noir-950 font-bold' : 'border-white/[0.12] text-white/70 hover:border-gold-500/40'}`}>{l}</button>))}</div></div>
);

export default function ImportTools({ pageLang, first = 'check', rules = DEFAULT_RULES }) {
  const { lang } = useLang(), l = pageLang || lang, i = IDX[l] ?? 0, t = (k) => adaptText(X[k][i], rules);
  const [c, setC] = useState({ price: '', transport: '', engine: 'petit' });
  const [q, setQ] = useState({ who: 'resident', fuel: 'essence', m: '', y: '', done3y: false }), [res, setRes] = useState(null);
  const settings = useSettings();
  const e = rules.open ? estimate(c, rules) : null, n = (v) => `${v.toLocaleString('fr-FR').replace(/\u202f/g, '\u00a0')}\u00a0€`;
  const between = (a, b) => (a === b ? n(a) : `${n(a)} – ${n(b)}`);
  const upd = (p) => { setQ((s) => ({ ...s, ...p })); setRes(null); };
  const Y = new Date().getFullYear(), years = Array.from({ length: 7 }, (_, k) => Y - k);
  const monthName = (ym) => new Intl.DateTimeFormat(l === 'ar' ? 'ar-DZ-u-nu-latn' : l, { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${ym}-01T12:00:00Z`));
  const order = (p) => `/commande-vehicule?${new URLSearchParams({ ...(l !== 'fr' ? { lang: l } : {}), ...p })}`;
  const run = () => { setRes(check({ ...q, reg: q.y && q.m ? `${q.y}-${q.m}` : '' }, new Date(), rules)); trackEvent('import_check', { who: q.who, fuel: q.fuel }); };
  const Ico = res && { ok: CheckCircle2, warn: AlertTriangle, no: XCircle }[res.level];
  const tone = res && { ok: 'border-emerald-500/35 bg-emerald-500/[0.08] text-emerald-300', warn: 'border-amber-500/35 bg-amber-500/[0.08] text-amber-300', no: 'border-red-500/35 bg-red-500/[0.08] text-red-300' }[res.level];
  const Title = ({ I, a, b }) => <div className="flex items-start gap-3 mb-5"><span className="w-10 h-10 shrink-0 bg-gold-500/10 border border-gold-500/20 rounded-xl flex items-center justify-center"><I size={18} className="text-gold-400" /></span><div><h2 className="font-display text-xl md:text-2xl font-bold text-white">{a}</h2><p className="text-white/60 text-sm mt-1">{b}</p></div></div>;

  const calcBox = (
    <section key="calc" id="calcul" className={`${box} scroll-mt-28`}>
      {Title({ I: Calculator, a: t('calcT'), b: t('calcS') })}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
        <Lab t={t('price')}><input className={inp} inputMode="numeric" dir="ltr" value={c.price} onChange={(ev) => setC({ ...c, price: ev.target.value })} placeholder="15000" /></Lab>
        <Lab t={t('transport')} h={t('opt')}><input className={inp} inputMode="numeric" dir="ltr" value={c.transport} onChange={(ev) => setC({ ...c, transport: ev.target.value })} placeholder="1000" /></Lab>
      </div>
      <Pick t={t('engine')} value={c.engine} onChange={(v) => setC({ ...c, engine: v })} options={['petit', 'electrique', 'gros'].map((k) => [k, t(k)])} />
      <div aria-live="polite">{e && (
        <div className="mt-5 rounded-2xl border border-gold-500/25 bg-gold-500/[0.06] p-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div><p className="text-white/60 text-sm">{t('duty')}</p><p className="text-white text-xl font-bold mt-0.5" dir="ltr" style={{ textAlign: l === 'ar' ? 'right' : 'left' }}>{between(e.low, e.high)}</p></div>
            <div><p className="text-white/60 text-sm">{t('total')}</p><p className="text-gold-400 text-xl font-bold mt-0.5" dir="ltr" style={{ textAlign: l === 'ar' ? 'right' : 'left' }}>{between(e.totalLow, e.totalHigh)}</p></div>
          </div>
          {e.noTransport && <p className="text-amber-300/90 text-sm mt-3">{t('noT')}</p>}
          <Link href={order({ ...(res ? { situation: q.who } : {}), budget: String(e.totalHigh), carburant: c.engine === 'electrique' ? 'electrique' : 'essence' })} className="btn-gold mt-4 py-3 px-5 inline-flex items-center gap-2">{t('quote')} <ArrowRight size={15} className="rtl:rotate-180" /></Link>
          <a href={waLink(settings, t('waMsg').replace('{p}', `${c.price} €`).replace('{t}', e.noTransport ? t('noTr') : `${c.transport} €`).replace('{e}', t(c.engine)).replace('{x}', between(e.totalLow, e.totalHigh)))} onClick={() => trackEvent('import_wa_calc', { engine: c.engine })} target="_blank" rel="noopener noreferrer" className="mt-3 sm:ms-3 py-3 px-5 rounded-xl inline-flex items-center gap-2 border border-[#25D366]/50 text-[#5ee693] font-semibold"><MessageCircle size={16} />{t('wa')}</a>
        </div>)}</div>
      <p className="text-white/50 text-xs leading-relaxed mt-4">{t('note')}</p>
    </section>
  );
  const checkBox = (
    <section key="check" id="verifier" className={`${box} scroll-mt-28`}>
      {Title({ I: ShieldCheck, a: t('chkT'), b: t('chkS') })}
      <div className="space-y-4">
        <Pick t={t('who')} value={q.who} onChange={(v) => upd({ who: v })} options={['resident', 'retour', 'etranger'].map((k) => [k, t(k)])} />
        <Pick t={t('fuel')} value={q.fuel} onChange={(v) => upd({ fuel: v })} options={[['essence', t('essence')], ['hybride', t('hybride')], ['electrique', t('elec')], ['diesel', t('diesel')]]} />
        <div><p className="text-white/70 text-sm font-semibold mb-1.5">{t('reg')}</p>
          <div className="grid grid-cols-2 gap-3 max-w-sm">
            <select aria-label={t('month')} className={inp} value={q.m} onChange={(ev) => upd({ m: ev.target.value })}><option value="">{t('month')}</option>{Array.from({ length: 12 }, (_, k) => String(k + 1).padStart(2, '0')).map((m) => <option key={m} value={m}>{m}</option>)}</select>
            <select aria-label={t('year')} className={inp} value={q.y} onChange={(ev) => upd({ y: ev.target.value })}><option value="">{t('year')}</option>{years.map((y) => <option key={y} value={y}>{y}</option>)}</select>
          </div></div>
        {q.who === 'resident' && <Pick t={t('done')} value={q.done3y} onChange={(v) => upd({ done3y: v })} options={[[false, t('non')], [true, t('yes')]]} />}
        <button type="button" onClick={run} className="btn-gold py-3 px-6">{t('go')}</button>
      </div>
      <div aria-live="polite">{res && (
        <div className={`mt-5 rounded-2xl border p-5 ${tone}`}>
          <p className="font-bold flex items-center gap-2"><Ico size={18} className="shrink-0" />{t(res.level)}</p>
          {res.codes.length > 0 && <ul className="mt-2 space-y-1.5 text-white/75 text-sm leading-relaxed">{res.codes.map((k) => <li key={k}>{t(`c_${k}`)}</li>)}</ul>}
          {res.limit && res.level !== 'no' && <p className="mt-2 text-white/75 text-sm">{t('limit')} {monthName(res.limit)}.</p>}
          <Link href={order({ situation: q.who, ...(q.fuel !== 'diesel' ? { carburant: q.fuel } : {}) })} className="mt-4 inline-flex items-center gap-2 text-gold-400 font-semibold text-sm">{t('quote')} <ArrowRight size={14} className="rtl:rotate-180" /></Link>
        </div>)}</div>
    </section>
  );
  return <div className="space-y-5 mb-16">{first === 'calc' ? [calcBox, checkBox] : [checkBox, calcBox]}</div>;
}
