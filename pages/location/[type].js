import SeoLanding from '../../components/SeoLanding';
import { seoCarsProps } from '../../lib/seoCars';
import { CAR_TYPES, typeHref } from '../../lib/carTypes';
import { condOf } from '../../lib/rules';
import { useLang } from '../../lib/i18n';

export default function LocationType({ slug, cars = [], fromPrice = '', toPrice = '', others = [] }) {
  const { rules } = useLang(), t = CAR_TYPES.find((x) => x.slug === slug), c = condOf(rules), names = cars.map((x) => x.name).join(', ');
  if (!t) return null;
  return (
    <SeoLanding
      slug={`location/${slug}`}
      metaTitle={`${t.title}${fromPrice ? ` — dès ${fromPrice}/jour` : ''} | Fik Conciergerie`}
      metaDesc={`${t.desc}${fromPrice ? `, à partir de ${fromPrice} par jour` : ''}. Sans caution, kilométrage illimité, remise possible à l'aéroport.`}
      breadcrumbName={t.label}
      h1a={t.h1a} h1b={t.h1b} intro={t.intro}
      carsFirst
      bullets={[...t.bullets, 'Sans caution : passeport et permis suffisent', 'Kilométrage illimité en Algérie', "Remise à l'aéroport d'Oran ou à notre agence de Hay Badr"]}
      faq={[
        { q: 'Quel est le prix ?', a: `${fromPrice === toPrice ? `${fromPrice} par jour` : `De ${fromPrice} à ${toPrice} par jour selon le modèle`}, kilométrage illimité et sans caution. Le prix de chaque voiture est affiché sur sa fiche.` },
        { q: 'Quels modèles proposez-vous ?', a: `${names}. On vérifie toujours la voiture pour vos dates avant de vous confirmer.` },
        { q: 'Faut-il une caution ?', a: 'Non. La location se fait sans caution. Un passeport et un permis valides suffisent.' },
        ...t.faq,
        { q: 'Quel âge faut-il avoir pour louer ?', a: "Il faut avoir 35 ans minimum, c'est une exigence de nos assurances." },
        { q: 'Quelle est la durée minimum ?', a: `${c.min_days} jour${c.min_days > 1 ? 's' : ''}. Une journée de location = 24 heures.` },
      ]}
      carsTitle={cars.length > 1 ? 'Choisissez votre voiture' : 'La voiture'}
      cars={cars}
      guide={t.guide}
      related={[...others.map((s) => CAR_TYPES.find((x) => x.slug === s)).filter(Boolean).map((x) => ({ href: typeHref(x), label: x.label })),
        { href: '/location-voiture-oran', label: 'Location voiture Oran' }, { href: '/location-voiture-aeroport-oran', label: 'Location aéroport Oran' }, { href: '/cars', label: 'Toutes nos voitures' }]}
      ctaPrimary={{ href: '/reservation', label: 'Réserver maintenant' }}
      ctaSecondary={{ wa: `Bonjour Fik Conciergerie, je cherche ${t.wa} à Oran. Pouvez-vous m'aider ?` }}
    />
  );
}

export const getStaticPaths = () => ({ paths: [], fallback: 'blocking' });
export async function getStaticProps({ params }) {
  const t = CAR_TYPES.find((x) => x.slug === params.type);
  if (!t) return { notFound: true, revalidate: 300 };
  const p = await seoCarsProps(12, undefined, t.match);
  if (!p.cars.length) return { redirect: { destination: '/cars', permanent: false }, revalidate: 60 };   // plus aucune voiture de ce type : jamais de page vide
  return { props: { ...p, slug: t.slug, others: (p.types || []).filter((s) => s !== t.slug) }, revalidate: 300 };
}
