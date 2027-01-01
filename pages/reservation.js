import AltPrice from '../components/AltPrice';
import { es } from '../lib/es';
import Head from 'next/head';
import Link from 'next/link';
import { useState, useEffect, useCallback, useMemo, useRef, Fragment } from 'react';
import { useRouter } from 'next/router';
import dynamic from 'next/dynamic';
import { Car, User, Check, MessageCircle, ChevronLeft, ChevronRight, AlertCircle, Phone, FileText, Loader2, Home, CalendarDays, Info, Search, RefreshCw, MapPin } from 'lucide-react';
import { BirthFields } from '../components/DateFields';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import { carsForAge, condFor, condIsOrigin, condLines, condOf, getRules, minAgeFor, passportFor, ruleText } from '../lib/rules';
import { hasGearbox, isCar, isWater } from '../lib/vehicleKinds';
import { agencyFor, citiesOf, daysTxt, cityIdOf, cityName, visibleCars } from '../lib/agencies';
import ShareSim from '../components/ShareSim';
import { readSim } from '../lib/shareSim';
import CityChips from '../components/CityChips';
import { supabase } from '../lib/db';
import { PUBLIC_CAR } from '../lib/publicCar';
import { localizeValue, useLang } from '../lib/i18n';
import { showAddress, useSettings, waNumber } from '../lib/settings';
import { trackEvent } from '../lib/tracker';
import { niceDate, rentalDays, toYMD } from '../lib/date';
import { spaceLink } from '../lib/clientSpace';
import { getExtras, extrasCost, extrasLines, CHILD_AGES, childAgeLabel, seatForAge, seatKind, seatsWanted, PLACES, placeLabel } from '../lib/extras';
import { format, isWithinInterval, parseISO, isAfter, isBefore, isSameDay } from 'date-fns';
import { fr, arDZ, enUS, es as esLoc } from 'date-fns/locale';
import { thumb } from '../lib/img';

const DatePicker = dynamic(() => import('react-datepicker'), { ssr: false });

const WHATSAPP_FALLBACK = '32466311469';

const L3 = (lang, frT, enT, arT, esT) => (esT && lang === 'es' ? esT : lang === 'ar' ? arT : lang === 'en' ? enT : es(lang, frT));
// 22/11 : âge prouvé → date de naissance (âge calculé) + photo de la pièce d'identité
const ageFrom = (birth) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(birth || '')) return '';
  const [y, m, d] = birth.split('-').map(Number), n = new Date();
  let a = n.getFullYear() - y; if (n.getMonth() + 1 < m || (n.getMonth() + 1 === m && n.getDate() < d)) a--;
  return a > 0 && a < 110 ? String(a) : '';
};
const birthFr = (birth) => birth ? `${birth.slice(8, 10)}/${birth.slice(5, 7)}/${birth.slice(0, 4)}` : '';
/** Photo → JPEG ≤ 1600 px (envoi rapide, < 1 Mo) */
const shrinkImage = (file) => new Promise((resolve, reject) => {
  const url = URL.createObjectURL(file); const img = new window.Image();
  img.onload = () => { const k = Math.min(1, 1600 / Math.max(img.width, img.height)); const c = document.createElement('canvas');
    c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    URL.revokeObjectURL(url); resolve(c.toDataURL('image/jpeg', 0.82)); };
  img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('image')); };
  img.src = url;
});

// Ligne d'option à cocher (défini hors de la page : sinon les champs enfants perdent le focus à chaque frappe)
function OptRow({ checked, onChange, icon, title, desc, price, children }) {
  return (
    <div className={`rounded-2xl border p-4 transition-colors ${checked ? 'border-gold-500/35 bg-gold-500/[0.05]' : 'border-white/[0.08] bg-white/[0.02]'}`}>
      <label className="flex items-center gap-3 cursor-pointer select-none">
        <input type="checkbox" checked={checked} onChange={e => onChange(e.target.checked)} className="w-5 h-5 accent-[#e2b614] flex-shrink-0" />
        <span className="text-2xl leading-none">{icon}</span>
        <span className="flex-1 min-w-0">
          <span className="block text-white/90 text-sm font-semibold">{title}</span>
          {desc && <span className="block text-white/40 text-xs mt-0.5">{desc}</span>}
          {price && <span className="sm:hidden block text-gold-400/90 text-xs font-semibold mt-1">{price}</span>}
        </span>
        {price && <span className="hidden sm:inline text-gold-400/90 text-xs font-semibold whitespace-nowrap">{price}</span>}
      </label>
      {checked && children}
    </div>
  );
}

const sym = (c) => (c === 'EUR' ? '€' : 'DA');
const fmt = (n) => Number(n).toLocaleString('fr-FR');

// Message que le client nous envoie : court, dans sa langue, dates lisibles
const WA_TXT = {
  fr: { hi: 'Bonjour, je viens de faire une demande de réservation sur votre site.', car: 'Véhicule', from: 'Départ', to: 'Retour', dur: 'Durée', day: (n) => `${n} jour${n > 1 ? 's' : ''}`, total: 'Total estimé', opt: ' (+ options sur demande)', name: 'Nom', phone: 'Téléphone', age: 'Âge', years: ' ans', mail: 'E-mail', id: "Pièce d'identité", note: 'Remarque', ref: 'Référence', link: 'Suivi' },
  en: { hi: 'Hello, I have just sent a booking request on your website.', car: 'Vehicle', from: 'Pick-up', to: 'Return', dur: 'Duration', day: (n) => `${n} day${n > 1 ? 's' : ''}`, total: 'Estimated total', opt: ' (+ options on request)', name: 'Name', phone: 'Phone', age: 'Age', years: '', mail: 'Email', id: 'ID document', note: 'Note', ref: 'Reference', link: 'Tracking' },
  es: { hi: 'Hola, acabo de enviar una solicitud de reserva en su sitio web.', car: 'Vehículo', from: 'Recogida', to: 'Devolución', dur: 'Duración', day: (n) => `${n} día${n > 1 ? 's' : ''}`, total: 'Total estimado', opt: ' (+ opciones a consultar)', name: 'Nombre', phone: 'Teléfono', age: 'Edad', years: ' años', mail: 'Correo', id: 'Documento de identidad', note: 'Nota', ref: 'Referencia', link: 'Seguimiento' },
  ar: { hi: 'السلام عليكم، أرسلت الآن طلب حجز عبر موقعكم.', car: 'السيارة', from: 'الانطلاق', to: 'العودة', dur: 'المدة', day: (n) => daysTxt(n, 'ar'), total: 'المجموع التقديري', opt: ' (+ خيارات حسب الطلب)', name: 'الاسم', phone: 'الهاتف', age: 'العمر', years: ' سنة', mail: 'البريد', id: 'وثيقة الهوية', note: 'ملاحظة', ref: 'المرجع', link: 'المتابعة' },
};
function buildWhatsAppUrl(form, car, days, total, bookingId, lang = 'fr', wa = WHATSAPP_FALLBACK, pending = false) {
  const x = WA_TXT[lang] || WA_TXT.fr, l = WA_TXT[lang] ? lang : 'fr', row = (k, v) => (v ? `*${k} :* ${v}` : null);
  const lines = [
    x.hi, '',
    row(x.car, car.name),
    row(x.from, niceDate(form.startDate, l)),
    row(x.to, niceDate(form.endDate, l)),
    row(x.dur, x.day(days)),
    row(x.total, `${fmt(total)} ${sym(car.currency)}${pending ? x.opt : ''}`), '',
    row(x.name, form.name),
    row(x.phone, form.phone),
    row(x.age, form.age && `${form.age}${x.years}`),
    row(x.mail, form.email),
    row(x.id, form.passport), '',
    ...extrasLines(form, l),
    row(x.note, form.notes),
    ...(bookingId ? ['', row(x.ref, bookingId.slice(0, 8).toUpperCase()), `${x.link} : ${spaceLink(bookingId, l)}`] : []),
  ];
  return `https://wa.me/${wa}?text=${encodeURIComponent(lines.filter(v => v !== null).join('\n').replace(/\n{3,}/g, '\n\n').trim())}`;
}

