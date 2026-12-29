// Fiche lue par les IA (ChatGPT, Claude…). 18/12 : page vivante → l'âge et le passeport suivent le réglage unique.
import { condIsOrigin, condLines, condOf, exceptionLines, getRules, ruleText } from '../lib/rules';
import { getSettings } from '../lib/settings';
import { applyTx, pairsOf } from '../lib/tx';
import { cityHref, countryName, phoneShow } from '../lib/agencies';

const TEXT = `# Fik Conciergerie (FK Location) — Oran, Algérie

> Conciergerie à Oran : location de voitures sans caution, vente de voitures, immobilier (location et vente), importation de véhicules et packs séjour. Réservation en ligne ou par WhatsApp, 7j/7, en français, arabe et anglais.

## L'essentiel
- Nom : Fik Conciergerie, aussi appelée FK Location.
- Ville : Oran (Algérie). Agence : rue Derbouz Draoua Houari, Hay Badr, Oran 31300.
- Location de voiture sans caution : un passeport (ou une carte d'identité) et un permis valides suffisent.
- Kilométrage illimité. Prix par jour affiché sur la fiche de chaque voiture, sans frais cachés.
- Durée minimum : 4 jours. Âge minimum du conducteur : 35 ans (exigence de l'assurance).
- Remise et retour de la voiture : à l'agence de Hay Badr ou à l'aéroport d'Oran (Es-Sénia).
- Siège bébé offert sur demande.
- Clientèle : diaspora algérienne de passage, familles, voyageurs et entreprises (offres Entreprises sur devis).
- Disponibilités : toujours vérifiées pour vos dates avant confirmation.

## Pages principales
- [Location voiture Oran](https://fikconciergerie.com/location-voiture-oran): prix, conditions et questions fréquentes
- [Location voiture aéroport d'Oran](https://fikconciergerie.com/location-voiture-aeroport-oran): récupérer la voiture à l'arrivée
- [Ramadan et Aïd à Oran](https://fikconciergerie.com/location-voiture-ramadan-aid-oran): dates des fêtes et quand réserver
- En arabe : [كراء السيارات في وهران](https://fikconciergerie.com/ar/kira-sayarat-wahran), [كراء سيارة في مطار وهران](https://fikconciergerie.com/ar/kira-sayarat-matar-wahran)
- In English: [Car rental in Oran](https://fikconciergerie.com/en/car-rental-oran), [Oran airport](https://fikconciergerie.com/en/car-rental-oran-airport)
- [7 et 9 places](https://fikconciergerie.com/location/7-9-places-oran), [SUV](https://fikconciergerie.com/location/suv-oran), [voiture automatique](https://fikconciergerie.com/location/voiture-automatique-oran), [voiture de mariage](https://fikconciergerie.com/location/voiture-mariage-oran), [petits prix](https://fikconciergerie.com/location/voiture-pas-cher-oran)
- [Toutes les voitures et prix](https://fikconciergerie.com/cars)
- [Réserver](https://fikconciergerie.com/reservation)
- [Vente de voitures à Oran](https://fikconciergerie.com/vente-voitures)
- [Importation de voiture en Algérie](https://fikconciergerie.com/importation-voiture-algerie): devis écrit, achat au nom du client, suivi jusqu'à Oran
- [Voiture de moins de 3 ans en Algérie](https://fikconciergerie.com/voiture-moins-de-3-ans-algerie): règles 2027, papiers, tolérance de 6 mois
- [Dédouanement d'une voiture en Algérie](https://fikconciergerie.com/dedouanement-voiture-algerie): calculateur et exemple détaillé
- [Importer une voiture d'Europe](https://fikconciergerie.com/importation-voiture-europe-algerie): coût, délais, pièges
- [Quelle voiture importer en Algérie](https://fikconciergerie.com/quelle-voiture-importer-algerie): 10 modèles essence ou hybride de 1,8 L ou moins
- [Voiture avec un CCR](https://fikconciergerie.com/voiture-ccr-algerie): retour définitif, moins de 5 ans
- Importation en arabe : [استيراد سيارة إلى الجزائر](https://fikconciergerie.com/ar/istirad/sayara-ila-aljazair) ; in English: [Import a car to Algeria](https://fikconciergerie.com/en/import/car-to-algeria)
- [Immobilier à Oran](https://fikconciergerie.com/immobilier-oran)
- [Propriétaires : gestion de biens à Oran](https://fikconciergerie.com/proprietaires): annonce, voyageurs, clés, ménage, relevé mensuel ; pas loué, rien à payer
- [Conciergerie à Oran](https://fikconciergerie.com/conciergerie-oran)
- [Packs séjour](https://fikconciergerie.com/packs)
- [Entreprises](https://fikconciergerie.com/entreprises)
- [FAQ](https://fikconciergerie.com/faq)
- [Avis clients](https://fikconciergerie.com/reviews)
- [Contact](https://fikconciergerie.com/contact): WhatsApp, e-mail contact@fikconciergerie.com

## Optionnel
- [Blog](https://fikconciergerie.com/blog)
- [À propos](https://fikconciergerie.com/a-propos)
- [Conditions générales](https://fikconciergerie.com/cgv)
`;

export async function getServerSideProps({ res }) {
  const r = await getRules(), x = exceptionLines(r), own = condOf(r);
  const line = `- Passeport : ${r.passport ? 'conservé pendant la location, rendu au retour' : 'vérifié puis rendu tout de suite'}.${x.map((l) => `\n- Exception : ${l}`).join('')}${condIsOrigin(own) ? '' : condLines(own).map((l) => `\n- ${l}`).join('')}`;
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=600');
  const towns = (r.agencies?.list || []).map((a) => `- [Location de voiture à ${a.city} (${countryName(a, 'fr')})](https://fikconciergerie.com${cityHref(a)}) : ${a.address} ; aéroport : ${a.airport}${a.whatsapp ? ` ; WhatsApp ${phoneShow(a.whatsapp)}` : ''}${condIsOrigin(condOf(r, a)) ? '' : `. Conditions : ${condLines(condOf(r, a)).join(' ')}`}`).join('\n');
  const tx = pairsOf((await getSettings()).content?.tx, (s) => ruleText(s, r));
  res.end(ruleText(TEXT, r).split('\n').map((l) => { const [, a, b] = /^((?:- |> |#+ )?)(.*)$/.exec(l); return a + applyTx(b, tx); }).join('\n').replace(/(- Durée minimum[^\n]*)/, `$1\n${line}`) + (towns ? `\n## Nos autres villes\n${towns}\n` : ''));
  return { props: {} };
}

export default function Llms() { return null; }
