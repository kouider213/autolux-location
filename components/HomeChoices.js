import Link from 'next/link';
import { Plane, Search, ShieldCheck, Calculator, Link2, Undo2, KeyRound, Car, ChevronRight } from 'lucide-react';
import { useLang } from '../lib/i18n';
import { altsFor } from '../lib/langPages';

// 27/12, Kouider : « tout ce qu'on dit dans les vidéos doit exister sur le site et les clients doivent savoir le faire ».
// Une phrase de pub = un bouton qui mène au bon endroit. Nouvelle promesse dans une pub → l'ajouter ici. Textes : [français, arabe, anglais, espagnol].
const H = ['Que voulez-vous faire ?', 'ماذا تريد أن تفعل؟', 'What would you like to do?', '¿Qué quiere hacer?'];
const GO = [
  [Plane, ['Louer une voiture à l’aéroport', 'كراء سيارة في المطار', 'Rent a car at the airport', 'Alquilar un coche en el aeropuerto'], '/reservation'],
  [Search, ['Faire importer une voiture', 'استيراد سيارة', 'Have a car imported', 'Importar un coche'], '/commande-vehicule'],
  [ShieldCheck, ['Vérifier si je peux importer', 'هل يمكنني الاستيراد؟', 'Check if I can import', 'Comprobar si puedo importar'], '/importation-voiture-algerie', '#verifier'],
  [Calculator, ['Calculer la douane', 'حساب الجمارك', 'Work out customs', 'Calcular la aduana'], '/dedouanement-voiture-algerie', '#comparer'],
  [Link2, ['Envoyer une annonce à vérifier', 'إرسال إعلان للتحقق منه', 'Send an advert to check', 'Enviar un anuncio para revisar'], '/commande-vehicule?annonce='],
  [Car, ['Choisir une voiture à importer', 'اختيار سيارة للاستيراد', 'Choose a car to import', 'Elegir un coche para importar'], '/quelle-voiture-importer-algerie'],
  [Undo2, ['Rentrer définitivement avec ma voiture', 'العودة نهائياً مع سيارتي', 'Move back for good with my car', 'Volver definitivamente con mi coche'], '/voiture-ccr-algerie'],
  [KeyRound, ['Confier mon appartement', 'تسليم شقتي للتسيير', 'Entrust my flat', 'Confiar mi piso'], '/proprietaires'],
];
export default function HomeChoices() {
  const { lang } = useLang(), i = { fr: 0, ar: 1, en: 2, es: 3 }[lang] ?? 0;
  return (
    <section id="que-faire" className="px-5 py-10 md:py-14 bg-[#0c0b08] border-y border-gold-500/15 scroll-mt-20">
      <div className="max-w-6xl mx-auto">
        <h2 className="font-display text-2xl md:text-3xl font-bold text-white">{H[i]}</h2>
        <ul className="mt-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-6">
          {GO.map(([I, t, to, hash = '']) => (
            <li key={to} className="border-b border-white/[0.08]">
              <Link prefetch={false} href={(altsFor(to)?.[lang] || to) + hash} className="group flex items-center gap-3 py-4 text-white/85 hover:text-gold-300 transition-colors">
                <I size={20} className="text-gold-400 shrink-0" /><span className="flex-1 font-semibold leading-snug">{t[i]}</span><ChevronRight size={17} className="text-white/40 group-hover:text-gold-300 shrink-0" />
              </Link>
            </li>))}
        </ul>
      </div>
    </section>
  );
}