export default function ReservationPage({ cars: initialCars }) {
  const { lang, t, rules, agency, setAgency, setCar, P } = useLang();
  const settings = useSettings();
  const wa = waNumber(settings);
  const router = useRouter();
  const { car: preselectedId, ville } = router.query;

  const [rawCars, setCars]        = useState(initialCars || []);
  const cars = useMemo(() => visibleCars(rawCars, rules), [rawCars, rules]);
  const cities = citiesOf(rules), [cityPick, setCity] = useState('');
  const city = cities.find(c => c.id === (cityPick || ville))?.id || '';
  const gridCars = city ? cars.filter(c => cityIdOf(rules, c.id) === city) : cars;
  const [step, setStep]           = useState(1);
  const [done, setDone]           = useState(false);
  const [loading, setLoading]     = useState(false);
  const sending = useRef(false);
  const [bookedRanges, setBookedRanges] = useState([]);
  const [loadingCal, setLoadingCal]     = useState(false);

  const [dateRange, setDateRange] = useState([null, null]);
  const [picking, setPicking]     = useState(true);
  // Tablette/PC : 2 mois côte à côte
  const [wide, setWide]           = useState(false);
  useEffect(() => {
    const m = window.matchMedia('(min-width: 768px)');
    const f = () => setWide(m.matches); f();
    m.addEventListener('change', f); return () => m.removeEventListener('change', f);
  }, []);
  const [startDate, endDate]      = dateRange;

  const [form, setForm] = useState({
    carId: '', startDate: '', endDate: '',
    name: '', phone: '', age: '', birth: '', email: '', passport: '', notes: '', referral: '',
    babySeat: false, babyAges: [''],
    pickup: 'agence', dropoff: 'agence', flight: '', arrival: '',
    driver2: false, driver2Name: '', driver2Age: '', wifi: false, sim: false, simPlan: '', simBudget: '', fuel: false,
    shared: false,   // ouverte depuis le lien d'un proche (lib/shareSim.js)
  });
  const [openTo, setOpenTo] = useState(null);   // mois affiché à l'ouverture quand les dates viennent d'un lien
  const [lost, setLost] = useState('');         // lien reçu trop tard : 'car' (voiture retirée) ou 'dates' (dates passées)

  // Refresh cars
  useEffect(() => {
    if (!supabase) return;
    supabase.from('cars').select(PUBLIC_CAR).eq('available', true).order('resale_price')
      .then(({ data }) => { if (data?.length > 0) setCars(data); })
      .catch(() => {});
  }, []);

  // 26/12 : le client passe sur WhatsApp, le téléphone recharge la page → il retrouve sa demande au lieu de tout retaper.
  // Gardé dans CET onglet seulement (effacé à la fermeture) ; jamais le passeport, la date de naissance ni la photo.
  const kept = useRef(false);
  useEffect(() => {
    if (!router.isReady || kept.current) return;
    kept.current = true;
    try {
      const d = JSON.parse(sessionStorage.getItem('fik:resa') || 'null');
      if (!d || router.query.name || router.query.phone) return;
      const now = new Date(); now.setHours(0, 0, 0, 0);
      const s = d.startDate && new Date(`${d.startDate}T00:00:00`), e = d.endDate && new Date(`${d.endDate}T00:00:00`);
      const okDates = s && e && s >= now && e > s;
      setForm(f => ({ ...f, ...d, startDate: okDates ? d.startDate : '', endDate: okDates ? d.endDate : '', carId: preselectedId ? f.carId : d.carId || f.carId }));
      if (okDates) { setDateRange([s, e]); setOpenTo(s); }
      if (d.carId && !preselectedId) setPicking(false);
    } catch { /* navigation privée */ }
  }, [router.isReady]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!kept.current) return;
    try {
      if (done) { sessionStorage.removeItem('fik:resa'); return; }
      const { birth, age, passport, agency: _a, home: _h, airportFee: _f, ...safe } = form;
      if (safe.carId || safe.name || safe.phone) sessionStorage.setItem('fik:resa', JSON.stringify(safe));
    } catch { /* navigation privée */ }
  }, [form, done]);

  // Pre-select car from URL
  useEffect(() => {
    if (!preselectedId || !cars.length) return;
    const found = cars.find(c => String(c.id) === String(preselectedId));
    if (found) { setForm(f => ({ ...f, carId: found.id })); setPicking(false); }
  }, [preselectedId, cars]);

  // Pré-remplit les infos client depuis l'URL (re-réservation : pas besoin de tout retaper)
  useEffect(() => {
    if (!router.isReady) return;
    const { name, phone, email, age, passport, birth, from, to } = router.query;
    // 27/12 : dates choisies sur la fiche voiture (components/TripPrice.js)
    if ([from, to].every((x) => /^\d{4}-\d{2}-\d{2}$/.test(String(x || ''))) && from >= toYMD(new Date()) && to > from) {
      setForm(f => ({ ...f, startDate: from, endDate: to })); setDateRange([new Date(`${from}T00:00:00`), new Date(`${to}T00:00:00`)]); setOpenTo(new Date(`${from}T00:00:00`));
    }
    if (name || phone || email || age || passport || birth) {
      setForm(f => ({
        ...f,
        name: f.name || (name || ''), phone: f.phone || (phone || ''),
        email: f.email || (email || ''),
        ...(!f.birth && /^\d{4}-\d{2}-\d{2}$/.test(String(birth || '')) ? { birth: String(birth), age: ageFrom(String(birth)) } : {}),
        passport: f.passport || (passport || ''),
      }));
    }
  }, [router.isReady]);

  // 31/12 : simulation envoyée par un proche → voiture, dates et options reprises telles quelles, puis l'adresse redevient /reservation
  // (sinon un rechargement effacerait ce que la personne vient de changer)
  const simRead = useRef(false);
  useEffect(() => {
    if (!router.isReady || !router.query.partage || !cars.length || simRead.current) return;
    simRead.current = true;
    const sim = readSim(router.query), car = cars.find(c => c.id === sim.carId), late = !sim.startDate || sim.startDate < toYMD(new Date());
    const water = car && !isCar(car), s = late ? null : new Date(`${sim.startDate}T00:00:00`);
    setForm(f => ({ ...f, ...sim, carId: car ? car.id : '', shared: true, ...(late ? { startDate: '', endDate: '' } : {}), ...(water ? { pickup: 'agence', dropoff: 'agence', babySeat: false, babyAges: [''] } : {}) }));
    setDateRange(late ? [null, null] : [s, new Date(`${sim.endDate}T00:00:00`)]);
    setOpenTo(s); setPicking(!car); setLost(!car ? 'car' : late ? 'dates' : '');
    const { car: _c, from: _f, to: _t, partage: _p, prise: _a, retour: _r, bebe: _b, ...rest } = router.query;
    router.replace({ pathname: '/reservation', query: rest }, undefined, { shallow: true, scroll: false });
  }, [router.isReady, router.query, cars]); // eslint-disable-line react-hooks/exhaustive-deps

  // Fetch booked dates when car changes
  useEffect(() => {
    if (!form.carId) { setBookedRanges([]); return; }
    setLoadingCal(true);
    let on = true;
    fetch(`/api/busy?car=${encodeURIComponent(form.carId)}`).then(r => (r.ok ? r.json() : []))
      .then(d => { if (on) { setBookedRanges(Array.isArray(d) ? d : []); setLoadingCal(false); } }).catch(() => { if (on) setLoadingCal(false); });
    return () => { on = false; };
  }, [form.carId]);

  const set = field => e => setForm(f => ({ ...f, [field]: e.target.value }));
  const setBirth = birth => { setForm(f => ({ ...f, birth, age: ageFrom(birth) })); };
  const [idPhoto, setIdPhoto] = useState(null);   // dataURL JPEG de la pièce d'identité
  const [idBusy, setIdBusy] = useState(false);
  const pickId = async (e) => {
    const file = e.target.files && e.target.files[0]; e.target.value = '';
    if (!file) return;
    setIdBusy(true);
    try { setIdPhoto(await shrinkImage(file)); } catch { setIdPhoto(null); }
    setIdBusy(false);
  };

  const selectedCar = cars.find(c => c.id === form.carId) || null;
  // La page suit la ville de la voiture choisie : adresse, aéroport, WhatsApp, conditions
  const agencyId = selectedCar ? cityIdOf(rules, selectedCar.id) : city;
  useEffect(() => { setAgency(agencyId && agencyId !== 'oran' ? agencyId : null); return () => setAgency(null); }, [agencyId]);
  useEffect(() => { setCar(form.carId || null); return () => setCar(null); }, [form.carId]);   // 29/12 : ses propres conditions dans tous les textes
  form.home = rules?.home;   // adresse de l'agence changée → même nom partout (choix, e-mail, WhatsApp)
  form.agency = agency;   // lu par lib/extras (nom du lieu de remise)
  const days = (() => {
    if (!form.startDate || !form.endDate) return 0;
    // Blocs de 24 h : 3→7 nov = 4 jours (même règle que Dzaryx).
    return rentalDays(form.startDate, form.endDate);
  })();
  const carTotal = selectedCar && days > 0 ? selectedCar.resale_price * days : 0;
  // 22/11 Kouider : 1-3 jours = pas rentable → 4 jours minimum ; 19/12 : réglable (conditions générales, pays, ville)
  const cond = form.carId ? condFor(rules, form.carId) : condOf(rules, agency), MIN_DAYS = cond.min_days;
  const dTxt = (n, l) => daysTxt(n, l);
  form.airportFee = cond.airport_fee;   // lu par lib/extras
  const extras = getExtras(settings);
  const cost = extrasCost(form, extras, days, lang);
  const total = carTotal > 0 ? carTotal + cost.sum : 0;

  // Sièges bébé encore libres sur les dates choisies (null = illimité)
  const [seatLeft, setSeatLeft] = useState({});
  useEffect(() => {
    if (!form.babySeat || !form.startDate || !form.endDate) return;
    fetch(`/api/seat-stock?start=${form.startDate}&end=${form.endDate}`)
      .then(r => r.json()).then(d => setSeatLeft(d || {})).catch(() => {});
  }, [form.babySeat, form.startDate, form.endDate]);
  const wanted = seatsWanted(form);
  const seatShort = (kind) => seatLeft[kind] !== null && seatLeft[kind] !== undefined && wanted[kind] > seatLeft[kind];
  const today = new Date(); today.setHours(0, 0, 0, 0);

  // Check if a date is in a booked range
  const isDateBooked = useCallback((date) => {
    return bookedRanges.some(b => {
      try {
        const s = parseISO(b.start_date);
        const e = parseISO(b.end_date);
        return isWithinInterval(date, { start: s, end: e }) || isSameDay(date, s) || isSameDay(date, e);
      } catch { return false; }
    });
  }, [bookedRanges]);

  // Check if selected range overlaps booked dates
  const rangeHasConflict = useCallback(() => {
    if (!startDate || !endDate) return false;
    return bookedRanges.some(b => {
      try {
        const bs = parseISO(b.start_date);
        const be = parseISO(b.end_date);
        return !(isAfter(startDate, be) || isBefore(endDate, bs));
      } catch { return false; }
    });
  }, [startDate, endDate, bookedRanges]);

  // Day class for calendar
  const getDayClass = useCallback((date) => {
    if (isDateBooked(date)) return 'day-booked';
    return undefined;
  }, [isDateBooked]);

  // Filter: disable past + booked dates
  const filterDate = useCallback((date) => {
    return !isBefore(date, today) && !isDateBooked(date);
  }, [today, isDateBooked]);

  // Validation step 1
  const [err1, setErr1] = useState('');
  const ar = lang === 'ar';
  const validateStep1 = () => {
    const E = lang === 'en'
      ? { car: 'Please select a vehicle.', sd: 'Please choose a pickup date.', ed: 'Please choose a return date.', neg: 'Return date must be after pickup.', conf: 'This vehicle is not available on these dates. Please choose other dates.' }
      : es(lang, ar
      ? { car: 'يرجى اختيار سيارة.', sd: 'يرجى اختيار تاريخ الانطلاق.', ed: 'يرجى اختيار تاريخ العودة.', neg: 'تاريخ العودة يجب أن يكون بعد الانطلاق.', conf: 'السيارة غير متوفّرة في هذه التواريخ. اختر تواريخ أخرى.' }
      : { car: 'Veuillez sélectionner un véhicule.', sd: 'Veuillez choisir une date de départ.', ed: 'Veuillez choisir une date de retour.', neg: 'La date de retour doit être après le départ.', conf: 'Le véhicule n\'est pas disponible sur ces dates. Veuillez choisir d\'autres dates.' });
    if (!form.carId)    { setErr1(E.car); return false; }
    if (!form.startDate){ setErr1(E.sd); return false; }
    if (!form.endDate)  { setErr1(E.ed); return false; }
    if (days <= 0)      { setErr1(E.neg); return false; }
    if (days < MIN_DAYS) { setErr1(L3(lang, `Durée minimum de location : ${dTxt(MIN_DAYS, 'fr')}. Choisissez une date de retour plus tard.`, `Minimum rental: ${dTxt(MIN_DAYS, 'en')}. Please choose a later return date.`, `أقل مدة للكراء: ${dTxt(MIN_DAYS, 'ar')}. اختر تاريخ عودة لاحقاً.`, `Duración mínima del alquiler: ${dTxt(MIN_DAYS, 'es')}. Elija una fecha de devolución posterior.`)); return false; }
    if (rangeHasConflict()) { setErr1(E.conf); return false; }
    if (form.babySeat && form.babyAges.some(a => a === '')) {
      setErr1(L3(lang, 'Indiquez l\'âge de chaque enfant pour le siège bébé.', 'Select the age of each child for the baby seat.', 'حدّد عمر كل طفل لمقعد الطفل.'));
      return false;
    }
    setErr1(''); return true;
  };

  // Validation step 2
  const [err2, setErr2] = useState('');
  const [errAt, setErrAt] = useState('');   // champ à corriger : le message s'affiche juste dessous, et on y va
  useEffect(() => { if (errAt) { setErr2(''); setErrAt(''); } }, [form.name, form.phone, form.birth, form.flight, idPhoto]); // eslint-disable-line react-hooks/exhaustive-deps
  const errUnder = (f) => (err2 && errAt === f ? <p id="res-err" role="alert" className="flex items-start gap-1.5 text-red-400 text-sm mt-2"><AlertCircle size={14} className="flex-shrink-0 mt-0.5" />{err2}</p> : null);
  const ageNum = Number(form.age);
  const minAge = minAgeFor(rules, form.carId);
  const ageTooYoung = form.age && ageNum < minAge;
  // Trop jeune pour cette voiture mais pas pour d'autres → on les propose (sans promettre leurs dates)
  const otherCars = ageTooYoung ? carsForAge(rules, ageNum).filter(c => c.id !== form.carId && cars.some(x => x.id === c.id)) : [];

  const validateStep2 = () => {
    const E = lang === 'en'
      ? { name: 'Enter your full name.', phone: 'Enter your phone number.', age: 'Enter your date of birth.', ageInv: 'Invalid age.', ageMin: `Minimum age ${minAge} required for this car (insurance requirement).` }
      : es(lang, ar
      ? { name: 'أدخل اسمك الكامل.', phone: 'أدخل رقم هاتفك.', age: 'أدخل تاريخ ميلادك.', ageInv: 'عمر غير صحيح.', ageMin: `السن الأدنى المطلوب لهذه السيارة ${minAge} سنة (شرط التأمين).` }
      : { name: 'Entrez votre nom complet.', phone: 'Entrez votre numéro de téléphone.', age: 'Entrez votre date de naissance.', ageInv: 'Âge invalide.', ageMin: `Âge minimum ${minAge} ans requis pour cette voiture (exigence assurance).` });
    if (!form.name.trim()) { setErr2(E.name); setErrAt('name'); return false; }
    if (!form.phone.trim()){ setErr2(E.phone); setErrAt('phone'); return false; }
    if (!form.age)         { setErr2(E.age); setErrAt('birth'); return false; }
    if (isNaN(ageNum) || ageNum <= 0) { setErr2(E.ageInv); setErrAt('birth'); return false; }
    if (ageNum < minAge)   { setErr2(E.ageMin); setErrAt('birth'); return false; }
    if (!idPhoto) {
      setErrAt('id');
      setErr2(L3(lang, 'Ajoutez la photo de votre passeport ou carte d\'identité (la date de naissance doit être lisible).', 'Add a photo of your passport or ID card (the date of birth must be readable).', 'أضف صورة جواز السفر أو بطاقة التعريف (يجب أن يكون تاريخ الميلاد واضحاً).'));
      return false;
    }
    if (form.pickup === 'aeroport' && !form.flight.trim()) {
      setErrAt('flight');
      setErr2(L3(lang, 'Indiquez votre numéro de vol pour la prise à l\'aéroport.', 'Enter your flight number for the airport pick-up.', 'أدخل رقم رحلتك للاستلام من المطار.')); return false;
    }
    setErr2(''); setErrAt(''); return true;
  };

  // 21/11 panier abandonné : nom + téléphone remplis à l'étape 2 → demande gardée (Dzaryx propose une relance à Kouider)
  useEffect(() => {
    if (step !== 2 || done || form.name.trim().length < 2 || form.phone.replace(/\D/g, '').length < 8) return;
    if (form.age && Number(form.age) < minAge) return;
    const t = setTimeout(() => {
      fetch('/api/cart-draft', { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: form.name, phone: form.phone, age: form.age, car_id: form.carId, car: selectedCar?.name || '',
          start: form.startDate, end: form.endDate, lang }) }).catch(() => {});
    }, 2500);
    return () => clearTimeout(t);
  }, [step, done, form.name, form.phone, form.age, form.carId, form.startDate, form.endDate]); // eslint-disable-line react-hooks/exhaustive-deps

  const [bookingId, setBookingId] = useState(null);

  const handleSubmit = async () => {
    if (!validateStep2()) return;
    const extrasFr = extrasLines(form, 'fr');
    if (lang === 'es') extrasFr.unshift('🗣️ Langue du client : espagnol');
    // 26/11 : « Recommandé par » (nom ou code) → visible dans la notif Telegram + notes ; la personne devient client prioritaire
    if (form.referral && form.referral.trim()) extrasFr.push(`⭐ Recommandé par : ${form.referral.trim().slice(0, 60)}`);
    if (form.shared) extrasFr.push('🔗 Simulation préparée et envoyée par un proche');
    const costFr = extrasCost(form, extras, days, 'fr');
    if (costFr.items.some(i => i.amount)) extrasFr.push(`💶 Options : ${costFr.items.filter(i => i.amount !== 0).map(i => `${i.label} ${i.amount === null ? 'sur demande' : fmt(i.amount) + ' €'}`).join(' ; ')}`);
    const fullNotes = [...extrasFr, form.notes || null].filter(Boolean).join('\n') || null;
    // Re-vérifie juste avant l'envoi : quelqu'un a pu réserver ces dates entre-temps (anti double réservation)
    const taken = () => setErr2(L3(lang, 'Ce véhicule vient d\'être réservé sur ces dates. Revenez à l\'étape 1 et choisissez d\'autres dates.', 'This vehicle was just booked on these dates. Go back to step 1 and pick other dates.', 'تم حجز هذه السيارة للتو في هذه التواريخ. ارجع للخطوة 1 واختر تواريخ أخرى.'));
    setLoading(true);
    if (form.carId) {
      const ranges = await fetch(`/api/busy?car=${encodeURIComponent(form.carId)}`).then(r => (r.ok ? r.json() : [])).catch(() => []);
      if (Array.isArray(ranges) && ranges.some(r => r.start_date <= form.endDate && r.end_date >= form.startDate)) { setLoading(false); taken(); return; }
    }
    let idPath = null;
    try {
      const up = await fetch('/api/upload-id', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ image: idPhoto }) });
      const uj = await up.json().catch(() => ({}));
      if (!up.ok || !uj.path) throw new Error(uj.error || 'upload');
      idPath = uj.path;
    } catch {
      setLoading(false);
      setErr2(L3(lang, 'La photo de la pièce d\'identité n\'a pas pu être envoyée. Vérifiez votre connexion et réessayez.', 'The ID photo could not be sent. Check your connection and try again.', 'تعذّر إرسال صورة الوثيقة. تحقق من الاتصال وأعد المحاولة.'));
      return;
    }
    const proofLine = `🎂 Né(e) le ${birthFr(form.birth)} (${form.age} ans) · 🪪 pièce d'identité reçue (photo envoyée sur Telegram, réf. ${idPath})`;
    const notesWithProof = [proofLine, fullNotes].filter(Boolean).join('\n');
    let newBookingId = null;
    try {
      if (selectedCar) {
        const r = await fetch('/api/reserve', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({
          car_id: form.carId, client_name: form.name, client_phone: form.phone, client_age: ageNum, client_email: form.email || null, client_passport: form.passport || null,
          client_lang: lang === 'es' ? 'en' : lang || 'fr', start_date: form.startDate, end_date: form.endDate, final_price: total, notes: notesWithProof }) }).catch(() => null);
        const j = r ? await r.json().catch(() => ({})) : {};
        if (r?.status === 409) { setLoading(false); taken(); return; }
        // Conditions changées pendant que la page était ouverte : on l'explique au lieu d'envoyer une demande impossible
        if (r?.status === 400 && (j.error === 'duree' || j.error === 'age')) {
          setLoading(false);
          setErr2(j.error === 'duree'
            ? L3(lang, `Durée minimum de location : ${dTxt(j.min, 'fr')}. Choisissez une date de retour plus tard.`, `Minimum rental: ${dTxt(j.min, 'en')}. Please choose a later return date.`, `أقل مدة للكراء: ${dTxt(j.min, 'ar')}. اختر تاريخ عودة لاحقاً.`, `Duración mínima del alquiler: ${dTxt(j.min, 'es')}. Elija una fecha de devolución posterior.`)
            : L3(lang, `Âge minimum pour cette voiture : ${j.min} ans.`, `Minimum age for this car: ${j.min}.`, `الحد الأدنى للسن لهذه السيارة: ${j.min} سنة.`, `Edad mínima para este coche: ${j.min} años.`));
          return;
        }
        // Autre souci : la demande part quand même par email + Telegram juste en dessous, rien n'est perdu
        newBookingId = j.id || null;
        setBookingId(newBookingId);
      }
      // Email "demande reçue" (si email) + notif Telegram à Kouider (toujours)
      const received = fetch('/api/booking-received', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, keepalive: true,
        body: JSON.stringify({
          client_email: form.email, client_name: form.name, client_phone: form.phone, car_name: selectedCar?.name,
          start_date: form.startDate, end_date: form.endDate, total,
          currency: selectedCar?.currency, booking_id: newBookingId, lang, extras: [proofLine, ...extrasFr],
          id_path: idPath, birth: birthFr(form.birth),
        }),
      }).then(r => (r.ok ? r.json() : null)).catch(() => null);
      // 20/12 : réservation pas enregistrée ET personne prévenu → le client voyait quand même « Demande envoyée »
      if (!newBookingId && !(await received)?.notified) {
        setLoading(false);
        setErr2(L3(lang, 'Votre demande n\'a pas pu être envoyée. Vérifiez votre connexion et réessayez, ou écrivez-nous sur WhatsApp.', 'Your request could not be sent. Check your connection and try again, or message us on WhatsApp.', 'تعذّر إرسال طلبك. تحقق من الاتصال وأعد المحاولة، أو راسلنا عبر واتساب.', 'No se pudo enviar su solicitud. Compruebe su conexión e inténtelo de nuevo, o escríbanos por WhatsApp.'));
        return;
      }
      // Conversion tracking (GA4 + Meta Pixel) — non-bloquant
      trackEvent('reservation_complete', {
        value: total, currency: selectedCar?.currency || 'DZD', car: selectedCar?.name || null,
      });
      // Code parrainage (si saisi) → incrémente le compteur — non bloquant
      if (form.referral && form.referral.trim()) {
        fetch('/api/referral-use', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ code: form.referral.trim(), booking_id: newBookingId, phone: form.phone, name: form.name }),
        }).catch(() => {});
      }
      fetch('/api/cart-draft', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ phone: form.phone, done: true }) }).catch(() => {});
      // Notify Dzaryx
      fetch('/api/notify-dzaryx', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'new_booking',
          data: {
            car_name: selectedCar?.name, client_name: form.name,
            client_phone: form.phone, client_age: form.age, client_birth: birthFr(form.birth),
            start_date: form.startDate, end_date: form.endDate,
            total, notes: fullNotes, booking_id: newBookingId,
          },
        }),
      }).catch(() => {});
    } catch { /* non-blocking */ }
    setLoading(false);
    setDone(true);
    const url = buildWhatsAppUrl(form, selectedCar, days, total, newBookingId, lang, wa, cost.pending);
    if (typeof window !== 'undefined') setTimeout(() => window.open(url, '_blank'), 300);
  };

  const whatsappUrl = selectedCar ? buildWhatsAppUrl(form, selectedCar, days, total, null, lang, wa, cost.pending) : '#';

  // ── DONE screen
  if (done && selectedCar) {
    return (
      <>
        <Head>
          <title>{L3(lang, 'Demande envoyée — Fik Conciergerie', 'Request sent — Fik Conciergerie', 'تم إرسال الطلب — Fik Conciergerie', 'Solicitud enviada — Fik Conciergerie')}</title>
          <meta name="robots" content="noindex" />
          <style>{'.fab-wa{display:none}'}</style>
        </Head>
        <div className="grain min-h-screen bg-[#0e0e0e]">
          <Navbar />
          <div className="flex flex-col items-center justify-center min-h-screen px-5 pt-28 pb-16 text-center">
            <div className="relative mb-8">
              <div className="absolute inset-0 bg-gold-500/20 rounded-full blur-2xl" />
              <div className="relative w-24 h-24 bg-gradient-to-br from-gold-400/20 to-gold-600/10 border border-gold-500/30 rounded-full flex items-center justify-center">
                <Check size={40} className="text-gold-400" />
              </div>
            </div>
            <h1 className="font-display text-3xl font-bold text-white mb-3">{t('res.sent')}</h1>
            <p className="text-white/70 mb-1 max-w-sm">{t('res.wa_open')}</p>
            <p className="text-white/55 text-sm mb-8 max-w-sm">{t('res.wa_not')}</p>
            <div className="bg-[#141414] border border-white/[0.06] rounded-2xl p-5 max-w-sm w-full mb-8 text-start space-y-2">
              <p className="text-white/55 text-xs uppercase tracking-widest font-medium mb-3">{t('res.summary')}</p>
              {[
                [t('res.vehicle').replace(' *',''), selectedCar.name],
                bookingId && [L3(lang, 'Référence', 'Reference', 'المرجع', 'Referencia'), bookingId.slice(0, 8).toUpperCase()],
                [t('res.depart').replace(' *',''),   niceDate(form.startDate, lang, 'short')],
                [t('res.retour').replace(' *',''),   niceDate(form.endDate, lang, 'short')],
                [t('res.duree'),    daysTxt(days, lang)],
                [t('res.total'),    `${fmt(total)} ${sym(selectedCar?.currency)}`],
                [t('res.client'),   form.name],
                [t('res.tel'),      <bdi key="tel" dir="ltr">{form.phone}</bdi>],
              ].filter(Boolean).map(([label, value]) => (
                <div key={label} className="flex justify-between gap-4 text-sm">
                  <span className="text-white/55 flex-shrink-0">{label}</span>
                  <span className="text-white/90 font-medium text-end">{value}</span>
                </div>
              ))}
            </div>
            <div className="flex flex-col gap-3 w-full max-w-sm">
              {/* Suivi de la demande — bouton principal */}
              {bookingId && <Link href={`/suivi/${bookingId}`}
                className="flex items-center justify-center gap-2 bg-gold-500 hover:bg-gold-400 text-noir-950 font-bold py-3.5 rounded-xl transition-colors shadow-[0_4px_16px_rgba(226,182,20,0.3)]">
                <Search size={17} />{lang === 'ar' ? 'تتبّع طلبي' : lang === 'en' ? 'Track my request' : es(lang, 'Suivre ma demande')}
              </Link>}
              <a href={whatsappUrl} target="_blank" rel="noopener noreferrer"
                className="flex items-center justify-center gap-2 bg-[#25D366] hover:bg-[#1ebe5a] text-[#062a14] font-semibold py-3.5 rounded-xl transition-colors shadow-[0_4px_16px_rgba(37,211,102,0.3)]">
                <MessageCircle size={17} />{t('res.open_wa')}
              </a>
              <div className="flex gap-3">
                <Link href="/" className="flex-1 flex items-center justify-center gap-2 btn-outline py-3">
                  <Home size={15} />{t('res.home')}
                </Link>
              </div>
            </div>
            <ol className="mt-8 w-full max-w-sm space-y-4 text-start">
              {[
                L3(lang, 'Nous vérifions la voiture et vos dates.', 'We check the car and your dates.', 'نتحقق من السيارة ومن التواريخ.', 'Comprobamos el coche y sus fechas.'),
                t('res.team'),
                bookingId && L3(lang, 'Une fois la réservation confirmée, votre page de suivi vous donne votre bon, l\'agenda et l\'itinéraire.', 'Once confirmed, your tracking page gives you your voucher, calendar and directions.', 'بعد التأكيد، تجد في صفحة المتابعة وصل الحجز والتقويم والطريق.', 'Una vez confirmada, su página de seguimiento le ofrece el bono, el calendario y la ruta.'),
              ].filter(Boolean).map((x, i) => (
                <li key={x} className="flex gap-3 text-sm text-white/70 leading-relaxed">
                  <span className="flex-shrink-0 w-6 h-6 rounded-full border border-gold-500/40 text-gold-400 text-xs font-bold flex items-center justify-center">{i + 1}</span><span>{x}</span>
                </li>
              ))}
            </ol>
          </div>
          <Footer />
        </div>
      </>
    );
  }

  const L = (frT, enT, arT) => P(lang === 'ar' ? arT : lang === 'en' ? enT : es(lang, frT));
  const priceTag = (v, unit) => {
    if (v === '' || v === null || v === undefined || isNaN(Number(v))) return L('Sur demande', 'On request', 'حسب الطلب');
    return Number(v) === 0 ? L('Offert', 'Free', 'مجاني') : `+${fmt(v)} €${unit}`;
  };
  const dloc = lang === 'ar' ? arDZ : lang === 'en' ? enUS : lang === 'es' ? esLoc : fr;
  const nice = (d) => { try { const x = format(parseISO(d), 'EEE d MMM', { locale: dloc }); return x.charAt(0).toUpperCase() + x.slice(1); } catch { return d; } };
  const scrollErr = () => setTimeout(() => document.getElementById('res-err')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 60);
  const goStep2 = () => {
    if (validateStep1()) { setStep(2); window.scrollTo({ top: 0, behavior: 'smooth' }); }
    else scrollErr();
  };
  const submit = async () => {
    if (sending.current) return;   // deux appuis rapides créaient deux réservations
    sending.current = true;
    try { await handleSubmit(); } finally { sending.current = false; }
    scrollErr();
  };
  const selectCar = (id) => {
    setErr1(''); setLost(l => (l === 'car' ? '' : l));
    // Simulation reçue d'un proche : changer de voiture garde ses dates (le calendrier dit si elles sont prises)
    if (form.shared && form.startDate && form.endDate) { setOpenTo(new Date(`${form.startDate}T00:00:00`)); setForm(f => ({ ...f, carId: id })); }
    else { setDateRange([null, null]); setForm(f => ({ ...f, carId: id, startDate: '', endDate: '' })); }
    setPicking(false);
    setTimeout(() => document.getElementById('res-dates')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80);
  };
  const showGrid = picking || !selectedCar;
  const SecTitle = ({ n, children, right }) => (
    <div className="flex items-center justify-between gap-3 mb-4">
      <h2 className="flex items-center gap-3 text-white font-semibold text-lg">
        <span className="font-display text-2xl text-gold-gradient leading-none">{n}</span>{children}
      </h2>
      {right}
    </div>
  );

  return (
    <>
      <Head>
        <title>{lang === 'ar' ? 'حجز سيارة في وهران — فيك كونسيرجري' : lang === 'en' ? 'Book a Car in Oran — Fik Conciergerie' : es(lang, 'Réserver une voiture à Oran — Fik Conciergerie')}</title>
        <meta name="description" content={ruleText(lang === 'ar'
          ? 'احجز سيارتك في وهران بدون كفالة. اختر السيارة والتواريخ، التسليم والإرجاع في مطار وهران أو الوكالة. 7/7.'
          : lang === 'en'
          ? 'Book your car in Oran without a deposit. Pick your vehicle and dates — handover and return at Oran airport or our agency. 7/7, fast WhatsApp reply.'
          : es(lang, 'Réservez votre voiture à Oran sans caution. Choisissez le véhicule et les dates, remise et retour à l\'aéroport d\'Oran ou à l\'agence. Réponse 7j/7.'), rules, null, agency)} />
        <link rel="canonical" href="https://fikconciergerie.com/reservation" />
        <meta property="og:title" key="og-title" content="Réserver une voiture à Oran — Fik Conciergerie" />
        <meta property="og:description" key="og-desc" content={ruleText("Réservation simple, sans caution. Véhicule + dates, on s'occupe du reste.", rules, null, agency)} />
        <meta property="og:url" key="og-url" content="https://fikconciergerie.com/reservation" />
      </Head>

      <div className="grain min-h-screen bg-[#0e0e0e] relative overflow-hidden">
        <div className="pointer-events-none absolute -top-40 left-1/2 -translate-x-1/2 w-[900px] h-[600px] rounded-full bg-gold-500/[0.07] blur-[120px]" />
        <Navbar />
        <div className="relative pt-24 md:pt-28 pb-32 lg:pb-24 px-5">
          <div className="max-w-6xl mx-auto">

            {/* En-tête */}
            <div className="text-center mb-7 md:mb-9">
              <span className="section-badge mb-4 inline-block">{t('res.badge')}</span>
              <h1 className="font-display text-4xl md:text-6xl font-bold text-white mb-3 tracking-tight">{t('res.title')}</h1>
              <p className="text-white/45 text-sm md:text-base">{step === 2 ? L3(lang, 'Dernière étape : vos informations', 'Last step: your details', 'الخطوة الأخيرة: معلوماتك', 'Último paso: sus datos') : t('res.subtitle')}</p>
              <div className={`${step === 2 ? 'hidden md:flex' : 'flex'} flex-wrap items-center justify-center gap-2 mt-5`}>
                {[
                  L('Sans caution', 'No deposit', 'بدون كفالة'),
                  L('7j/7', '7/7', '7/7'),
                  L('Aéroport d\'Oran ou agence', 'Oran airport or agency', 'مطار وهران أو الوكالة'),
                  L('Réponse rapide WhatsApp', 'Fast WhatsApp reply', 'ردّ سريع واتساب'),
                ].map((txt) => (
                  <span key={txt} className="inline-flex items-center gap-1.5 text-white/60 text-xs px-3 py-1.5 rounded-full border border-gold-500/15 bg-gold-500/[0.04]">
                    <Check size={12} className="text-gold-400" />{txt}
                  </span>
                ))}
              </div>
            </div>

            {/* Étapes */}
            <div className="flex items-center justify-center gap-3 mb-8 md:mb-12">
              {[{ n: 1, l: t('res.step1') }, { n: 2, l: t('res.step2') }].map((s, i) => (
                <Fragment key={s.n}>
                  <div className="flex items-center gap-2.5">
                    <span className={`w-9 h-9 rounded-full grid place-items-center text-sm font-bold transition-all duration-500 ${
                      step >= s.n ? 'bg-gradient-to-br from-gold-300 to-gold-600 text-noir-950 shadow-[0_0_24px_rgba(226,182,20,0.35)]' : 'border border-white/15 text-white/35'}`}>
                      {step > s.n ? <Check size={15} /> : s.n}
                    </span>
                    <span className={`text-sm font-medium ${step >= s.n ? 'text-white' : 'text-white/35'}`}>{s.l}</span>
                  </div>
                  {i === 0 && (
                    <div className="w-10 sm:w-24 h-px bg-white/10 relative overflow-hidden">
                      <div className={`absolute inset-y-0 start-0 bg-gold-500 transition-all duration-700 ${step > 1 ? 'w-full' : 'w-0'}`} />
                    </div>
                  )}
                </Fragment>
              ))}
            </div>

            <div className="grid lg:grid-cols-[minmax(0,1fr)_380px] gap-8 items-start">

              {/* ── Colonne principale ── */}
              <div className="min-w-0">

                {/* ══ ÉTAPE 1 ══ */}
                {step === 1 && (
                  <div className="space-y-10">
                    {form.shared && (
                      <div className="rounded-2xl border border-gold-500/25 bg-gold-500/[0.05] p-4" role="status">
                        <p className="text-white font-semibold text-sm">{L3(lang, 'Un proche vous a préparé cette réservation', 'Someone prepared this booking for you', 'حضّر لك أحد الأقارب هذا الحجز', 'Alguien le ha preparado esta reserva')}</p>
                        <p className="text-white/60 text-sm leading-relaxed mt-1">{L3(lang, 'Changez la voiture ou les dates, ajoutez vos options, puis appuyez sur Continuer pour envoyer votre demande.', 'Change the car or the dates, add your options, then press Continue to send your request.', 'غيّر السيارة أو التواريخ، أضف خياراتك، ثم اضغط على متابعة لإرسال طلبك.', 'Cambie el coche o las fechas, añada sus opciones y pulse Continuar para enviar su solicitud.')}</p>
                        {(lost === 'car' || (lost === 'dates' && !form.startDate) || (selectedCar && !loadingCal && rangeHasConflict())) && (
                          <p className="text-amber-300/90 text-sm leading-relaxed mt-2">{lost === 'car'
                            ? L3(lang, 'La voiture choisie n\'est plus proposée : choisissez-en une autre.', 'The chosen car is no longer offered: please pick another one.', 'السيارة المختارة لم تعد معروضة: اختر سيارة أخرى.', 'El coche elegido ya no se ofrece: elija otro.')
                            : !form.startDate ? L3(lang, 'Les dates du lien sont passées : choisissez de nouvelles dates.', 'The dates in the link have passed: please pick new ones.', 'تواريخ الرابط انقضت: اختر تواريخ جديدة.', 'Las fechas del enlace ya han pasado: elija otras.')
                            : L3(lang, 'Cette voiture est déjà prise à ces dates : changez les dates ou la voiture.', 'This car is already booked on these dates: change the dates or the car.', 'هذه السيارة محجوزة في هذه التواريخ: غيّر التواريخ أو السيارة.', 'Este coche ya está reservado en esas fechas: cambie las fechas o el coche.')}</p>
                        )}
                      </div>
                    )}
                    <section>
                      <SecTitle n="01" right={!showGrid && (
                        <button onClick={() => setPicking(true)} className="text-gold-400 text-sm font-medium hover:text-gold-300 inline-flex items-center gap-1">
                          <RefreshCw size={13} />{L('Changer', 'Change', 'تغيير')}
                        </button>
                      )}>{L('Votre véhicule', 'Your vehicle', 'سيارتك')}</SecTitle>

                      {showGrid ? (
                        <>
                          <CityChips cities={cities} value={city} onChange={id => { setCity(id); setForm(f => (f.carId && id && cityIdOf(rules, f.carId) !== id ? { ...f, carId: '', startDate: '', endDate: '' } : f)); }} lang={lang} count={id => cars.filter(c => cityIdOf(rules, c.id) === id).length} className="mb-4 pb-1" />
                          <div className="snap-row md:grid md:grid-cols-3 md:gap-4 md:overflow-visible md:mx-0 md:px-0 md:pb-0">
                            {gridCars.map((car, i) => {
                              const on = car.id === form.carId;
                              return (
                                <button key={car.id} type="button" onClick={() => selectCar(car.id)}
                                  className={`group relative text-start rounded-2xl overflow-hidden border bg-[#111] transition-all duration-300 w-[74%] sm:w-[45%] md:w-auto ${
                                    on ? 'border-gold-500/70 shadow-[0_0_0_1px_rgba(226,182,20,0.45),0_24px_48px_-24px_rgba(226,182,20,0.45)]' : 'border-white/[0.07] hover:border-gold-500/40 hover:-translate-y-1'}`}>
                                  <div className="relative aspect-[16/10] bg-[#1a1a1a] overflow-hidden">
                                    {car.image_url
                                      ? <img src={thumb(car.image_url, 500)} alt={car.name} loading={i < 2 ? 'eager' : 'lazy'} fetchpriority={i === 0 ? 'high' : undefined} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" />
                                      : <div className="w-full h-full grid place-items-center"><Car size={28} className="text-gold-500/30" /></div>}
                                    <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/10 to-transparent" />
                                    {car.category && <span className="absolute bottom-2.5 start-3 text-[11px] uppercase tracking-[0.2em] text-gold-300/90">{localizeValue(car.category, lang)}</span>}
                                    {on && <span className="absolute top-2.5 end-2.5 w-7 h-7 rounded-full bg-gold-500 text-noir-950 grid place-items-center"><Check size={15} /></span>}
                                  </div>
                                  <div className="p-3.5">
                                    <p className="text-white font-semibold text-sm truncate">{car.name}</p>
                                    <div className="flex items-baseline justify-between gap-2 mt-1">
                                      <span className="text-white/35 text-xs truncate">{car.seats ? `${car.seats} ${L('places', 'seats', 'مقاعد')}` : ''}{car.fuel ? ` · ${localizeValue(car.fuel, lang)}` : ''}</span>
                                      <span className="text-gold-400 font-bold text-sm whitespace-nowrap">{fmt(car.resale_price)} {sym(car.currency)}<span className="text-white/30 font-normal text-[11px]">{t('res.perday')}</span></span>
                                    </div>
                                    <AltPrice id={car.id} amount={car.resale_price} currency={car.currency} className="block text-end text-white/60 text-xs" />
                                  </div>
                                </button>
                              );
                            })}
                          </div>
                          {!cars.length && (
                            <div className="flex items-center gap-3 glass rounded-2xl p-4">
                              <Info size={16} className="text-white/30 flex-shrink-0" />
                              <p className="text-white/40 text-sm">{t('res.select_see')}</p>
                            </div>
                          )}
                        </>
                      ) : (
                        <div className="gold-frame rounded-3xl overflow-hidden flex flex-col sm:flex-row">
                          <div className="relative sm:w-64 md:w-72 aspect-[16/9] sm:aspect-auto sm:min-h-[150px] bg-[#1a1a1a] flex-shrink-0">
                            {selectedCar.image_url
                              ? <img src={thumb(selectedCar.image_url, 700)} alt={selectedCar.name} className="absolute inset-0 w-full h-full object-cover" />
                              : <div className="absolute inset-0 grid place-items-center"><Car size={32} className="text-gold-500/30" /></div>}
                            <div className="absolute inset-0 bg-gradient-to-t sm:bg-gradient-to-r from-transparent via-transparent to-black/40" />
                          </div>
                          <div className="flex-1 p-5 md:p-6 flex flex-col justify-center">
                            <p className="text-gold-400/80 text-[11px] uppercase tracking-[0.25em] mb-1">{localizeValue(selectedCar.category, lang)}</p>
                            <p className="font-display text-2xl md:text-3xl text-white font-bold leading-tight">{selectedCar.name}</p>
                            <div className="flex flex-wrap gap-1.5 mt-3">
                              {[selectedCar.seats && `${selectedCar.seats} ${L('places', 'seats', 'مقاعد')}`, localizeValue(selectedCar.fuel, lang), hasGearbox(selectedCar) && localizeValue(selectedCar.transmission, lang), L('Sans caution', 'No deposit', 'بدون كفالة')].filter(Boolean).map(x => (
                                <span key={x} className="text-[11px] text-white/60 px-2.5 py-1 rounded-full bg-white/[0.05] border border-white/[0.07]">{x}</span>
                              ))}
                            </div>
                            <p className="mt-3 text-gold-400 font-bold text-xl">{fmt(selectedCar.resale_price)} {sym(selectedCar.currency)}<span className="text-white/35 text-sm font-normal">{t('res.perday')}</span></p>
                            <AltPrice id={selectedCar.id} amount={selectedCar.resale_price} currency={selectedCar.currency} className="block text-white/65 text-sm" />
                            {minAge > 0 && <p className="mt-3 flex items-start gap-2 text-white/65 text-sm"><Info size={15} className="text-gold-400 flex-shrink-0 mt-0.5" />{L3(lang, `Conducteur : ${minAge} ans minimum pour cette voiture`, `Driver: minimum age ${minAge} for this car`, `السائق: ${minAge} سنة على الأقل لهذه السيارة`, `Conductor: ${minAge} años como mínimo para este coche`)}</p>}
                          </div>
                        </div>
                      )}
                    </section>

                    {/* Dates */}
                    {selectedCar && !picking && (
                      <section id="res-dates" className="scroll-mt-28">
                        <SecTitle n="02" right={loadingCal && <span className="text-white/30 text-xs animate-pulse">{t('res.loading')}</span>}>
                          {L('Vos dates', 'Your dates', 'تواريخك')}
                        </SecTitle>
                        <div className="flex items-center gap-4 mb-3">
                          {[['bg-gold-500', t('res.selected')], ['bg-red-500/30 border border-red-500/20', t('res.indispo')], ['bg-white/10', t('res.dispo')]].map(([c, l]) => (
                            <span key={l} className="flex items-center gap-1.5 text-white/40 text-xs"><span className={`w-3 h-3 rounded-sm ${c}`} />{l}</span>
                          ))}
                        </div>
                        <div className={`w-full overflow-hidden rounded-2xl ${wide ? 'dp-two' : ''}`}>
                          <DatePicker
                            selectsRange
                            startDate={startDate}
                            endDate={endDate}
                            onChange={(update) => {
                              setDateRange(update);
                              const [s, e] = update;
                              setForm(f => ({
                                ...f,
                                startDate: s ? format(s, 'yyyy-MM-dd') : '',
                                endDate:   e ? format(e, 'yyyy-MM-dd') : '',
                              }));
                            }}
                            filterDate={filterDate}
                            dayClassName={getDayClass}
                            minDate={today}
                            locale={dloc}
                            previousMonthButtonLabel={L('Mois précédent', 'Previous month', 'الشهر السابق')}
                            nextMonthButtonLabel={L('Mois suivant', 'Next month', 'الشهر التالي')}
                            previousMonthAriaLabel={L('Mois précédent', 'Previous month', 'الشهر السابق')}
                            nextMonthAriaLabel={L('Mois suivant', 'Next month', 'الشهر التالي')}
                            inline
                            openToDate={openTo || undefined}
                            monthsShown={wide ? 2 : 1}
                            calendarStartDay={1}
                          />
                        </div>

                        {form.startDate && (
                          <div className="mt-4 grid grid-cols-3 gap-2">
                            {[[t('res.depart'), nice(form.startDate)], [t('res.retour'), form.endDate ? nice(form.endDate) : '—'], [t('res.duree'), days > 0 ? daysTxt(days, lang) : '—']].map(([l, v]) => (
                              <div key={l} className="glass rounded-xl px-3 py-2.5 text-center">
                                <p className="text-white/35 text-[11px] mb-0.5">{l}</p>
                                <p className="text-white font-semibold text-sm">{v}</p>
                              </div>
                            ))}
                          </div>
                        )}

                        {form.startDate && form.endDate && days > 0 && days < MIN_DAYS && (
                          <div className="mt-3 flex items-start gap-2 bg-amber-500/[0.07] border border-amber-500/25 rounded-xl p-3">
                            <AlertCircle size={14} className="text-amber-400 flex-shrink-0 mt-0.5" />
                            <p className="text-amber-300/90 text-sm">{L3(lang, `Location de ${dTxt(MIN_DAYS, 'fr')} minimum : choisissez une date de retour plus tard.`, `${MIN_DAYS}-day minimum rental: please choose a later return date.`, `الكراء ${dTxt(MIN_DAYS, 'ar')} على الأقل: اختر تاريخ عودة لاحقاً.`, `Alquiler de ${dTxt(MIN_DAYS, 'es')} mínimo: elija una fecha de devolución posterior.`)}</p>
                          </div>
                        )}
                        {!form.startDate && <p className="mt-3 text-white/35 text-xs">{L3(lang, `Location à partir de ${dTxt(MIN_DAYS, 'fr')}.`, `Rentals from ${dTxt(MIN_DAYS, 'en')}.`, `الكراء ابتداءً من ${dTxt(MIN_DAYS, 'ar')}.`, `Alquiler a partir de ${dTxt(MIN_DAYS, 'es')}.`)}</p>}

                        {rangeHasConflict() && (
                          <div className="mt-3 flex items-start gap-2 bg-red-500/[0.07] border border-red-500/20 rounded-xl p-3">
                            <AlertCircle size={14} className="text-red-400 flex-shrink-0 mt-0.5" />
                            <p className="text-red-400/80 text-sm">{t('res.conflict')}</p>
                          </div>
                        )}
                      </section>
                    )}

                    {/* Options : dans la simulation depuis le 31/12, pour un total complet avant de continuer ou de partager */}
                    {selectedCar && !picking && days > 0 && (
                      <section id="res-options" className="scroll-mt-28 space-y-4">
                        <SecTitle n="03">{L3(lang, 'Vos options', 'Your options', 'خياراتك', 'Sus opciones')}</SecTitle>
                    {/* ── Prise & retour du véhicule */}
                    <div className="rounded-2xl border border-white/[0.08] bg-white/[0.02] p-4 space-y-4">
                      <p className="text-white/90 text-sm font-semibold">📍 {L('Prise & retour du véhicule', 'Vehicle pick-up & return', 'استلام وإرجاع السيارة')}</p>
                      <div className="grid sm:grid-cols-2 gap-4">
                        {[['pickup', L('Prise du véhicule', 'Pick-up', 'الاستلام')], ['dropoff', L('Retour du véhicule', 'Return', 'الإرجاع')]].map(([k, lbl]) => (
                          <div key={k}>
                            <label className="label-dark">{lbl}</label>
                            <select aria-label={lbl} value={form[k]} onChange={set(k)} className="input-dark">
                              {PLACES.filter(p => p !== 'aeroport' || !selectedCar || isCar(selectedCar)).map(p => <option key={p} value={p}>{placeLabel(p, lang, agency, rules?.home)}</option>)}
                            </select>
                            {form[k] === 'agence' && settings.address && (
                              <a href={settings.maps_url || `https://maps.google.com/maps?q=${encodeURIComponent(settings.address)}`} target="_blank" rel="noopener noreferrer"
                                className="mt-1.5 inline-flex items-start gap-1 text-white/55 hover:text-gold-400 text-[11px] leading-snug underline-offset-2 hover:underline">
                                <MapPin size={12} className="mt-px flex-shrink-0 text-gold-400/80" /><span dir="auto">{showAddress(settings.address, lang)}</span>
                              </a>
                            )}
                            {form[k] === 'aeroport' && <p className="text-gold-400/70 text-[11px] mt-1.5">{priceTag(cond.airport_fee > 0 ? cond.airport_fee : extras.delivery_airport, L(' / trajet', ' / trip', ' / رحلة'))}</p>}
                          </div>
                        ))}
                      </div>
                      {selectedCar && !isCar(selectedCar) && <p className="text-white/60 text-xs">{L('Le lieu de départ exact vous est confirmé sur WhatsApp.', 'The exact departure point is confirmed on WhatsApp.', 'يُؤكَّد لك مكان الانطلاق بالضبط عبر واتساب.')}</p>}
                    </div>

                    {/* ── Options : 2e conducteur, Wi-Fi, carte SIM et plein au retour retirés le 13/11 (Kouider) — reste le siège bébé */}
                    {(!selectedCar || isCar(selectedCar)) && <OptRow checked={form.babySeat} onChange={v => setForm(f => ({ ...f, babySeat: v }))} icon="👶"
                      title={L('Siège bébé / enfant', 'Baby / child seat', 'مقعد رضيع / طفل')}
                      desc={L('Indiquez l\'âge de l\'enfant, nous vous apportons le siège adapté avec le véhicule.', 'Tell us the child\'s age and we bring the right seat with the car.', 'حدّد عمر الطفل وسنحضر لك المقعد المناسب مع السيارة.')}
                      price={L('Offert', 'Free', 'مجاني')}>
                        <div className="mt-4 space-y-3">
                          {form.babyAges.map((a, i) => (
                            <div key={i} className="grid grid-cols-[1fr_auto] sm:grid-cols-[200px_1fr_auto] gap-x-3 gap-y-1.5 items-center">
                              <select value={a} className="input-dark"
                                aria-label={L(`Âge de l'enfant ${i + 1}`, `Child ${i + 1} age`, `عمر الطفل ${i + 1}`)}
                                onChange={e => setForm(f => ({ ...f, babyAges: f.babyAges.map((x, j) => (j === i ? e.target.value : x)) }))}>
                                <option value="">{L(`Âge de l'enfant${form.babyAges.length > 1 ? ' ' + (i + 1) : ''}`, `Child${form.babyAges.length > 1 ? ' ' + (i + 1) : ''} age`, `عمر الطفل${form.babyAges.length > 1 ? ' ' + (i + 1) : ''}`)}</option>
                                {CHILD_AGES.map(m => <option key={m} value={m}>{childAgeLabel(m, lang)}</option>)}
                              </select>
                              <span className="order-3 sm:order-none col-span-2 sm:col-span-1 text-xs text-gold-400/80">
                                {a !== '' && <>→ {seatForAge(Number(a), lang)}</>}
                                {a !== '' && seatShort(seatKind(Number(a))) && (
                                  <span className="block text-amber-400/90 mt-0.5">{L('Plus assez de ce siège en stock sur ces dates — nous vous recontactons pour une solution.', 'Not enough of this seat in stock on these dates — we will contact you with a solution.', 'لا يتوفر عدد كافٍ من هذا المقعد في هذه التواريخ — سنتصل بك لإيجاد حل.')}</span>
                                )}
                              </span>
                              {form.babyAges.length > 1 ? (
                                <button type="button" className="text-white/35 hover:text-red-400 text-xs px-2 py-2"
                                  onClick={() => setForm(f => ({ ...f, babyAges: f.babyAges.filter((_, j) => j !== i) }))}>
                                  {L('Retirer', 'Remove', 'حذف')}
                                </button>
                              ) : <span />}
                            </div>
                          ))}
                          {form.babyAges.length < 3 && (
                            <button type="button" className="text-gold-400 hover:text-gold-300 text-xs font-medium"
                              onClick={() => setForm(f => ({ ...f, babyAges: [...f.babyAges, ''] }))}>
                              + {L('Un autre enfant', 'Another child', 'طفل آخر')}
                            </button>
                          )}
                        </div>
                    </OptRow>}
                      </section>
                    )}

                    {/* 31/12 : simulation faite pour un proche → lien à lui envoyer */}
                    {selectedCar && !picking && days >= MIN_DAYS && !rangeHasConflict() && !(form.babySeat && form.babyAges.some(a => a === '')) && (
                      <ShareSim form={form} car={selectedCar} days={days} lang={lang} total={`${fmt(total)} ${sym(selectedCar.currency)}${cost.pending ? L3(lang, ' (+ options sur demande)', ' (+ options on request)', ' (+ خيارات حسب الطلب)', ' (+ opciones a consultar)') : ''}`} />
                    )}

                    {err1 && (
                      <div id="res-err" className="flex items-center gap-2 bg-red-500/[0.07] border border-red-500/20 rounded-xl p-3">
                        <AlertCircle size={14} className="text-red-400 flex-shrink-0" />
                        <p className="text-red-400/80 text-sm">{err1}</p>
                      </div>
                    )}

                    <div className="hidden lg:block">
                      <button onClick={goStep2} className="btn-gold w-full py-4 text-base">
                        {t('res.continue')} <ChevronRight size={16} />
                      </button>
                    </div>
                  </div>
                )}

                {/* ══ ÉTAPE 2 ══ */}
                {step === 2 && (
                  <div className="gold-frame rounded-3xl p-5 md:p-8 space-y-5">
                    <div className="flex items-center gap-3 mb-2">
                      <button onClick={() => setStep(1)} aria-label={L('Retour', 'Back', 'رجوع')}
                        className="w-9 h-9 rounded-xl bg-white/[0.05] hover:bg-white/[0.09] flex items-center justify-center text-white/50 hover:text-white transition-all">
                        <ChevronLeft size={16} />
                      </button>
                      <div>
                        <h2 className="flex items-center gap-3 text-white font-semibold text-lg leading-tight">
                          <span className="font-display text-2xl text-gold-gradient leading-none">04</span>{t('res.s2t')}
                        </h2>
                        <p className="text-white/30 text-xs mt-0.5">{t('res.required')}</p>
                      </div>
                    </div>

                    {router.isReady && (router.query.name || router.query.phone) && (
                      <div className="flex items-start gap-2 bg-gold-500/[0.06] border border-gold-500/20 rounded-xl p-3.5">
                        <RefreshCw size={14} className="text-gold-400 flex-shrink-0 mt-0.5" />
                        <p className="text-white/55 text-xs leading-relaxed">
                          {L('Vos infos sont pré-remplies depuis votre précédente réservation. Vérifiez-les et modifiez-les si besoin (âge, n° passeport…).',
                             'Your details are pre-filled from your previous booking. Check and edit them if needed (age, passport number…).',
                             'تم ملء معلوماتك مسبقاً من حجزك السابق. تحقّق منها وعدّلها إذا لزم (العمر، رقم الجواز…).')}
                        </p>
                      </div>
                    )}

                    <div className="grid md:grid-cols-2 gap-4">
                      <div>
                        <label className="label-dark">{t('res.fullname')}</label>
                        <div className="relative">
                          <User size={14} className="absolute start-4 top-1/2 -translate-y-1/2 text-white/25 pointer-events-none" />
                          <input aria-label={t('res.ph_name')} type="text" value={form.name} onChange={set('name')}
                            placeholder={t('res.ph_name')} className="input-dark" style={lang === 'ar' ? { paddingRight: '2.75rem' } : { paddingLeft: '2.75rem' }} autoComplete="name" aria-invalid={errAt === 'name'} />
                        </div>
                        {errUnder('name')}
                      </div>
                      <div className="grid md:grid-cols-2 gap-3">
                        <div>
                          <label className="label-dark">{t('res.phone')}</label>
                          <div className="relative">
                            <Phone size={14} className="absolute start-4 top-1/2 -translate-y-1/2 text-white/25 pointer-events-none" />
                            <input aria-label={t('res.ph_phone')} type="tel" value={form.phone} onChange={set('phone')}
                              placeholder={t('res.ph_phone')} className="input-dark" style={lang === 'ar' ? { paddingRight: '2.75rem' } : { paddingLeft: '2.75rem' }} autoComplete="tel" aria-invalid={errAt === 'phone'} />
                          </div>
                          {errUnder('phone')}
                          {/* 24/11 : un client a cru qu'il fallait un numéro algérien (exemple « +213 6XX ») → tous pays acceptés */}
                          <p className="text-white/40 text-xs mt-1.5">
                            {/^\s*0/.test(form.phone)
                              ? L('Ajoutez l’indicatif du pays : +33 pour la France, +213 pour l’Algérie (ex. +33 6 12 34 56 78).', 'Add your country code: +33 France, +213 Algeria (e.g. +33 6 12 34 56 78).', 'أضف رمز البلد: ‎+33 فرنسا، ‎+213 الجزائر')
                              : L('Numéro français, algérien ou autre : celui où on peut vous écrire sur WhatsApp.', 'French, Algerian or any number: the one we can reach on WhatsApp.', 'رقم فرنسي أو جزائري أو غيره: الرقم الذي نراسلك عليه في واتساب.')}
                          </p>
                        </div>
                        <div>
                          <label className="label-dark">{L('Date de naissance *', 'Date of birth *', 'تاريخ الميلاد *')}</label>
                          <BirthFields value={form.birth} onChange={setBirth} lang={lang} label={L('Date de naissance', 'Date of birth', 'تاريخ الميلاد')} />
                          {form.age && <p className="text-white/40 text-[11px] mt-1.5">{L(`${form.age} ans`, `${form.age} years old`, `${form.age} سنة`)}</p>}
                          {errUnder('birth')}
                        </div>
                      </div>
                    </div>

                    {ageTooYoung && (
                      <div className="flex items-start gap-3 bg-red-500/[0.07] border border-red-500/20 rounded-xl p-4">
                        <AlertCircle size={15} className="text-red-400 flex-shrink-0 mt-0.5" />
                        <div>
                          <p className="text-red-400 font-semibold text-sm mb-1.5">{ruleText(L('Âge minimum requis : 35 ans', 'Minimum age required: 35', 'السن الأدنى المطلوب: 35 سنة'), rules, form.carId)}</p>
                          <p className="text-red-400/70 text-xs leading-relaxed">{otherCars.length
                            ? L(`Pour cette voiture, c'est ${minAge} ans. À votre âge, vous pouvez demander : ${otherCars.map(c => c.name).join(', ')}.`, `This car requires age ${minAge}. At your age you can request: ${otherCars.map(c => c.name).join(', ')}.`, `هذه السيارة تتطلب ${minAge} سنة. في عمرك يمكنك طلب: ${otherCars.map(c => c.name).join('، ')}.`)
                            : t('res.age_expl')}</p>
                          <p className="text-red-400/45 text-xs mt-2">{t('res.agemin_d')}</p>
                        </div>
                      </div>
                    )}

                    <div className="grid md:grid-cols-2 gap-4">
                      <div>
                        <label className="label-dark">{t('res.email')}</label>
                        <input aria-label={t('res.ph_email')} type="email" value={form.email} onChange={set('email')}
                          placeholder={t('res.ph_email')} className="input-dark" autoComplete="email" />
                        <p className="text-gold-400/60 text-[11px] mt-1.5">
                          {L('Pour recevoir votre n° de réservation et le suivi', 'To receive your booking number & tracking', 'لاستلام رقم الحجز والمتابعة')}
                        </p>
                      </div>
                      <div>
                        <label className="label-dark">{t('res.passport')}</label>
                        <div className="relative">
                          <FileText size={14} className="absolute start-4 top-1/2 -translate-y-1/2 text-white/25 pointer-events-none" />
                          <input aria-label={t('res.ph_passport')} type="text" value={form.passport} onChange={set('passport')}
                            placeholder={t('res.ph_passport')} className="input-dark" style={lang === 'ar' ? { paddingRight: '2.75rem' } : { paddingLeft: '2.75rem' }} />
                        </div>
                      </div>
                    </div>
                    {/* 22/11 : preuve de l'âge (35 ans minimum, assurance) */}
                    <div className="rounded-2xl border border-gold-500/25 bg-gold-500/[0.04] p-4">
                      <label className="label-dark">{L('Photo du passeport ou de la carte d\'identité *', 'Photo of your passport or ID card *', 'صورة جواز السفر أو بطاقة التعريف *')}</label>
                      <p className="text-white/45 text-xs leading-relaxed mb-3">
                        {L(`La page avec votre photo et votre date de naissance, bien lisible. Elle sert uniquement à vérifier l'âge minimum (${minAge} ans, assurance) et reste privée.`,
                           `The page with your photo and date of birth, clearly readable. It is only used to check the minimum age (${minAge}, insurance) and stays private.`,
                           `الصفحة التي فيها صورتك وتاريخ ميلادك، واضحة. تُستعمل فقط للتحقق من السن الأدنى ${minAge} سنة (التأمين) وتبقى سرية.`)}
                      </p>
                      <p className="text-white/45 text-xs leading-relaxed mb-3">{passportFor(rules, form.carId)
                        ? L('Pour cette voiture, votre passeport est conservé pendant la location et rendu au retour.', 'For this car, your passport is kept during the rental and returned at the end.', 'لهذه السيارة، يُحفظ جواز سفرك خلال الكراء ويُرجع عند الإرجاع.')
                        : L('Votre passeport est vérifié à la remise puis rendu tout de suite.', 'Your passport is checked at handover and returned right away.', 'يُتحقق من جواز سفرك عند التسليم ويُرجع مباشرة.')}</p>
                      <label className="flex items-center gap-3 cursor-pointer">
                        {idPhoto
                          ? <img src={idPhoto} alt="" className="w-20 h-14 object-cover rounded-lg border border-white/15" />
                          : <span className="w-20 h-14 rounded-lg border border-dashed border-white/25 flex items-center justify-center text-white/40"><FileText size={18} /></span>}
                        <span className="btn-gold px-4 py-2.5 text-sm">
                          {idBusy ? <Loader2 size={14} className="animate-spin" /> : null}
                          {idPhoto ? L('Changer la photo', 'Change photo', 'تغيير الصورة') : L('Prendre / choisir une photo', 'Take / choose a photo', 'التقاط / اختيار صورة')}
                        </span>
                        <input type="file" accept="image/*" className="hidden" onChange={pickId} />
                      </label>
                      {idPhoto && <p className="text-green-400/80 text-xs mt-2">✓ {L('Photo ajoutée', 'Photo added', 'تمت إضافة الصورة')}</p>}
                      {errUnder('id')}
                    </div>
                    <p className="text-white/35 text-xs leading-relaxed -mt-1">
                      {L('📸 La photo du permis vous sera demandée à l\'étape du contrat — assurez-vous que vos documents sont valides (non périmés).',
                         '📸 A licence photo will be requested at the contract step — make sure your documents are valid (not expired).',
                         '📸 ستُطلب منك صورة الرخصة في خطوة العقد — احرص على أن تكون الوثائق سارية (غير منتهية).')}
                    </p>

                    {/* Lieux et options choisis à l'étape 1 : rappel + vol demandé ici, à celui qui réserve */}
                    <div className="rounded-2xl border border-white/[0.08] bg-white/[0.02] p-4 space-y-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="text-white/70 text-sm leading-relaxed space-y-0.5"><p>🚗 <bdi>{selectedCar?.name}</bdi></p><p>📅 {nice(form.startDate)} {lang === 'ar' ? '←' : '→'} {nice(form.endDate)} ({daysTxt(days, lang)})</p>{extrasLines({ ...form, flight: '' }, lang).map(x => <p key={x}>{x}</p>)}</div>
                        <button type="button" onClick={() => { setStep(1); setTimeout(() => document.getElementById('res-options')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80); }} className="text-gold-400 text-sm font-medium hover:text-gold-300 flex-shrink-0">{L3(lang, 'Modifier', 'Edit', 'تعديل', 'Modificar')}</button>
                      </div>
                      {form.pickup === 'aeroport' && (
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <label className="label-dark">{L('N° de vol', 'Flight number', 'رقم الرحلة')}</label>
                            <input aria-label="AH 1234" value={form.flight} onChange={e => setForm(f => ({ ...f, flight: e.target.value.toUpperCase() }))} placeholder="AH 1234" className="input-dark" aria-invalid={errAt === 'flight'} />
                            {errUnder('flight')}
                          </div>
                          <div>
                            <label className="label-dark">{L('Heure d\'arrivée', 'Arrival time', 'وقت الوصول')}</label>
                            <input type="time" value={form.arrival} onChange={set('arrival')} className="input-dark" />
                          </div>
                          <p className="col-span-2 text-white/35 text-[11px] -mt-2">{L('Nous suivons votre vol : en cas de retard, on vous attend.', 'We track your flight: if it is late, we wait for you.', 'نتابع رحلتك: في حال التأخير ننتظرك.')}</p>
                        </div>
                      )}
                    </div>


                    <div className="grid md:grid-cols-[1fr_220px] gap-4">
                      <div>
                        <label className="label-dark">{t('res.notes')}</label>
                        <textarea aria-label={t('res.ph_notes')} value={form.notes} onChange={set('notes')} rows={3}
                          placeholder={t('res.ph_notes')} className="input-dark resize-none" />
                      </div>
                      <div>
                        <label className="label-dark">{L('Recommandé par (optionnel)', 'Referred by (optional)', 'من طرف من؟ (اختياري)')}</label>
                        <input aria-label={L('Nom de la personne qui vous a conseillé (ou son code)', 'Name of the person who referred you (or their code)', 'الاسم أو الرمز')} value={form.referral} onChange={set('referral')}
                          placeholder={L('Nom de la personne qui vous a conseillé (ou son code)', 'Name of the person who referred you (or their code)', 'الاسم أو الرمز')} className="input-dark" />
                      </div>
                    </div>

                    {/* Conditions propres à cette ville (ou conditions générales changées) : lues avant d'envoyer */}
                    {!condIsOrigin(cond) && (
                      <div className="rounded-2xl border border-gold-500/20 bg-gold-500/[0.04] p-4">
                        <p className="text-white/90 text-sm font-semibold mb-2">{L('Conditions de cette location', 'Rental conditions', 'شروط هذا الكراء')}{agency ? ` · ${cityName(agency, lang)}` : ''}</p>
                        <ul className="space-y-1.5">{condLines(cond, lang).map(x => <li key={x} className="text-white/60 text-[13px] leading-relaxed flex gap-2"><Check size={13} className="text-gold-400 flex-shrink-0 mt-1" />{x}</li>)}</ul>
                      </div>
                    )}

                    {err2 && !errAt && (
                      <div id="res-err" className="flex items-center gap-2 bg-red-500/[0.07] border border-red-500/20 rounded-xl p-3">
                        <AlertCircle size={14} className="text-red-400 flex-shrink-0" />
                        <p className="text-red-400/80 text-sm">{err2}</p>
                      </div>
                    )}

                    <div className="hidden lg:block pt-1">
                      <button onClick={submit} disabled={loading || ageTooYoung}
                        className="btn-gold w-full py-4 text-base disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:translate-y-0">
                        {loading ? <><Loader2 size={16} className="animate-spin" />{t('res.sending')}</> : <><MessageCircle size={17} />{t('res.send_wa')}</>}
                      </button>
                    </div>
                    <p className="text-center text-white/25 text-xs">{t('res.wa_auto')}</p>
                  </div>
                )}
              </div>

              {/* ── Récapitulatif (PC) / sous le formulaire (tablette) ── */}
              <aside className="hidden md:block lg:sticky lg:top-28">
                <div className="gold-frame rounded-3xl overflow-hidden">
                  <div className="relative h-44 bg-[#151515]">
                    {selectedCar?.image_url
                      ? <img src={thumb(selectedCar.image_url, 700)} alt={selectedCar.name} className="absolute inset-0 w-full h-full object-cover" />
                      : <div className="absolute inset-0 grid place-items-center"><Car size={40} className="text-gold-500/20" /></div>}
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0d0d0d] via-black/30 to-transparent" />
                    <div className="absolute bottom-4 start-5 end-5">
                      <p className="text-gold-400/80 text-[11px] uppercase tracking-[0.25em]">{t('res.recap')}</p>
                      <p className="font-display text-2xl text-white font-bold truncate">{selectedCar ? selectedCar.name : L('Choisissez un véhicule', 'Choose a vehicle', 'اختر سيارة')}</p>
                    </div>
                  </div>
                  <div className="p-5 space-y-3">
                    {[
                      [t('res.depart'), form.startDate ? nice(form.startDate) : '—'],
                      [t('res.retour'), form.endDate ? nice(form.endDate) : '—'],
                      [t('res.duree'),  days > 0 ? daysTxt(days, lang) : '—'],
                      [L('Prix / jour', 'Price / day', 'السعر / يوم'), selectedCar ? `${fmt(selectedCar.resale_price)} ${sym(selectedCar.currency)}` : '—'],
                      ...cost.items.map(i => [i.label, i.amount === null ? L('sur demande', 'on request', 'حسب الطلب') : i.amount === 0 ? L('Offert', 'Free', 'مجاني') : `${fmt(i.amount)} €`]),
                    ].map(([l, v]) => (
                      <div key={l} className="flex justify-between text-sm">
                        <span className="text-white/40">{l}</span>
                        <span className="text-white/85 font-medium">{v}</span>
                      </div>
                    ))}
                    <div className="h-px bg-gradient-to-r from-transparent via-gold-500/30 to-transparent my-1" />
                    <div className="flex items-end justify-between">
                      <span className="text-white/50 text-sm">{t('res.total')}</span>
                      {total > 0
                        ? <span className="font-display text-4xl font-bold text-gold-gradient leading-none">{fmt(total)}<span className="text-lg ms-1">{sym(selectedCar?.currency)}</span></span>
                        : <span className="text-white/30 text-sm">{L('Choisissez vos dates', 'Pick your dates', 'اختر تواريخك')}</span>}
                    </div>
                    <AltPrice id={selectedCar?.id} amount={total} currency={selectedCar?.currency} className="block text-end text-white/65 text-sm -mt-1" />
                    {total > 0 && cost.pending && <p className="text-end text-white/35 text-[11px] -mt-1">{L('+ options sur demande', '+ options on request', '+ خيارات حسب الطلب')}</p>}
                    <ul className="pt-3 space-y-2">
                      {[L('Sans caution', 'No deposit', 'بدون كفالة'), !(selectedCar && isWater(selectedCar)) && L('Kilométrage illimité', 'Unlimited mileage', 'كيلومترات غير محدودة'), L('Assurance incluse', 'Insurance included', 'التأمين مشمول'), (!selectedCar || isCar(selectedCar)) && L('Livraison possible à l\'aéroport', 'Airport delivery available', 'توصيل ممكن إلى المطار')].filter(Boolean).map(x => (
                        <li key={x} className="flex items-center gap-2 text-white/55 text-xs"><Check size={13} className="text-gold-400" />{x}</li>
                      ))}
                    </ul>
                    <a href={`https://wa.me/${wa}`} target="_blank" rel="noopener noreferrer"
                      className="mt-2 flex items-center justify-center gap-2 text-xs text-white/50 hover:text-gold-400 py-2.5 rounded-xl border border-white/[0.07] transition-colors">
                      <MessageCircle size={14} />{L('Une question ? Écrivez-nous', 'A question? Message us', 'سؤال؟ راسلنا')}
                    </a>
                  </div>
                </div>
              </aside>
            </div>
          </div>
        </div>
      </div>

      {/* Barre d'action fixe (téléphone + tablette) */}
      <div className="lg:hidden fixed bottom-0 inset-x-0 z-50 border-t border-gold-500/20 bg-[#0b0b0b]/90 backdrop-blur-xl px-4 pt-3"
        style={{ paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 12px)' }}>
        <div className="max-w-2xl mx-auto flex items-center gap-3">
          <div className="flex-1 min-w-0">
            {total > 0 ? (
              <>
                <p className="text-white/40 text-[11px] truncate"><bdi>{selectedCar?.name}</bdi> · {daysTxt(days, lang)}</p>
                <p className="font-display text-2xl font-bold text-gold-gradient leading-tight">{fmt(total)} {sym(selectedCar?.currency)}</p>
                <AltPrice id={selectedCar?.id} amount={total} currency={selectedCar?.currency} className="block text-white/65 text-xs" />
                {cost.pending && <p className="text-white/55 text-[11px]">{L('+ options sur demande', '+ options on request', '+ خيارات حسب الطلب')}</p>}
              </>
            ) : (
              <p className="text-white/55 text-sm truncate">
                {selectedCar ? L('Choisissez vos dates', 'Pick your dates', 'اختر تواريخك') : L('Choisissez un véhicule', 'Choose a vehicle', 'اختر سيارة')}
              </p>
            )}
          </div>
          {step === 1 ? (
            <button onClick={goStep2} className="btn-gold px-6 py-3.5 flex-shrink-0">{t('res.continue')} <ChevronRight size={15} /></button>
          ) : (
            <button onClick={submit} disabled={loading || ageTooYoung} className="btn-gold px-5 py-3.5 flex-shrink-0 disabled:opacity-40">
              {loading ? <Loader2 size={16} className="animate-spin" /> : <MessageCircle size={16} />}{L('Envoyer', 'Send', 'إرسال')}
            </button>
          )}
        </div>
      </div>
      <Footer />
    </>
  );
}

export async function getStaticProps() {
  try {
    if (!supabase) return { props: { cars: [] }, revalidate: 60 };
    const { data } = await supabase.from('cars').select(PUBLIC_CAR).eq('available', true).order('resale_price');
    const rules = await getRules();
    return { props: { cars: visibleCars(data || [], rules), ...(rules.agencies ? { rules } : {}) }, revalidate: 60 };
  } catch {
    return { props: { cars: [] }, revalidate: 60 };
  }
}
