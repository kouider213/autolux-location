import SeoLanding from '../components/SeoLanding';

// Règles d'importation : repères vérifiés le 26/12/2026 (décret 23-74, communiqué Commerce/Douanes). À relire si la loi change.
const GUIDE = [
  { h: "Les papiers à préparer", p: "Pièce d'identité, certificat de résidence en Algérie, facture ou contrat de vente, carte grise étrangère et document de bon état du véhicule de moins de 3 mois. Nous vérifions la liste exacte avec le transitaire avant l'achat." },
  { h: "Depuis l'Europe ou depuis la Chine", p: "L'Europe est plus proche : transport court et carte grise facile à vérifier. La Chine demande un exportateur autorisé et un transport plus long. Nous comparons les deux pour votre budget avant de choisir." },
  { h: "Les règles peuvent changer", p: "Les conditions et les taxes sont fixées par l'administration algérienne. Nous les revérifions pour chaque dossier avant tout paiement." },
];

export default function ImportationVoitureAlgerie() {
  return (
    <SeoLanding
      slug="importation-voiture-algerie"
      metaTitle="Importation de voiture en Algérie — recherche, achat, dédouanement | Fik Conciergerie"
      metaDesc="Importez la voiture de vos rêves en Algérie. Fik Conciergerie la recherche, organise l'achat à votre nom et l'acheminement jusqu'à Oran. Suivi A→Z avec votre numéro de commande."
      breadcrumbName="Importation voiture Algérie"
      serviceType="Service"
      guide={GUIDE}
      h1a="Importation de véhicule en Algérie" h1b="de A à Z"
      intro="Vous voulez une voiture précise, introuvable ou trop chère en Algérie ? On la recherche en Europe ou en Chine, on organise l'achat à votre nom et on vous accompagne jusqu'à Oran. Vous suivez chaque étape — recherche, achat, transport, dédouanement, livraison — avec votre numéro de commande."
      bullets={[
        "Recherche du véhicule selon votre budget et vos critères",
        "Chiffrage écrit avant de commencer : voiture, transport, douane, notre service",
        "Vérification du véhicule et des papiers avant l'achat",
        "Transport maritime et dédouanement organisés avec un transitaire",
        "Suivi en temps réel avec un numéro de commande",
        "Photos et infos du véhicule dès qu'il est trouvé",
        "Accompagnement complet jusqu'à la remise des clés",
      ]}
      why={[
        { h: "Un seul interlocuteur, du début à la fin", p: "Pas besoin de courir après un mandataire. On s'occupe de tout : recherche, achat, transport, douane, livraison. Vous suivez l'avancement en ligne." },
        { h: "Transparence totale", p: "Chaque étape est tracée dans votre espace de suivi, avec photos et informations réelles du véhicule. Vous savez toujours où en est votre commande." },
      ]}
      faq={[
        { q: "Qui peut importer une voiture de moins de 3 ans ?", a: "Un particulier qui réside en Algérie, une fois tous les 3 ans, pour lui-même. La voiture est achetée et déclarée à votre nom : une société ne peut pas l'importer à votre place. Nous vous accompagnons à chaque étape." },
        { q: "Quels véhicules sont acceptés ?", a: "Une voiture essence, hybride ou électrique. Le diesel n'est pas accepté pour les moins de 3 ans. Les 3 ans se comptent de la première immatriculation jusqu'à la déclaration en douane : mieux vaut garder plusieurs mois de marge pour le transport." },
        { q: "Combien coûte la douane ?", a: "Cela dépend surtout du moteur. L'électrique et les petites cylindrées, jusqu'à 1,8 litre, sont beaucoup moins taxées que les gros moteurs. La douane peut retenir sa propre valeur du véhicule. Nous préparons un chiffrage écrit pour votre voiture avant que vous vous engagiez." },
        { q: "Et si je vis à l'étranger et que je rentre définitivement ?", a: "Un autre régime existe, le changement de résidence (CCR), avec ses propres conditions. Dites-nous votre situation sur WhatsApp : on vous indique ce qui s'applique." },
        { q: "Puis-je revendre la voiture tout de suite ?", a: "La revente est encadrée pendant 36 mois après le dédouanement, sauf à rembourser une partie de l'avantage fiscal. Gardez-le en tête avant de choisir." },
        { q: "Combien de temps prend une importation ?", a: "Cela dépend du véhicule et du transport. On vous donne une estimation à chaque étape, suivie en temps réel." },
        { q: "Comment suivre ma commande ?", a: "À la demande, vous recevez un numéro de commande (IMP-XXXXX) et un lien de suivi qui se met à jour à chaque étape." },
        { q: "Comment lancer une demande ?", a: "Remplissez le formulaire de commande de véhicule. Notre équipe étudie votre demande et revient vers vous rapidement." },
      ]}
      ctaTitle="Votre véhicule, importé pour vous"
      ctaText="Décrivez le modèle voulu sur WhatsApp, réponse 7j/7. Suivi de A à Z jusqu’à Oran."
      ctaPrimary={{ href: "/commande-vehicule", label: "Lancer ma demande d'importation" }}
      ctaSecondary={{ wa: "Bonjour, je souhaite importer un véhicule en Algérie. Pouvez-vous m'aider ?" }}
    />
  );
}
