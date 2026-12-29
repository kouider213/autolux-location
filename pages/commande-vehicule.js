import { getRules } from '../lib/rules';
import { es } from '../lib/es';
import Head from 'next/head';
import Link from 'next/link';
import { useState, useEffect, cloneElement, isValidElement } from 'react';
import { useRouter } from 'next/router';
import {
  Globe, Search, FileCheck, Wallet, Truck, ShieldCheck, AlertTriangle,
  Send, Car, MapPin, Gauge, Fuel, Settings, Calendar, Palette, MessageCircle, CheckCircle2, Copy, Loader2,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import { useLang } from '../lib/i18n';
import { useSettings, waNumber } from '../lib/settings';
import { trackEvent } from '../lib/tracker';

const ACOMPTE_PCT = 50; // % acompte affiché

const STEP_ICONS = [FileCheck, Search, Wallet, ShieldCheck, Globe, Truck, CheckCircle2];
const COND_KEYS = ['c1','c2','c3','c4','c5','c6','c7','c8','c9','c10','c11'];

const emptyForm = {
  nom: '', prenom: '', whatsapp: '', ville: '',
  situation: '', type: '', marque: '', modele: '', annee_min: '', km_max: '',
  carburant: '', boite: '', budget: '', devise: 'EUR',
  origine: '', delai: '', couleur: '', options: '',
  etat: 'occasion', liens: '', message: '', referral: '',
};

// 26/12 : défini ICI et pas dans la page (sinon chaque lettre tapée recrée la case et le client perd son curseur)
const Field = ({ label, icon: Icon, children }) => (
  <label className="block">
    <span className="flex items-center gap-1.5 text-white/65 text-xs font-semibold mb-1.5">
      {Icon && <Icon size={12} className="text-gold-500/70" />}{label}
    </span>
    {isValidElement(children) ? cloneElement(children, { 'aria-label': label }) : children}
  </label>
);

export default function CommandeVehiculePage() {
  const { t, lang } = useLang();
  const WHATSAPP = waNumber(useSettings());
  const L = (fr, arT, enT) => (lang === 'ar' ? arT : lang === 'en' ? enT : es(lang, fr));
  const [form, setForm]       = useState(emptyForm);
  const [accept, setAccept]   = useState(false);
  const [error, setError]     = useState('');
  const [mode, setMode]       = useState('find');   // 27/12 : 'find' = cherchez pour moi · 'ad' = j'ai trouvé une annonce
  const [more, setMore]       = useState(false);    // précisions facultatives repliées
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult]   = useState(null); // { ref }

  // Arrivée depuis le calculateur ou le test « puis-je importer ? » : on ne redemande pas ce qui est déjà répondu
  const router = useRouter();
  useEffect(() => {
    if (!router.isReady) return;
    const q = router.query, one = (v) => (typeof v === 'string' ? v : ''), p = {};
    if (['resident', 'retour', 'etranger'].includes(q.situation)) p.situation = q.situation;
    const c = { essence: 'essence', hybride: 'hybride', electrique: 'électrique' }[one(q.carburant)]; if (c) p.carburant = c;
    if (/^\d{3,7}$/.test(one(q.budget))) p.budget = q.budget;
    for (const k of ['marque', 'modele']) if (one(q[k])) p[k] = one(q[k]).slice(0, 40);
    if (q.annonce !== undefined) setMode('ad');
    if (Object.keys(p).length) setForm((s) => ({ ...s, ...p }));
  }, [router.isReady]); // eslint-disable-line react-hooks/exhaustive-deps
  const SITU = {
    resident: L('Je réside en Algérie', 'أقيم في الجزائر', 'I live in Algeria'),
    retour: L('Je rentre définitivement (CCR)', 'أعود نهائياً (CCR)', 'I am moving back for good (CCR)'),
    etranger: L('Je vis à l’étranger', 'أعيش في الخارج', 'I live abroad'),
  };
  const M = (fr, arT, enT, esT) => ({ ar: arT, en: enT, es: esT }[lang] || fr);
  const exYear = String(new Date().getFullYear() - 1);

  const set = (f) => (e) => setForm(s => ({ ...s, [f]: e.target.value }));
  const cur = form.devise === 'DZD' ? 'DA' : '€';
  const ar = lang === 'ar';

  const buildMessage = () => {
    const L = [];
    if (ar) {
      L.push('🚗 *طلب اقتناء / استيراد سيارة*');
      L.push('— فيك كونسيرجري —');
      L.push('');
      L.push('*👤 الزبون*');
      L.push(`الاسم : ${form.nom} ${form.prenom}`);
      L.push(`واتساب : ${form.whatsapp}`);
      if (form.ville) L.push(`المدينة/البلد : ${form.ville}`);
      if (form.situation) L.push(`الوضعية : ${SITU[form.situation]}`);
      L.push('');
      L.push('*🚘 السيارة المطلوبة*');
      if (form.type)    L.push(`النوع : ${form.type}`);
      if (form.marque)  L.push(`الماركة : ${form.marque}`);
      if (form.modele)  L.push(`الموديل : ${form.modele}`);
      if (form.annee_min) L.push(`أقدم سنة : ${form.annee_min}`);
      if (form.km_max)  L.push(`أقصى كيلومتراج : ${form.km_max}`);
      if (form.carburant) L.push(`الوقود : ${form.carburant}`);
      if (form.boite)   L.push(`علبة السرعة : ${form.boite}`);
      if (form.couleur) L.push(`اللون : ${form.couleur}`);
      L.push(`الحالة : ${form.etat}`);
      if (form.options) L.push(`خيارات : ${form.options}`);
      L.push('');
      L.push('*💰 الميزانية والشروط*');
      if (form.budget)  L.push(`أقصى ميزانية : ${form.budget} ${cur}`);
      if (form.origine) L.push(`بلد المنشأ المرغوب : ${form.origine}`);
      if (form.delai)   L.push(`الأجل المرغوب : ${form.delai}`);
      if (form.liens)   { L.push(''); L.push(`*🔗 أمثلة :* ${form.liens}`); }
      if (form.message) { L.push(''); L.push(`*📝 رسالة :* ${form.message}`); }
      L.push('');
      L.push('_قرأتُ وأوافق على أن يُدرَس طلبي وألّا يُؤكَّد الطلب إلا بعد التأكيد الكتابي._');
      return L.join('\n');
    }
    if (lang === 'en') {
      L.push('🚗 *VEHICLE ORDER / IMPORT REQUEST*');
      L.push('— Fik Conciergerie —');
      L.push('');
      L.push('*👤 CLIENT*');
      L.push(`Name: ${form.nom} ${form.prenom}`);
      L.push(`WhatsApp: ${form.whatsapp}`);
      if (form.ville) L.push(`City/Country: ${form.ville}`);
      if (form.situation) L.push(`Situation: ${SITU[form.situation]}`);
      L.push('');
      L.push('*🚘 VEHICLE WANTED*');
      if (form.type)    L.push(`Type: ${form.type}`);
      if (form.marque)  L.push(`Brand: ${form.marque}`);
      if (form.modele)  L.push(`Model: ${form.modele}`);
      if (form.annee_min) L.push(`Min year: ${form.annee_min}`);
      if (form.km_max)  L.push(`Max mileage: ${form.km_max}`);
      if (form.carburant) L.push(`Fuel: ${form.carburant}`);
      if (form.boite)   L.push(`Gearbox: ${form.boite}`);
      if (form.couleur) L.push(`Colour: ${form.couleur}`);
      L.push(`Condition: ${form.etat}`);
      if (form.options) L.push(`Options: ${form.options}`);
      L.push('');
      L.push('*💰 BUDGET & TERMS*');
      if (form.budget)  L.push(`Max budget: ${form.budget} ${cur}`);
      if (form.origine) L.push(`Preferred origin country: ${form.origine}`);
      if (form.delai)   L.push(`Preferred timeframe: ${form.delai}`);
      if (form.liens)   { L.push(''); L.push(`*🔗 Examples:* ${form.liens}`); }
      if (form.message) { L.push(''); L.push(`*📝 Message:* ${form.message}`); }
      L.push('');
      L.push('_I have read and accept that my request will be reviewed and the order confirmed only after written confirmation._');
      return L.join('\n');
    }
    L.push('🚗 *DEMANDE DE COMMANDE / IMPORTATION VÉHICULE*');
    L.push('— Fik Conciergerie —');
    L.push('');
    L.push('*👤 CLIENT*');
    L.push(`Nom : ${form.nom} ${form.prenom}`);
    L.push(`WhatsApp : ${form.whatsapp}`);
    if (form.ville) L.push(`Ville/Pays : ${form.ville}`);
    if (form.situation) L.push(`Situation : ${SITU[form.situation]}`);
    L.push('');
    L.push('*🚘 VÉHICULE RECHERCHÉ*');
    if (form.type)    L.push(`Type : ${form.type}`);
    if (form.marque)  L.push(`Marque : ${form.marque}`);
    if (form.modele)  L.push(`Modèle : ${form.modele}`);
    if (form.annee_min) L.push(`Année min : ${form.annee_min}`);
    if (form.km_max)  L.push(`Km max : ${form.km_max}`);
    if (form.carburant) L.push(`Carburant : ${form.carburant}`);
    if (form.boite)   L.push(`Boîte : ${form.boite}`);
    if (form.couleur) L.push(`Couleur : ${form.couleur}`);
    L.push(`État : ${form.etat}`);
    if (form.options) L.push(`Options : ${form.options}`);
    L.push('');
    L.push('*💰 BUDGET & CONDITIONS*');
    if (form.budget)  L.push(`Budget max : ${form.budget} ${cur}`);
    if (form.origine) L.push(`Pays d'origine souhaité : ${form.origine}`);
    if (form.delai)   L.push(`Délai souhaité : ${form.delai}`);
    if (form.liens)   { L.push(''); L.push(`*🔗 Exemples :* ${form.liens}`); }
    if (form.message) { L.push(''); L.push(`*📝 Message :* ${form.message}`); }
    L.push('');
    L.push('_J\'ai lu et j\'accepte que ma demande soit étudiée et que la commande ne soit validée qu\'après confirmation écrite._');
    return L.join('\n');
  };

  const handleSubmit = async () => {
    const E = ar
      ? { name: 'الاسم واللقب إجباريان.', wa: 'رقم واتساب إجباري.', veh: 'حدّد على الأقل نوع أو ماركة السيارة.', acc: 'يجب الموافقة على الشروط لإرسال الطلب.' }
      : lang === 'en'
        ? { name: 'Please enter your first and last name.', wa: 'Please enter your WhatsApp number.', veh: 'Please give at least the type or make of the car.', acc: 'Please accept the conditions to send your request.' }
        : { name: es(lang, 'Nom et prénom obligatoires.'), wa: es(lang, 'Numéro WhatsApp obligatoire.'), veh: es(lang, 'Indiquez au moins le type ou la marque du véhicule.'), acc: es(lang, 'Vous devez accepter les conditions pour envoyer la demande.') };
    if (!form.nom.trim() || !form.prenom.trim()) { setError(E.name); return; }
    if (!form.whatsapp.trim()) { setError(E.wa); return; }
    if (mode === 'ad' && !form.liens.trim()) { setError(M('Collez le lien de l’annonce.', 'الصق رابط الإعلان.', 'Paste the link to the listing.', 'Pegue el enlace del anuncio.')); return; }
    if (mode === 'find' && !form.marque.trim() && !form.modele.trim() && !form.type.trim()) { setError(E.veh); return; }
    if (!accept) { setError(E.acc); return; }
    setError('');
    setSubmitting(true);

    // Enregistre la commande en base (suivi A→Z) — best effort, ne bloque jamais WhatsApp
    let ref = null;
    try {
      const r = await fetch('/api/create-import-order', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          client_name: `${form.nom} ${form.prenom}`.trim(), client_phone: form.whatsapp, client_city: form.ville, lang,
          vehicle_brand: form.marque, vehicle_model: form.modele, vehicle_year: form.annee_min, vehicle_type: form.type,
          vehicle_fuel: form.carburant, vehicle_gearbox: form.boite, vehicle_color: form.couleur,
          vehicle_specs: [form.situation ? `Client : ${{ resident: 'réside en Algérie', retour: 'retour définitif (CCR)', etranger: 'vit à l’étranger' }[form.situation]}` : '', mode === 'ad' ? 'Annonce à vérifier' : '', form.options, form.km_max ? `Km max: ${form.km_max}` : '', form.etat ? `État: ${form.etat}` : '', form.liens, form.message].filter(Boolean).join(' · '),
          budget: form.budget || null, currency: form.devise, country_origin: form.origine, deadline: form.delai,
          referral_code: form.referral || null, ad_link: mode === 'ad' ? form.liens.trim().slice(0, 500) : null,
        }),
      });
      const d = await r.json();
      if (d?.ok) ref = d.ref;
    } catch { /* silencieux : WhatsApp reste le canal principal */ }

    setSubmitting(false);
    const wmsg = buildMessage() + (ref ? `\n\n${ar ? 'رقم طلبي' : lang === 'en' ? 'My order no.' : es(lang, 'N° de ma commande')} : ${ref}` : '');
    const waUrl = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(wmsg)}`;
    const w = window.open(waUrl, '_blank');
    if (!ref && !w) window.location.href = waUrl;   // iPhone : fenêtre bloquée et rien d'enregistré → on ouvre WhatsApp ici
    if (ref) { setResult({ ref, waUrl }); window.scrollTo({ top: 0, behavior: 'smooth' }); }
    // Conversion tracking (GA4 + Meta Pixel) — non-bloquant
    trackEvent('import_order', { budget: form.budget || null, marque: form.marque || null });
  };

  const copyRef = () => { if (result?.ref) { navigator.clipboard.writeText(result.ref); } };


  const inputCls = "w-full bg-white/[0.04] border border-white/[0.07] focus:border-gold-500/40 rounded-xl px-4 py-3 text-white text-base sm:text-sm placeholder-white/25 outline-none transition-colors";

  return (
    <>
      <Head>
        <title>{{ en: "Order & import a vehicle — Fik Conciergerie", ar: "طلب واستيراد السيارات — فيك كونسيرجري", es: "Pedido e importación de vehículos — Fik Conciergerie" }[lang] || "Commande & Importation de véhicule — Fik Conciergerie"}</title>
        <meta name="description" content={{ en: "Order the car you want. Fik Conciergerie finds it and organises the purchase and transport to Algeria.", ar: "اطلب سيارتك. فيك كونسيرجري تبحث عنها وتشتريها وتوصلها إلى الجزائر." }[lang] || "Commandez le véhicule de vos rêves. Fik Conciergerie le recherche et organise l'achat et le transport jusqu'en Algérie. Demande sur mesure via WhatsApp."} />
      </Head>

      <div className="grain min-h-screen bg-[#0a0a0a]">
        <Navbar />

        {/* Hero */}
        <div className="relative pt-32 pb-16 px-5 overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-b from-[#0f0f0f] to-[#0a0a0a]" />
          <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-gold-500/25 to-transparent" />
          <div className="absolute top-20 start-1/3 w-72 h-72 bg-gold-500/[0.05] rounded-full blur-[100px] pointer-events-none" />
          <div className="relative max-w-3xl mx-auto text-center">
            <div className="inline-flex items-center gap-2 bg-gold-500/10 border border-gold-500/20 text-gold-400 text-xs font-bold uppercase tracking-widest px-4 py-2 rounded-full mb-6"><Globe size={11} /> {t('order.badge')}</div>
            <h1 className="font-display text-4xl md:text-6xl font-bold text-white leading-tight mb-5">
              {t('order.title1')}<br /><span className="bg-gradient-to-r from-gold-300 via-gold-400 to-gold-600 bg-clip-text text-transparent italic">{t('order.title2')}</span>
            </h1>
            <p className="text-white/40 max-w-xl mx-auto text-base leading-relaxed">
              {t('order.subtitle')}
            </p>
          </div>
        </div>

        <div className="px-5 pb-28 max-w-5xl mx-auto space-y-16">

          {/* Confirmation : commande enregistrée + numéro de suivi */}
          {result?.ref && (
            <section className="max-w-2xl mx-auto">
              <div className="bg-gradient-to-b from-emerald-500/[0.08] to-[#111] border border-emerald-500/25 rounded-3xl p-7 text-center">
                <div className="w-14 h-14 bg-emerald-500/15 rounded-full flex items-center justify-center mx-auto mb-4"><CheckCircle2 size={26} className="text-emerald-400" /></div>
                <h2 className="text-white font-bold text-xl mb-2">{L('Votre demande est enregistrée ✅', 'تم تسجيل طلبك ✅', 'Your request is registered ✅')}</h2>
                <p className="text-white/45 text-sm mb-5">{L('Conservez votre numéro de commande pour suivre votre importation à tout moment.', 'احتفظ برقم طلبك لتتبّع استيراد سيارتك في أي وقت.', 'Keep your order number to track your import at any time.')}</p>
                <div className="inline-flex items-center gap-3 bg-white/[0.05] border border-white/10 rounded-xl px-5 py-3 mb-5">
                  <span className="font-mono font-bold text-gold-400 text-lg tracking-wider">{result.ref}</span>
                  <button onClick={copyRef} className="text-white/40 hover:text-gold-400" aria-label="Copier"><Copy size={16} /></button>
                </div>
                <div className="flex flex-col sm:flex-row gap-2.5 justify-center">
                  <Link href={`/suivi-import/${result.ref}`} className="btn-gold px-6 py-3 justify-center"><Search size={15} />{L('Suivre ma commande', 'تتبّع طلبي', 'Track my order')}</Link>
                  <a href={result.waUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center justify-center gap-2 bg-[#25D366] text-[#062a14] font-bold rounded-xl px-6 py-3 text-sm"><MessageCircle size={15} />{L('Envoyer sur WhatsApp', 'إرسال عبر واتساب', 'Send on WhatsApp')}</a>
                  <button onClick={() => setResult(null)} className="border border-white/12 text-white/60 hover:text-white rounded-xl px-6 py-3 text-sm font-semibold">{L('Nouvelle demande', 'طلب آخر', 'New request')}</button>
                </div>
              </div>
            </section>
          )}

          {/* Comment ça fonctionne */}
          <section>
            <div className="text-center mb-10">
              <span className="section-badge mb-4 inline-block">{t('os.badge')}</span>
              <h2 className="font-display text-3xl md:text-4xl font-bold text-white">{t('order.how')}</h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {STEP_ICONS.map((Icon, i) => (
                <div key={i} className="relative bg-[#141414] border border-white/[0.06] rounded-2xl p-6">
                  <div className="absolute -top-2.5 -start-2.5 w-7 h-7 bg-gold-500 rounded-full flex items-center justify-center text-[11px] font-black text-noir-950 shadow-[0_0_12px_rgba(226,182,20,0.4)]">{i + 1}</div>
                  <div className="w-11 h-11 bg-gold-500/10 border border-gold-500/20 rounded-xl flex items-center justify-center mb-4"><Icon size={19} className="text-gold-400" /></div>
                  <h3 className="text-white font-bold text-sm mb-1.5 leading-tight">{t(`s${i + 1}t`)}</h3>
                  <p className="text-white/40 text-xs leading-relaxed">{t(`s${i + 1}d`)}</p>
                </div>
              ))}
            </div>
          </section>

          {/* Formulaire */}
          <section>
            <div className="text-center mb-10">
              <span className="section-badge mb-4 inline-block">{t('os.dq_badge')}</span>
              <h2 className="font-display text-3xl md:text-4xl font-bold text-white">{t('os.dq_t1')} <span className="text-gold-gradient italic">{t('os.dq_t2')}</span></h2>
              <p className="text-white/35 mt-3 text-sm">{t('os.dq_sub')}</p>
            </div>

            <div className="bg-[#111]/80 backdrop-blur-xl border border-white/[0.07] rounded-3xl p-6 sm:p-8 space-y-7">

              {/* 27/12 : deux chemins, et seulement l'essentiel à remplir */}
              <div role="group" className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {[['find', Search, M('Cherchez pour moi', 'ابحثوا لي', 'Search for me', 'Búsquenlo por mí'), M('Je connais le modèle ou le budget', 'أعرف الموديل أو الميزانية', 'I know the model or the budget', 'Conozco el modelo o el presupuesto')],
                  ['ad', ShieldCheck, M('J’ai trouvé une annonce', 'وجدت إعلاناً', 'I found a listing', 'He encontrado un anuncio'), M('Vous la vérifiez avant que je paie', 'تتحققون منه قبل أن أدفع', 'You check it before I pay', 'Lo comprueban antes de que pague')]].map(([k, I, a, b]) => (
                  <button key={k} type="button" aria-pressed={mode === k} onClick={() => { setMode(k); setError(''); }}
                    className={`flex items-center gap-3 text-start p-4 rounded-2xl border transition-colors ${mode === k ? 'bg-gold-500/10 border-gold-500/50' : 'bg-white/[0.03] border-white/[0.08] hover:border-gold-500/30'}`}>
                    <I size={20} className={`flex-shrink-0 ${mode === k ? 'text-gold-400' : 'text-white/45'}`} />
                    <span><span className="block text-white font-bold text-sm">{a}</span><span className="block text-white/60 text-xs mt-0.5">{b}</span></span>
                  </button>))}
              </div>

              {mode === 'ad' && (
                <Field label={M('Lien de l’annonce', 'رابط الإعلان', 'Link to the listing', 'Enlace del anuncio')}>
                  <input value={form.liens} onChange={set('liens')} inputMode="url" autoCapitalize="none" placeholder="https://..." className={inputCls} dir="ltr" />
                </Field>)}

              {/* Identité */}
              <div>
                <p className="text-gold-400/80 text-[11px] font-black uppercase tracking-widest mb-4">{t('os.coords')}</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Field label={t('f.nom')}><input aria-label="Benali" value={form.nom} onChange={set('nom')} placeholder="Benali" className={inputCls} /></Field>
                  <Field label={t('f.prenom')}><input aria-label="Karim" value={form.prenom} onChange={set('prenom')} placeholder="Karim" className={inputCls} /></Field>
                  <Field label={t('f.wa')} icon={MessageCircle}><input aria-label="+33 6… ou +213 6…" value={form.whatsapp} onChange={set('whatsapp')} type="tel" placeholder="+33 6… / +213 6…" className={inputCls} inputMode="tel" /></Field>
                  {more && <Field label={t('f.ville')} icon={MapPin}><input aria-label="Oran, Algérie" value={form.ville} onChange={set('ville')} placeholder="Oran, Algérie" className={inputCls} /></Field>}
                </div>
              </div>

              {/* Situation : c'est elle qui décide des règles d'importation */}
              <Field label={L('Votre situation (pour une importation)', 'وضعيتك (للاستيراد)', 'Your situation (for an import)')}>
                <select value={form.situation} onChange={set('situation')} className={inputCls}><option value="">{L('À préciser', 'للتحديد', 'To be specified')}</option>{Object.entries(SITU).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
              </Field>

              {/* Véhicule */}
              {mode === 'find' && (<>
              <div>
                <p className="text-gold-400/80 text-[11px] font-black uppercase tracking-widest mb-4">{t('os.vehicle')}</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Field label={t('f.type')} icon={Car}><input aria-label={lang === 'ar' ? 'SUV، سيدان، مدينية...' : lang === 'en' ? 'SUV, sedan, city car...' : es(lang, 'SUV, berline, citadine...')} value={form.type} onChange={set('type')} placeholder={lang === 'ar' ? 'SUV، سيدان، مدينية...' : lang === 'en' ? 'SUV, sedan, city car...' : es(lang, 'SUV, berline, citadine...')} className={inputCls} /></Field>
                  <Field label={t('f.marque')}><input aria-label="Volkswagen" value={form.marque} onChange={set('marque')} placeholder="Volkswagen" className={inputCls} /></Field>
                  <Field label={t('f.modele')}><input aria-label="Golf 8" value={form.modele} onChange={set('modele')} placeholder="Golf 8" className={inputCls} /></Field>
                  {more && <>
                  <Field label={t('f.etat')}><select value={form.etat} onChange={set('etat')} className={inputCls}><option value="occasion">{t('f.etat_occ')}</option><option value="neuf">{t('f.etat_neuf')}</option><option value="indifferent">{t('f.etat_ind')}</option></select></Field>
                  <Field label={t('f.annee')} icon={Calendar}><input aria-label={exYear} type="number" value={form.annee_min} onChange={set('annee_min')} placeholder={exYear} className={inputCls} /></Field>
                  <Field label={t('f.km')} icon={Gauge}><input aria-label="30000" type="number" value={form.km_max} onChange={set('km_max')} placeholder="30000" className={inputCls} /></Field>
                  <Field label={t('f.carburant')} icon={Fuel}><select value={form.carburant} onChange={set('carburant')} className={inputCls}><option value="">{t('f.indifferent')}</option><option value="essence">{lang === 'ar' ? 'بنزين' : lang === 'en' ? 'Petrol' : es(lang, 'Essence')}</option><option value="diesel">{lang === 'ar' ? 'ديزل' : 'Diesel'}</option><option value="hybride">{lang === 'ar' ? 'هجين' : lang === 'en' ? 'Hybrid' : es(lang, 'Hybride')}</option><option value="électrique">{lang === 'ar' ? 'كهربائي' : lang === 'en' ? 'Electric' : es(lang, 'Électrique')}</option></select>{form.carburant === 'diesel' && <span className="block text-amber-300/90 text-xs mt-2 leading-relaxed">{L('Le diesel de moins de 3 ans n’est pas accepté à l’importation. On peut le chercher en Algérie.', 'الديزل أقل من 3 سنوات غير مقبول للاستيراد. يمكننا البحث عنه في الجزائر.', 'Diesel cars under 3 years old cannot be imported. We can look for one in Algeria.')}</span>}</Field>
                  <Field label={t('f.boite')} icon={Settings}><select value={form.boite} onChange={set('boite')} className={inputCls}><option value="">{t('f.indifferent')}</option><option value="automatique">{lang === 'ar' ? 'أوتوماتيك' : lang === 'en' ? 'Automatic' : es(lang, 'Automatique')}</option><option value="manuelle">{lang === 'ar' ? 'يدوي' : lang === 'en' ? 'Manual' : es(lang, 'Manuelle')}</option></select></Field>
                  <Field label={t('f.couleur')} icon={Palette}><input aria-label={lang === 'ar' ? 'أسود، أبيض...' : lang === 'en' ? 'Black, white...' : es(lang, 'Noir, blanc...')} value={form.couleur} onChange={set('couleur')} placeholder={lang === 'ar' ? 'أسود، أبيض...' : lang === 'en' ? 'Black, white...' : es(lang, 'Noir, blanc...')} className={inputCls} /></Field>
                  <Field label={t('f.options')}><input aria-label={lang === 'ar' ? 'GPS، فتحة سقف، جلد...' : lang === 'en' ? 'GPS, sunroof, leather...' : es(lang, 'GPS, toit ouvrant, cuir...')} value={form.options} onChange={set('options')} placeholder={lang === 'ar' ? 'GPS، فتحة سقف، جلد...' : lang === 'en' ? 'GPS, sunroof, leather...' : es(lang, 'GPS, toit ouvrant, cuir...')} className={inputCls} /></Field>
                  </>}
                </div>
              </div>
              </>)}

              {/* Budget */}
              {mode === 'find' && (<>
              <div>
                <p className="text-gold-400/80 text-[11px] font-black uppercase tracking-widest mb-4">{t('os.budget')}</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="grid grid-cols-3 gap-2">
                    <div className="col-span-2"><Field label={t('f.budget')}><input aria-label="15000" type="number" value={form.budget} onChange={set('budget')} placeholder="15000" className={inputCls} /></Field></div>
                    <Field label={t('f.devise')}><select value={form.devise} onChange={set('devise')} className={inputCls}><option value="EUR">EUR</option><option value="DZD">DZD</option></select></Field>
                  </div>
                  {more && <>
                  <Field label={t('f.origine')} icon={Globe}><input aria-label={lang === 'ar' ? 'ألمانيا، فرنسا...' : lang === 'en' ? 'Germany, France...' : es(lang, 'Allemagne, France...')} value={form.origine} onChange={set('origine')} placeholder={lang === 'ar' ? 'ألمانيا، فرنسا...' : lang === 'en' ? 'Germany, France...' : es(lang, 'Allemagne, France...')} className={inputCls} /></Field>
                  <Field label={t('f.delai')}><input aria-label={lang === 'ar' ? '2-3 أشهر...' : lang === 'en' ? '2-3 months...' : es(lang, '2-3 mois...')} value={form.delai} onChange={set('delai')} placeholder={lang === 'ar' ? '2-3 أشهر...' : lang === 'en' ? '2-3 months...' : es(lang, '2-3 mois...')} className={inputCls} /></Field>
                  <Field label={t('f.liens')}><input aria-label="https://..." value={form.liens} onChange={set('liens')} type="url" inputMode="url" placeholder="https://..." className={inputCls} /></Field>
                  </>}
                </div>
              </div>
              </>)}

              <button type="button" aria-expanded={more} onClick={() => setMore((v) => !v)} className="text-gold-400 text-sm font-semibold underline underline-offset-4 py-3">
                {more ? M('Masquer les précisions', 'إخفاء التفاصيل', 'Hide the details', 'Ocultar los detalles') : M('Ajouter des précisions (facultatif)', 'إضافة تفاصيل (اختياري)', 'Add details (optional)', 'Añadir detalles (opcional)')}
              </button>

              {/* Message */}
              <Field label={t('f.message')}>
                <textarea aria-label="Message" value={form.message} onChange={set('message')} rows={3} className={`${inputCls} resize-none`} />
              </Field>

              {/* Code parrainage (optionnel) */}
              {more && (<>
              <Field label={lang === 'ar' ? 'رمز الإحالة (اختياري)' : lang === 'en' ? 'Referral code (optional)' : es(lang, 'Code parrainage (optionnel)')}>
                <input aria-label={lang === 'ar' ? 'إن كان لديك رمز' : lang === 'en' ? 'If you have a code' : es(lang, 'Si vous avez un code')} value={form.referral} onChange={set('referral')} placeholder={lang === 'ar' ? 'إن كان لديك رمز' : lang === 'en' ? 'If you have a code' : es(lang, 'Si vous avez un code')} className={inputCls} />
              </Field>
              </>)}

              {/* Case obligatoire */}
              <button type="button" onClick={() => setAccept(a => !a)}
                className={`w-full flex items-start gap-3 text-start px-4 py-4 rounded-xl border transition-all ${accept ? 'bg-gold-500/10 border-gold-500/30' : 'bg-white/[0.03] border-white/[0.08]'}`}>
                <div className={`mt-0.5 w-5 h-5 rounded-md border-2 flex items-center justify-center flex-shrink-0 transition-all ${accept ? 'bg-gold-500 border-gold-500' : 'border-white/25'}`}>
                  {accept && <CheckCircle2 size={14} className="text-noir-950" />}
                </div>
                <span className="text-white/55 text-xs leading-relaxed">
                  {t('f.checkbox')}
                </span>
              </button>

              {error && (
                <div className="flex items-center gap-2 bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-3 text-red-400 text-sm">
                  <AlertTriangle size={15} />{error}
                </div>
              )}

              {/* Submit */}
              <button onClick={handleSubmit} disabled={submitting} className="w-full bg-[#25D366] hover:bg-[#1ebe5a] text-[#062a14] font-bold py-4 rounded-xl transition-all shadow-[0_4px_20px_rgba(37,211,102,0.3)] flex items-center justify-center gap-2 px-3 text-sm sm:text-base whitespace-nowrap disabled:opacity-60">
                {submitting ? <Loader2 size={18} className="animate-spin" /> : <Send size={18} className="flex-shrink-0" />} <span>{t('order.send')}</span>
              </button>
              <p className="text-white/25 text-xs text-center">{t('os.submit_note')}</p>
            </div>
          </section>

          {/* Conditions importantes */}
          <section>
            <div className="bg-gradient-to-b from-[#161310] to-[#111] border border-amber-500/15 rounded-3xl p-6 sm:p-8">
              <div className="flex items-center gap-3 mb-6">
                <div className="w-10 h-10 bg-amber-500/10 border border-amber-500/20 rounded-xl flex items-center justify-center flex-shrink-0"><AlertTriangle size={18} className="text-amber-400" /></div>
                <div>
                  <h2 className="text-white font-bold text-lg">{t('order.conditions')}</h2>
                  <p className="text-white/35 text-xs">{t('os.cond_sub')}</p>
                </div>
              </div>
              <ul className="space-y-3">
                {COND_KEYS.map((k, i) => (
                  <li key={i} className="flex items-start gap-3">
                    <span className="mt-1.5 w-1.5 h-1.5 bg-amber-400/60 rounded-full flex-shrink-0" />
                    <span className="text-white/50 text-sm leading-relaxed">{t(k)}</span>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        </div>
        <Footer />
      </div>
    </>
  );
}

// 29/12 : page refaite toutes les 5 minutes (et tout de suite après un réglage changé) : elle gardait l'adresse, le numéro et les conditions du dernier envoi du site.
export async function getStaticProps() {
  return { props: { rules: await getRules() }, revalidate: 300 };
}
