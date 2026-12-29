import { getRules } from '../lib/rules';
import AltPrice from '../components/AltPrice';
import Head from 'next/head';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ArrowLeft, Car, X } from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import { es } from '../lib/es';
import { supabase } from '../lib/db';
import { PUBLIC_CAR } from '../lib/publicCar';
import { money, visibleCars } from '../lib/agencies';
import { hasGearbox, isCar } from '../lib/vehicleKinds';
import { condFor, minAgeFor, passportFor } from '../lib/rules';
import { localizeValue, useLang } from '../lib/i18n';
import { carHref } from '../lib/carUrl';
import { thumb } from '../lib/img';
import { useCompare } from '../lib/compare';

// Jusqu'à 3 voitures côte à côte. Jamais « disponible » : on vérifie et on revient vers le client.
export default function ComparePage() {
  const { lang, rules, t } = useLang();
  const ar = lang === 'ar', en = lang === 'en';
  const L = (fr, a, e) => (ar ? a : en ? e : es(lang, fr));
  const { ids, toggle } = useCompare();
  const [all, setAll] = useState(null);
  const [bad, setBad] = useState(false);

  useEffect(() => {
    if (!supabase) { setBad(true); return; }
    supabase.from('cars').select(PUBLIC_CAR).eq('available', true)
      .then(({ data, error }) => { if (error) setBad(true); else setAll(data || []); }, () => setBad(true));
  }, []);

  const cars = ids.map((id) => visibleCars(all || [], rules).find((c) => String(c.id) === id)).filter(Boolean);
  const sameCur = new Set(cars.map((c) => c.currency)).size === 1;
  const best = (vals, pick) => (cars.length > 1 && new Set(vals).size > 1 ? pick(...vals) : null);
  const low = sameCur ? best(cars.map((c) => Number(c.resale_price)), Math.min) : null;
  const big = best(cars.map((c) => Number(c.seats) || 5), Math.max);
  const rows = [
    [L('Prix par jour', 'السعر لليوم', 'Price per day'), (c) => `${Number(c.resale_price).toLocaleString('fr-FR')} ${c.currency === 'EUR' ? '€' : 'DA'}`, (c) => low !== null && Number(c.resale_price) === low && L('Le moins cher', 'الأرخص', 'Lowest price')],
    [L('Places', 'المقاعد', 'Seats'), (c) => c.seats || 5, (c) => big !== null && (Number(c.seats) || 5) === big && L('Le plus de places', 'أكثر مقاعد', 'Most seats')],
    [L('Boîte', 'ناقل الحركة', 'Gearbox'), (c) => (hasGearbox(c) || isCar(c) ? localizeValue(c.transmission || 'Manuelle', lang) : '—')],
    [L('Carburant', 'الوقود', 'Fuel'), (c) => (c.fuel || isCar(c) ? localizeValue(c.fuel || 'Essence', lang) : '—')],
    [L('Catégorie', 'الفئة', 'Category'), (c) => localizeValue(c.category, lang)],
    [L('Caution', 'الكفالة', 'Deposit'), (c) => { const d = condFor(rules, c.id); return d.deposit > 0 ? money(d.deposit, d.cur, lang) : L('Aucune', 'بدون', 'None'); }],
    [L('Âge minimum', 'السن الأدنى', 'Minimum age'), (c) => `${minAgeFor(rules, c.id)} ${L('ans', 'سنة', 'years')}`],
    [L('Passeport', 'جواز السفر', 'Passport'), (c) => (passportFor(rules, c.id) ? L('gardé pendant la location', 'يُحفظ خلال الكراء', 'kept during the rental') : L('vérifié puis rendu', 'يُرجع بعد التحقق', 'checked and returned'))],
  ];
  const title = L('Comparer les voitures', 'قارن السيارات', 'Compare cars');
  const grid = { gridTemplateColumns: `repeat(${Math.max(cars.length, 1)}, minmax(0, 1fr))` };

  return (
    <>
      <Head><title>{`${title} — Fik Conciergerie`}</title></Head>
      <div className="grain min-h-screen bg-[#0e0e0e]" dir={ar ? 'rtl' : 'ltr'}>
        <Navbar />
        <main className="pt-28 pb-28 px-4 sm:px-5 max-w-4xl mx-auto">
          <Link href="/cars" className="inline-flex items-center gap-2 min-h-[40px] text-white/60 hover:text-white text-sm mb-4"><ArrowLeft size={15} />{t('d.back_cars')}</Link>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-white mb-6">{title}</h1>

          {bad ? (
            <p role="alert" className="text-white/70 text-sm">{L('Impossible de charger les voitures. Vérifiez votre connexion puis rouvrez la page.', 'تعذّر تحميل السيارات. تحقّق من الاتصال ثم أعد فتح الصفحة.', 'Could not load the cars. Check your connection and reopen the page.')}</p>
          ) : !all ? (
            <div className="flex justify-center py-16"><div className="w-8 h-8 border-2 border-gold-500 border-t-transparent rounded-full animate-spin" /></div>
          ) : !cars.length ? (
            <div className="bg-[#141414] border border-white/[0.06] rounded-2xl p-10 text-center">
              <p className="text-white/70 text-sm mb-5">{L('Dans la liste, touchez « Comparer » sur 2 ou 3 voitures.', 'في القائمة، اضغط « قارن » على سيارتين أو ثلاث.', 'In the list, tap “Compare” on 2 or 3 cars.')}</p>
              <Link href="/cars" className="btn-gold inline-flex px-6 py-3"><Car size={15} />{L('Voir les voitures', 'شاهد السيارات', 'See cars')}</Link>
            </div>
          ) : (
            <div className="bg-[#141414] border border-white/[0.08] rounded-3xl overflow-hidden">
              <div className="grid gap-px bg-white/[0.06]" style={grid}>
                {cars.map((c) => (
                  <div key={c.id} className="relative bg-[#141414] p-2.5 sm:p-4">
                    <Link href={carHref(c)} className="block aspect-[4/3] rounded-xl overflow-hidden bg-[#111]">
                      {c.image_url && <img src={thumb(c.image_url, 500)} alt={c.name} className="w-full h-full object-cover" />}
                    </Link>
                    <button onClick={() => toggle(c.id)} aria-label={`${L('Retirer', 'إزالة', 'Remove')} ${c.name}`}
                      className="absolute top-3.5 end-3.5 sm:top-5 sm:end-5 w-8 h-8 rounded-full bg-black/70 border border-white/20 text-white flex items-center justify-center"><X size={15} /></button>
                    <h2 className="mt-3 text-white font-semibold text-sm sm:text-lg leading-tight line-clamp-2 min-h-[2.5em]">{c.name}</h2>
                    <Link href={`/reservation?car=${c.id}`} className="btn-gold mt-3 w-full justify-center !px-2 !py-2.5 !text-xs sm:!text-sm !rounded-xl text-center">{t('b.check')}</Link>
                  </div>
                ))}
              </div>
              {rows.map(([label, val, tag]) => (
                <div key={label} className="border-t border-white/[0.06]">
                  <h3 className="px-3 sm:px-4 pt-3 text-white/60 text-xs font-semibold">{label}</h3>
                  <div className="grid" style={grid}>
                    {cars.map((c) => (
                      <div key={c.id} className="px-3 sm:px-4 pt-1 pb-3 text-white text-sm sm:text-base font-semibold break-words first-letter:uppercase">
                        {val(c)}{label === rows[0][0] && <AltPrice id={c.id} amount={c.resale_price} currency={c.currency} className="block text-white/65 text-xs mt-0.5" />}{tag && tag(c) && <span className="block text-gold-400 text-xs font-semibold mt-0.5">{tag(c)}</span>}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
          {cars.length === 1 && <p className="text-white/60 text-sm mt-4 text-center">{L('Ajoutez une deuxième voiture depuis la liste pour comparer.', 'أضف سيارة ثانية من القائمة للمقارنة.', 'Add a second car from the list to compare.')}</p>}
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
