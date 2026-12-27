import { useState } from 'react';
import Link from 'next/link';
import { Scale, RefreshCw, AlertTriangle, ClipboardList, SearchCheck, FileText, ShoppingCart, Ship, KeyRound, ArrowRight } from 'lucide-react';
import { useLang } from '../lib/i18n';
import { estimate, adaptText, DEFAULT_RULES } from '../lib/importRules';

// Blocs des pages importation : étapes, comparateur de moteurs, règles en vigueur. Textes : [français, arabe, anglais, espagnol].
const IDX = { fr: 0, ar: 1, en: 2, es: 3 };
const useT = (X, pageLang, R) => { const { lang } = useLang(), l = pageLang || lang, i = IDX[l] ?? 0; return { l, i, t: (k) => adaptText(X[k][i], R) }; };
const Title = ({ a, b }) => <><h2 className="font-display text-2xl md:text-3xl font-bold text-white">{a}</h2>{b && <p className="text-white/65 text-sm md:text-base leading-relaxed mt-2 max-w-2xl">{b}</p>}</>;

// ── Les étapes ──
const S = [
  [ClipboardList, ['Votre demande', 'طلبك', 'Your request', 'Su solicitud'], ['Le modèle et le budget, ou le lien d’une annonce.', 'الموديل والميزانية، أو رابط إعلان.', 'The model and budget, or a link to an advert.', 'El modelo y el presupuesto, o el enlace de un anuncio.']],
  [SearchCheck, ['Vos droits vérifiés', 'التحقق من حقك', 'Your eligibility', 'Su derecho'], ['Votre situation, l’âge et le moteur de la voiture.', 'وضعيتك، وعمر السيارة ومحركها.', 'Your situation, the car’s age and engine.', 'Su situación, la edad y el motor del coche.']],
  [FileText, ['Devis écrit', 'عرض مكتوب', 'Written quote', 'Presupuesto escrito'], ['Voiture, transport, douane et service, ligne par ligne.', 'السيارة والنقل والجمارك والخدمة، سطراً بسطر.', 'Car, transport, customs and service, line by line.', 'Coche, transporte, aduana y servicio, línea a línea.']],
  [ShoppingCart, ['Achat à votre nom', 'الشراء باسمك', 'Bought in your name', 'Compra a su nombre'], ['Après votre accord et le contrôle des papiers.', 'بعد موافقتك ومراجعة الوثائق.', 'Once you agree and the papers are checked.', 'Tras su acuerdo y el control de los papeles.']],
  [Ship, ['Bateau et douane', 'الباخرة والجمارك', 'Ship and customs', 'Barco y aduana'], ['Vous suivez chaque étape en ligne.', 'تتابع كل مرحلة عبر الإنترنت.', 'You follow every stage online.', 'Sigue cada etapa en línea.']],
  [KeyRound, ['Vos clés à Oran', 'مفاتيحك في وهران', 'Your keys in Oran', 'Sus llaves en Orán'], ['Le transitaire termine la douane avec vous.', 'ينهي المخلّص الجمركي الإجراءات معك.', 'The customs agent finishes clearance with you.', 'El transitario termina la aduana con usted.']],
];
const SX = { h: ['De votre demande à vos clés', 'من طلبك إلى مفاتيحك', 'From your request to your keys', 'De su solicitud a sus llaves'] };
export function ImportSteps({ pageLang }) {
  const { i, t } = useT(SX, pageLang, null);
  return (
    <section className="mb-16">
      <Title a={t('h')} />
      <ol className="mt-7 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-7">
        {S.map(([I, a, b], n) => (
          <li key={n} className="flex gap-4">
            <span className="w-11 h-11 shrink-0 rounded-full border border-gold-500/35 bg-gold-500/10 flex items-center justify-center"><I size={19} className="text-gold-400" /></span>
            <div><h3 className="text-white font-bold">{n + 1}. {a[i]}</h3><p className="text-white/60 text-sm leading-relaxed mt-1">{b[i]}</p></div>
          </li>))}
      </ol>
    </section>
  );
}

