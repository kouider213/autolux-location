// Aperçu quand on partage une page (WhatsApp, Facebook…) : [petit titre, grand titre, phrase]. Image : pages/api/share.js.
// Une page absente d'ici garde l'image générale /api/og. Pas d'arabe : le moteur d'image n'attache pas les lettres.
export const OG_PAGES = {
  '/cars': ['Location de voitures', 'Toutes nos voitures à Oran', 'Citadines, SUV, 9 places et mariage, avec le prix par jour'],
  '/reservation': ['Réservation en ligne', 'Réserver une voiture à Oran', 'Choisissez la voiture et les dates, on s’occupe du reste'],
  '/location-voiture-oran': ['Location de voitures', 'Louer une voiture à Oran', 'Remise à l’aéroport ou à l’agence'],
  '/location-voiture-aeroport-oran': ['Aéroport d’Oran', 'Votre voiture dès l’arrivée', 'Remise et retour à l’aéroport d’Oran'],
  '/location-voiture-ramadan-aid-oran': ['Ramadan et Aïd', 'Votre voiture à Oran pour les fêtes', 'Envoyez vos dates dès que vous avez votre billet'],
  '/importation-voiture-algerie': ['Importation', 'Importer votre voiture en Algérie', 'Recherche, achat à votre nom et transport jusqu’à Oran'],
  '/voiture-moins-de-3-ans-algerie': ['Importation', 'Voiture de moins de 3 ans', 'Les règles à vérifier avant de payer'],
  '/dedouanement-voiture-algerie': ['Importation', 'Calculez la douane', 'Essence, hybride ou électrique : estimez votre budget'],
  '/importation-voiture-europe-algerie': ['Importation', 'De l’Europe à l’Algérie', 'Coût, transport, douane et pièges à éviter'],
  '/quelle-voiture-importer-algerie': ['Importation', 'Quelle voiture importer ?', '10 modèles essence ou hybride, petit moteur'],
  '/voiture-ccr-algerie': ['Retour définitif', 'Votre voiture avec un CCR', 'Moins de 5 ans, sans droits de douane'],
  '/commande-vehicule': ['Importation', 'Commander votre véhicule', 'Dites-nous le modèle, on le cherche pour vous'],
  '/vente-voitures': ['Vente', 'Voitures à vendre à Oran', 'Les photos, les détails et les prix'],
  '/immo': ['Immobilier', 'Louer ou acheter à Oran', 'Les photos, les détails et les prix'],
  '/immobilier-oran': ['Immobilier', 'Louer ou acheter à Oran', 'Dites-nous ce que vous cherchez'],
  '/proprietaires': ['Propriétaires', 'Votre bien à Oran, géré', 'Annonce, voyageurs, clés, ménage et relevé chaque mois'],
  '/conciergerie-oran': ['Conciergerie', 'Tout Oran sous une clé', 'Voiture, logement, importation et séjour : une seule équipe'],
  '/packs': ['Packs séjour', 'Votre séjour à Oran, clé en main', 'Voiture et logement réunis'],
  '/investir': ['Investir', 'Investir à Oran', 'Parlons de votre projet'],
  '/faq': ['Questions fréquentes', 'Toutes les réponses avant de réserver', 'Caution, kilométrage, papiers et remise'],
  '/contact': ['Contact', 'Parlons de votre séjour à Oran', 'Par WhatsApp, téléphone ou e-mail'],
  '/reviews': ['Avis clients', 'Ce que disent nos clients', 'Fik Conciergerie, Oran'],
  '/conditions': ['Conditions', 'Nos conditions de location', 'Simples et écrites noir sur blanc'],
  '/en/car-rental-oran': ['Car rental', 'Rent a car in Oran', 'Pick-up at the airport or at our office'],
  '/en/car-rental-oran-airport': ['Oran airport', 'Your car as soon as you land', 'Pick-up and return at the airport'],
  '/location/7-9-places-oran': ['Location de voitures', '7 à 9 places à Oran', 'Pour voyager en famille'],
  '/location/suv-oran': ['Location de voitures', 'SUV à Oran', 'Avec le prix par jour'],
  '/location/voiture-automatique-oran': ['Location de voitures', 'Boîte automatique à Oran', 'Avec le prix par jour'],
  '/location/voiture-mariage-oran': ['Mariage', 'La voiture de votre mariage à Oran', 'Pour le plus beau jour'],
  '/location/voiture-pas-cher-oran': ['Location de voitures', 'Nos petits prix à Oran', 'Citadines simples et économiques'],
};
const V = 1;   // à augmenter si le dessin change : les adresses changent, donc les anciens aperçus ne restent pas
const BASE = 'https://fikconciergerie.com';
export const pageShare = (path) => (OG_PAGES[path] ? `${BASE}/api/share?p=${encodeURIComponent(path)}&v=${V}` : null);
// Le prix et la photo sont dans l'adresse : s'ils changent, l'aperçu aussi
export const carShare = (car, photo) => {
  const s = `${car.name}|${car.resale_price}|${car.currency}|${photo || ''}`; let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return `${BASE}/api/share?car=${car.id}&v=${V}${h.toString(36)}`;
};
