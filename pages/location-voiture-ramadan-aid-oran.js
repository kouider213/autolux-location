import SeoLanding from '../components/SeoLanding';
import { CAR_TYPES, typeHref } from '../lib/carTypes';
import { seoCarsProps } from '../lib/seoCars';

// Dates astronomiques, à un jour près (la lune décide). Une fête passée disparaît toute seule de la page.
const FETES = [
  { end: '2027-02-10', t: 'Début du Ramadan 2027 : vers le 8 février' },
  { end: '2027-03-13', t: 'Aïd el-Fitr 2027 : vers le 10 mars' },
  { end: '2027-05-20', t: 'Aïd el-Adha 2027 : vers le 16 mai' },
];

export default function LocationRamadanAid({ cars = [], types = [], fromPrice = '', fetes = [] }) {
  return (
    <SeoLanding
      slug="location-voiture-ramadan-aid-oran"
      metaTitle="Location voiture Oran Ramadan et Aïd 2027 | Fik Conciergerie"
      metaDesc="Vous rentrez à Oran pour le Ramadan ou l'Aïd ? Réservez votre voiture avant de partir : remise à l'aéroport, sans caution, kilométrage illimité."
      breadcrumbName="Location voiture Ramadan et Aïd"
      h1a="Louer une voiture à Oran" h1b="pour le Ramadan et l'Aïd"
      intro="Pour les fêtes, beaucoup de familles rentrent au pays aux mêmes dates. Envoyez-nous vos dates dès que vous avez votre billet : on vérifie la voiture, on vous répond, et on vous la remet à l'aéroport d'Oran."
      bullets={[
        ...fetes,
        "Remise à l'aéroport d'Oran, même si votre vol arrive tard",
        'Sans caution : passeport et permis suffisent',
        'Kilométrage illimité en Algérie',
      ]}
      why={[
        { h: 'Pendant le Ramadan', p: "Dites-nous l'heure de votre vol : si vous arrivez près de l'heure de la rupture du jeûne, on organise la remise avec vous pour que vous soyez à table à temps." },
        { h: "Pour l'Aïd", p: "Visites chez la famille, cadeaux, enfants : avec votre voiture, vous passez d'une maison à l'autre sans dépendre de personne." },
      ]}
      faq={[
        { q: "Quand faut-il réserver pour l'Aïd ?", a: "Dès que vous avez votre billet d'avion. Les voitures familiales sont les premières demandées. On vérifie toujours la voiture pour vos dates avant de vous confirmer." },
        { q: "Les dates du Ramadan et de l'Aïd sont-elles sûres ?", a: "Elles sont données à un jour près, car elles dépendent de la lune. Prévoyez un jour de marge de chaque côté si vous le pouvez." },
        { q: 'Quelle voiture choisir avec la famille ?', a: "Comptez les personnes, puis les valises et les cadeaux. Jusqu'à 5 personnes, un SUV ou une familiale convient bien. Au-delà, prenez un 7 ou un 9 places." },
        { q: 'Peut-on louer pour tout le mois ?', a: "Oui. Envoyez-nous vos dates : plus le séjour est long, plus il est utile de nous demander un prix pour toute la durée." },
        { q: 'Faut-il une caution ?', a: 'Non. La location se fait sans caution. Un passeport et un permis valides suffisent.' },
      ]}
      carsTitle="Choisissez votre voiture"
      cars={cars}
      related={[...CAR_TYPES.filter((t) => types.includes(t.slug)).map((t) => ({ href: typeHref(t), label: t.label })),
        { href: '/location-voiture-aeroport-oran', label: 'Location aéroport Oran' }, { href: '/cars', label: 'Toutes nos voitures' }]}
      ctaPrimary={{ href: '/reservation', label: 'Réserver maintenant' }}
      ctaSecondary={{ wa: 'Bonjour Fik Conciergerie, je rentre à Oran pour le Ramadan ou l\'Aïd et je cherche une voiture. Mes dates : ' }}
    />
  );
}

export async function getStaticProps() {
  const today = new Date().toISOString().slice(0, 10);
  return { props: { ...(await seoCarsProps(12)), fetes: FETES.filter((f) => f.end >= today).map((f) => f.t) }, revalidate: 300 };
}