// ── Même budget, pas la même douane ──
const C = {
  h: ['Même budget, pas la même douane', 'نفس الميزانية، وليست نفس الجمارك', 'Same budget, different customs', 'Mismo presupuesto, distinta aduana'],
  s: ['Écrivez un prix et comparez les moteurs. Le transport s’ajoute au calcul plus bas.', 'اكتب سعراً وقارن بين المحركات. يُضاف النقل في الحساب بالأسفل.', 'Enter a price and compare the engines. Transport is added in the calculator below.', 'Escriba un precio y compare los motores. El transporte se añade en el cálculo de abajo.'],
  p: ['Prix de la voiture, en €', 'سعر السيارة بالأورو', 'Car price, in €', 'Precio del coche, en €'],
  petit: ['Petit moteur', 'محرك صغير', 'Small engine', 'Motor pequeño'], petit2: ['essence ou hybride, 1,8 L ou moins', 'بنزين أو هجين، 1.8 لتر أو أقل', 'petrol or hybrid, 1.8 L or less', 'gasolina o híbrido, 1,8 L o menos'],
  gros: ['Gros moteur', 'محرك كبير', 'Big engine', 'Motor grande'], gros2: ['essence ou hybride, plus de 1,8 L', 'بنزين أو هجين، أكثر من 1.8 لتر', 'petrol or hybrid, over 1.8 L', 'gasolina o híbrido, más de 1,8 L'],
  electrique: ['Électrique', 'كهربائية', 'Electric', 'Eléctrico'], electrique2: ['100 % électrique', 'كهربائية 100 %', '100% electric', '100 % eléctrico'],
  d: ['de douane, environ', 'جمارك، تقريباً', 'customs, about', 'de aduana, aprox.'],
  go: ['Calculer avec mon transport', 'احسب مع النقل', 'Work it out with transport', 'Calcular con mi transporte'],
};
export function ImportCompare({ pageLang, rules = DEFAULT_RULES }) {
  const { t } = useT(C, pageLang, rules), [price, setPrice] = useState('15000');
  if (!rules.open) return null;
  const rows = ['electrique', 'petit', 'gros'].map((k) => [k, estimate({ price, engine: k }, rules)]), max = Math.max(1, ...rows.map(([, e]) => e?.high || 0));
  const n = (v) => `${v.toLocaleString('fr-FR').replace(/\u202f/g, '\u00a0')}\u00a0€`;
  return (
    <section id="comparer" className="mb-10 scroll-mt-28">
      <Title a={t('h')} b={t('s')} />
      <label className="block mt-6 max-w-xs"><span className="block text-white/70 text-sm font-semibold mb-1.5">{t('p')}</span>
        <input inputMode="numeric" dir="ltr" value={price} onChange={(e) => setPrice(e.target.value)} className="w-full bg-white/[0.04] border border-white/[0.14] focus:border-gold-500/60 rounded-xl px-4 py-3 text-white text-lg font-bold outline-none transition-colors" /></label>
      <div className="mt-6 space-y-5" aria-live="polite">
        {rows.map(([k, e]) => (
          <div key={k}>
            <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5">
              <p className="text-white font-bold">{t(k)} <span className="text-white/55 font-normal text-sm">{t(`${k}2`)}</span></p>
              <p className="text-white/60 text-sm">{t('d')} <bdi className={`text-lg font-bold ${k === 'gros' ? 'text-red-300' : 'text-gold-400'}`}>{e ? `${n(e.low)} – ${n(e.high)}` : '…'}</bdi></p>
            </div>
            <div className="mt-2 h-3 rounded-full bg-white/[0.06] overflow-hidden"><div className={`h-full rounded-full transition-[width] duration-500 ${k === 'gros' ? 'bg-red-400/80' : 'bg-gold-500'}`} style={{ width: `${e ? Math.max(2, e.high / max * 100) : 0}%` }} /></div>
          </div>))}
      </div>
      <a href="#calcul" className={`mt-6 inline-flex items-center gap-2 text-gold-400 font-semibold text-sm py-2`}>{t('go')} <ArrowRight size={15} className="rtl:rotate-180" /></a>
    </section>
  );
}

