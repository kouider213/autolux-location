import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { useLang } from '../lib/i18n';

// Modèles récents dont une version essence ou hybride reste à 1,8 L ou moins (réduction de 50 % sur la douane). Photos : Wikimedia Commons, CC0.
const CITY = ['Compacte', 'مدمجة', 'Hatchback', 'Compacto'], SUV = ['SUV', 'دفع رباعي', 'SUV', 'SUV'], SED = ['Berline', 'سيدان', 'Saloon', 'Berlina'];
export const MODELS = [
  ['golf8', 'Volkswagen', 'Golf 8', CITY, '1.5'], ['p2008', 'Peugeot', '2008', SUV, '1.2'], ['p308', 'Peugeot', '308', CITY, '1.2'], ['p3008', 'Peugeot', '3008', SUV, '1.2'], ['sportage', 'Kia', 'Sportage', SUV, '1.6'],
  ['arona', 'Seat', 'Arona', SUV, '1.0'], ['a3', 'Audi', 'A3', CITY, '1.5'], ['bmw1', 'BMW', 'Série 1', CITY, '1.5'], ['cla', 'Mercedes', 'CLA', SED, '1.3'], ['ceed', 'Kia', 'Ceed', CITY, '1.5'],
];
const X = {
  t: ['Les modèles les plus simples à importer', 'أسهل الموديلات للاستيراد', 'The easiest models to import', 'Los modelos más fáciles de importar'],
  s: ['Ils existent tous en essence ou en hybride avec un moteur de 1,8 litre ou moins : c’est la meilleure réduction de douane hors électrique.', 'كلها متوفرة بمحرك بنزين أو هجين بسعة 1.8 لتر أو أقل: وهو أفضل تخفيض جمركي باستثناء الكهربائية.', 'They all come in petrol or hybrid with an engine of 1.8 litres or less: the best customs reduction apart from electric.', 'Todos existen en gasolina o híbrido con un motor de 1,8 litros o menos: la mejor reducción de aduana aparte del eléctrico.'],
  e: ['Moteur dès', 'محرك ابتداءً من', 'Engine from', 'Motor desde'],
  b: ['Je veux celle-ci', 'أريد هذه', 'I want this one', 'Quiero este'],
  n: ['Photos d’illustration. Un même modèle existe avec plusieurs moteurs : vérifiez la cylindrée (case P.1 de la carte grise) avant de payer.', 'صور توضيحية. الموديل الواحد يتوفر بعدة محركات: تحقق من سعة المحرك (الخانة P.1 في البطاقة الرمادية) قبل الدفع.', 'Photos for illustration. The same model comes with several engines: check the engine size (box P.1 on the registration document) before paying.', 'Fotos ilustrativas. Un mismo modelo existe con varios motores: compruebe la cilindrada (casilla P.1 del permiso de circulación) antes de pagar.'],
  o: ['Un autre modèle ? Dites-nous lequel', 'موديل آخر؟ أخبرنا أي واحد', 'Another model? Tell us which one', '¿Otro modelo? Díganos cuál'],
};
export default function ImportModels({ pageLang, short = false }) {
  const { lang } = useLang(), l = pageLang || lang, i = { fr: 0, ar: 1, en: 2, es: 3 }[l] ?? 0, t = (k) => X[k][i];
  const order = (p) => `/commande-vehicule?${new URLSearchParams({ ...(l !== 'fr' ? { lang: l } : {}), ...p })}`;
  return (
    <section className="mb-12">
      <h2 className="font-display text-2xl md:text-3xl font-bold text-white">{t('t')}</h2>
      <p className="text-white/65 text-sm leading-relaxed mt-2 mb-6 max-w-2xl">{t('s')}</p>
      <div className="grid grid-cols-1 min-[420px]:grid-cols-2 lg:grid-cols-3 gap-4">
        {(short ? MODELS.slice(0, 6) : MODELS).map(([id, brand, model, kind, eng]) => (
          <Link key={id} href={order({ marque: brand, modele: model })} className="group bg-[#111] border border-white/[0.08] hover:border-gold-500/40 rounded-2xl overflow-hidden transition-colors flex flex-col">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/import/${id}.jpg`} alt={`${brand} ${model}`} width="800" height="534" loading="lazy" className="w-full aspect-[3/2] object-cover" />
            <div className="p-4 flex flex-col flex-1">
              <h3 className="text-white font-bold"><bdi>{brand} {model}</bdi></h3>
              <p className="text-white/60 text-sm mt-1">{kind[i]} · {t('e')} <bdi>{l === 'fr' || l === 'es' ? eng.replace('.', ',') : eng} L</bdi></p>
              <span className="mt-3 text-gold-400 text-sm font-semibold inline-flex items-center gap-1.5">{t('b')} <ArrowRight size={14} className="rtl:rotate-180" /></span>
            </div>
          </Link>))}
      </div>
      <p className="text-white/50 text-xs leading-relaxed mt-4">{t('n')}</p>
      <Link href={order({})} className="btn-gold mt-5 py-3 px-5 inline-flex items-center gap-2">{t('o')} <ArrowRight size={15} className="rtl:rotate-180" /></Link>
    </section>
  );
}
