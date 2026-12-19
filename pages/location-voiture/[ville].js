import SeoLanding from '../../components/SeoLanding';
import { seoCarsProps } from '../../lib/seoCars';
import { condIsOrigin, condLines, condOf, getRules } from '../../lib/rules';
import { ORAN, cityName } from '../../lib/agencies';
import { useLang } from '../../lib/i18n';

// Page d'une ville ouverte dans Dzaryx › AGENCES. Les textes sont écrits pour Oran : SeoLanding les adapte à la ville
// (nom, aéroport, adresse, pays, âge, passeport). Ville pas ouverte = page introuvable.
export default function LocationVoitureVille({ cars = [], fromPrice = '', toPrice = '', agencyId }) {
  const { rules } = useLang(), me = (rules.agencies?.list || []).find((a) => a.id === agencyId), c = condOf(rules, me), others = (rules.agencies?.list || []).filter((a) => a.id !== agencyId);
  return (
    <SeoLanding
      slug={`location-voiture/${agencyId}`}
      metaTitle={`Location voiture Oran sans caution${fromPrice ? ` — dès ${fromPrice}/jour` : ''} | Fik Conciergerie`}
      metaDesc={`Louez une voiture à Oran sans caution${fromPrice ? `, à partir de ${fromPrice} par jour` : ''}. Kilométrage illimité, remise à l'aéroport d'Oran ou à notre agence, réservation en ligne ou par WhatsApp 7j/7.`}
      breadcrumbName="Location voiture Oran"
      h1a="Location de voiture à Oran" h1b="sans caution"
      intro="Louez la voiture qu'il vous faut à Oran. Sans caution, kilométrage illimité, remise possible à l'aéroport d'Oran à votre arrivée."
      bullets={[
        "Sans caution : passeport et permis suffisent",
        "Kilométrage illimité sur toute l'Algérie",
        "Remise à l'aéroport d'Oran ou à notre agence de Hay Badr",
        "Véhicules récents, propres et assurés",
        "Siège bébé offert sur demande",
        "Réservation en ligne ou par WhatsApp, 7j/7",
      ]}
      why={[
        { h: "Pourquoi louer chez Fik Conciergerie", p: "Pas de caution bloquée, pas de mauvaise surprise. On vous remet une voiture prête, avec un contrat clair et une équipe sur place du début à la fin." },
        { h: "Votre voiture dès l'arrivée", p: "Vous réservez avant de partir et vous donnez votre numéro de vol : on suit l'avion et on vous attend, même en cas de retard." },
      ]}
      faq={[
        { q: "Faut-il une caution pour louer ?", a: "Non. La location se fait sans caution. Un passeport et un permis valides suffisent." },
        { q: "Où prend-on la voiture ?", a: "À l'aéroport d'Oran ou à notre agence : Rue Derbouz Draoua Houari, Hay Badr, Oran 31300, Algérie. Le retour se fait au même endroit." },
        { q: "Le kilométrage est-il limité ?", a: "Non, le kilométrage est illimité partout en Algérie." },
        { q: "Quel âge faut-il avoir pour louer ?", a: "Il faut avoir 35 ans minimum, c'est une exigence de nos assurances." },
        { q: "Quel est le prix d'une location de voiture à Oran ?", a: fromPrice ? `${fromPrice === toPrice ? `À partir de ${fromPrice} par jour` : `De ${fromPrice} à ${toPrice} par jour selon le modèle`}, kilométrage illimité compris et sans caution. Le prix exact de chaque voiture est affiché sur sa fiche.` : "Le prix dépend du modèle et de la durée ; il est affiché sur la fiche de chaque voiture." },
        { q: "Quelle est la durée minimum ?", a: `${c.min_days} jour${c.min_days > 1 ? 's' : ''}. Une journée de location = 24 heures.` },
        ...(condIsOrigin(c) ? [] : [{ q: "Quelles sont toutes les conditions de location ?", a: condLines(c).join(' ') }]),
      ]}
      carsTitle="Nos voitures à louer à Oran"
      cars={cars}
      guide={[
        { h: "Louer une voiture à Oran en 4 étapes", list: [
          "Choisissez votre voiture : le prix par jour est affiché sur chaque fiche.",
          "Faites votre demande en ligne ou par WhatsApp avec vos dates et votre numéro de vol.",
          "On vérifie la disponibilité et on vous confirme la réservation avec un lien de suivi.",
          "Récupérez la voiture à l'aéroport d'Oran ou à notre agence, et partez : kilométrage illimité.",
        ] },
      ]}
      related={[
        { href: `/cars?ville=${agencyId}`, label: "Nos voitures à Oran" },
        { href: `/conditions?ville=${agencyId}`, label: 'Conditions de location' },
        { href: '/reviews', label: 'Avis clients' },
      ].concat([{ href: '/location-voiture-oran', label: 'Location voiture Oran', keep: true }], others.map((a) => ({ href: `/location-voiture/${a.id}`, label: `Location voiture ${cityName(a, 'fr')}`, keep: true })))}
      ctaPrimary={{ href: `/reservation?ville=${agencyId}`, label: 'Réserver maintenant' }}
      ctaSecondary={{ wa: "Bonjour Fik Conciergerie, je veux louer une voiture à Oran. Pouvez-vous m'aider ?" }}
    />
  );
}

export async function getStaticPaths() { return { paths: [], fallback: 'blocking' }; }

export async function getStaticProps({ params }) {
  if (params.ville === ORAN) return { redirect: { destination: '/location-voiture-oran', permanent: false } };
  const rules = await getRules();
  if (!rules.agencies?.list.some((a) => a.id === params.ville)) return { notFound: true, revalidate: 60 };
  return { props: { ...(await seoCarsProps(12, params.ville)), agencyId: params.ville }, revalidate: 300 };
}