// ── Les règles en vigueur ──
const Y = [(v) => `${v} ans`, (v) => `${v} سنوات`, (v) => `${v} years`, (v) => `${v} años`], P = (v, i) => (i === 2 ? `${v}%` : `${v} %`);
const K = {
  h: ['Les règles en vigueur', 'القواعد المعمول بها', 'The rules in force', 'Las normas en vigor'],
  c: ['Presse algérienne suivie chaque jour. Dernier contrôle : ', 'نتابع الصحافة الجزائرية يومياً. آخر تحقق: ', 'Algerian press followed daily. Last check: ', 'Seguimos la prensa argelina a diario. Última revisión: '],
  age: ['Âge maximum de la voiture', 'العمر الأقصى للسيارة', 'Maximum car age', 'Edad máxima del coche'], ageCcr: ['Âge maximum avec un CCR', 'العمر الأقصى مع CCR', 'Maximum age with a CCR', 'Edad máxima con CCR'],
  every: ['Une voiture par personne tous les', 'سيارة واحدة لكل شخص كل', 'One car per person every', 'Un coche por persona cada'], diesel: ['Diesel', 'ديزل', 'Diesel', 'Diésel'],
  petit: ['Réduction de douane, petit moteur', 'تخفيض الجمارك، محرك صغير', 'Customs reduction, small engine', 'Reducción de aduana, motor pequeño'], gros: ['Réduction de douane, gros moteur', 'تخفيض الجمارك، محرك كبير', 'Customs reduction, big engine', 'Reducción de aduana, motor grande'], electrique: ['Réduction de douane, électrique', 'تخفيض الجمارك، كهربائية', 'Customs reduction, electric', 'Reducción de aduana, eléctrico'],
  cc: ['Limite entre petit et gros moteur', 'الحد بين المحرك الصغير والكبير', 'Limit between small and big engine', 'Límite entre motor pequeño y grande'], open: ['Importation par un particulier', 'الاستيراد من طرف الأفراد', 'Imports by individuals', 'Importación por particulares'],
  yes: ['accepté', 'مقبول', 'accepted', 'admitido'], no: ['refusé', 'مرفوض', 'refused', 'rechazado'], on: ['ouverte', 'مفتوح', 'open', 'abierta'], off: ['suspendue', 'معلّق', 'suspended', 'suspendida'],
  ch: ['Changement du', 'تغيير بتاريخ', 'Changed on', 'Cambio del'],
  doubt: ['Un changement est annoncé sur ce point, nous le vérifions', 'أُعلن عن تغيير في هذه النقطة، ونحن نتحقق منه', 'A change has been announced on this point and we are checking it', 'Se ha anunciado un cambio en este punto y lo estamos comprobando'],
  f: ['Repères pour préparer votre projet. Chaque dossier est revérifié avant tout paiement.', 'معلومات إرشادية لتحضير مشروعك. نعيد التحقق من كل ملف قبل أي دفع.', 'A guide for planning. Every case is checked again before any payment.', 'Orientación para preparar su proyecto. Cada expediente se comprueba de nuevo antes de cualquier pago.'],
};
export function ImportRules({ pageLang, rules: R = DEFAULT_RULES }) {
  const { l, i, t } = useT(K, pageLang, null);
  const day = (d) => new Intl.DateTimeFormat(l === 'ar' ? 'ar-DZ-u-nu-latn' : l, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${d}T12:00:00Z`));
  const val = (k, v) => (k === 'diesel' ? t(v ? 'yes' : 'no') : k === 'open' ? t(v ? 'on' : 'off') : k === 'cc' ? `${i === 0 || i === 3 ? String(v).replace('.', ',') : v} ${i === 1 ? 'لتر' : 'L'}` : ['age', 'ageCcr', 'every'].includes(k) ? Y[i](v) : P(v, i));
  return (
    <section id="regles" className="mb-16 scroll-mt-28 rounded-3xl border border-gold-500/20 bg-gold-500/[0.04] p-5 sm:p-8">
      <div className="flex items-start gap-3"><Scale size={22} className="text-gold-400 shrink-0 mt-1.5" /><div><h2 className="font-display text-2xl md:text-3xl font-bold text-white">{t('h')}</h2>
        <p className="text-white/65 text-sm mt-1.5">{t('c')}<bdi>{day(R.checked)}</bdi></p></div></div>
      <dl className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-x-10">
        {['open', 'age', 'every', 'petit', 'gros', 'electrique', 'cc', 'diesel', 'ageCcr'].map((k) => (
          <div key={k} className="flex items-baseline justify-between gap-4 border-b border-white/[0.07] py-3"><dt className="text-white/65 text-sm">{t(k)}</dt><dd className="text-white font-bold text-end whitespace-nowrap"><bdi>{val(k, R[k])}</bdi></dd></div>))}
      </dl>
      {R.doubt && <p className="mt-5 flex gap-2.5 text-amber-300 text-sm leading-relaxed"><AlertTriangle size={17} className="shrink-0 mt-0.5" /><span>{t('doubt')} : {t(R.doubt.key)}.</span></p>}
      {R.log.length > 0 && <ul className="mt-5 space-y-2">{[...R.log].reverse().map((c, n) => <li key={n} className="flex gap-2.5 text-white/80 text-sm leading-relaxed"><RefreshCw size={15} className="text-gold-400 shrink-0 mt-0.5" /><span>{t('ch')} <bdi>{day(c.d)}</bdi> : {t(c.key)}, <bdi>{val(c.key, c.from)}</bdi> → <b><bdi>{val(c.key, c.to)}</bdi></b></span></li>)}</ul>}
      <p className="text-white/50 text-xs leading-relaxed mt-5">{t('f')}</p>
    </section>
  );
}

// ── Sommaire de la page ──
const N = { comparer: ['Comparer', 'قارن', 'Compare', 'Comparar'], calcul: ['Calculer', 'احسب', 'Calculate', 'Calcular'], verifier: ['Vérifier mes droits', 'تحقق من حقك', 'Check my rights', 'Comprobar'], regles: ['Les règles', 'القواعد', 'The rules', 'Las normas'], modeles: ['Les modèles', 'الموديلات', 'The models', 'Los modelos'] };
export function ImportNav({ pageLang, ids }) {
  const { t } = useT(N, pageLang, null);
  return <nav className="mb-10 flex flex-wrap gap-2">{ids.map((k) => <a key={k} href={`#${k}`} className="border border-white/[0.14] hover:border-gold-500/50 text-white/80 hover:text-gold-300 rounded-full px-4 py-2.5 text-sm font-semibold transition-colors">{t(k)}</a>)}</nav>;
}

// ── Accueil : le calcul en vue (la pub dit « Calcule la tienne ») ──
const H = { h: ['Importer une voiture en Algérie : combien de douane ?', 'استيراد سيارة إلى الجزائر: كم تبلغ الجمارك؟', 'Importing a car to Algeria: how much is customs?', 'Importar un coche a Argelia: ¿cuánto es la aduana?'], s: ['Comparez les moteurs et calculez en quelques secondes.', 'قارن بين المحركات واحسب في ثوانٍ.', 'Compare engines and get an estimate in seconds.', 'Compare motores y calcule en segundos.'], b: ['Calculer la douane', 'احسب الجمارك', 'Work out customs', 'Calcular la aduana'] };
export function ImportBand() {
  const { l, t } = useT(H, null, null), to = { ar: '/ar/istirad/jamarik-sayara-aljazair', en: '/en/import/algeria-car-customs' }[l] || '/dedouanement-voiture-algerie';
  return (
    <section className="px-5 py-6 md:py-8 bg-[#0c0b08] border-y border-gold-500/15">
      <div className="max-w-6xl mx-auto flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-6">
        <Ship size={30} className="hidden sm:block text-gold-400 shrink-0" />
        <div className="flex-1"><h2 className="text-white font-bold text-lg md:text-xl leading-snug">{t('h')}</h2><p className="text-white/60 text-sm mt-1">{t('s')}</p></div>
        <Link href={to} className="btn-gold py-3.5 px-6 inline-flex items-center justify-center gap-2 whitespace-nowrap">{t('b')} <ArrowRight size={15} className="rtl:rotate-180" /></Link>
      </div>
    </section>
  );
}
