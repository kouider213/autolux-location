// 26/12 : une page par recherche réelle (« location 9 places Oran », « SUV Oran »…). Voitures et prix : la vraie base.
// Sans voiture correspondante : renvoi vers /cars et absente du plan du site.
import { isCar, kindOf } from './vehicleKinds';
const low = (s) => String(s || '').toLowerCase();
export const CAR_TYPES = [
  { slug: '7-9-places-oran', label: 'Location 7 et 9 places Oran', match: (c) => Number(c.seats) >= 7,
    title: 'Location voiture 7 et 9 places Oran', h1a: 'Location 7 et 9 places à Oran', h1b: 'pour toute la famille',
    desc: 'Louez un 7 ou 9 places à Oran pour voyager tous ensemble',
    intro: "Vous arrivez à plusieurs, avec les enfants et les bagages ? Prenez un seul véhicule au lieu de deux voitures. Sans caution, kilométrage illimité, remise possible à l'aéroport d'Oran.",
    bullets: ['7 ou 9 places selon le véhicule', 'Toute la famille dans la même voiture', 'Siège bébé offert sur demande'],
    guide: [
      { h: '7 ou 9 places : comment choisir ?', p: "Comptez les personnes, puis les valises. À 5 ou 6 avec des bagages, un 7 places est confortable. À partir de 7 personnes, prenez le 9 places. Quand toutes les places sont prises, il reste moins de place pour les valises : dites-nous combien vous en avez, on vous conseille le bon véhicule." },
      { h: 'Un seul véhicule ou deux voitures ?', p: "Avec un seul grand véhicule, vous payez une seule location et un seul plein, et personne ne se perd en route. C'est pratique pour les vacances en famille, un mariage ou une sortie vers la côte." },
    ],
    faq: [{ q: 'Peut-on avoir un siège bébé ?', a: 'Oui, le siège bébé est offert sur demande. Précisez l’âge de l’enfant dans votre demande.' }],
    wa: 'un véhicule 7 ou 9 places' },
  { slug: 'suv-oran', label: 'Location SUV Oran', match: (c) => low(c.category) === 'suv',
    title: 'Location SUV Oran', h1a: 'Location de SUV à Oran', h1b: 'sans caution',
    desc: 'Louez un SUV à Oran : Duster, Creta',
    intro: "Un SUV est plus haut, plus spacieux et à l'aise sur les longs trajets. Choisissez le vôtre à Oran, sans caution et avec kilométrage illimité.",
    bullets: ['Position de conduite haute et bonne visibilité', 'Grand coffre pour les bagages de la famille', "À l'aise en ville comme sur la route"],
    guide: [
      { h: 'Pourquoi choisir un SUV en Algérie ?', p: "La hauteur aide sur les dos-d'âne et les routes abîmées, et le coffre avale les valises d'une famille. C'est un bon choix si vous prévoyez de sortir d'Oran : corniche, Tlemcen, Mostaganem ou plus loin." },
      { h: 'Essence ou diesel ?', p: 'Pour rouler surtout en ville, l’essence convient très bien. Pour beaucoup de route, le diesel consomme moins. Le carburant de chaque voiture est indiqué sur sa fiche.' },
    ], faq: [], wa: 'un SUV' },
  { slug: 'voiture-automatique-oran', label: 'Voiture automatique Oran', match: (c) => /^auto/.test(low(c.transmission)) && !/mariage/.test(low(c.name)),
    title: 'Location voiture automatique Oran', h1a: 'Location de voiture automatique à Oran', h1b: 'sans caution',
    desc: 'Louez une voiture à boîte automatique à Oran',
    intro: "Vous conduisez une automatique toute l'année ? Gardez vos habitudes à Oran. Sans caution, kilométrage illimité, remise possible à l'aéroport.",
    bullets: ['Boîte automatique : pas d’embrayage dans les bouchons', 'Petites voitures faciles à garer en ville', 'Prix par jour affiché sur chaque fiche'],
    guide: [
      { h: 'Réservez l’automatique en avance', p: "La plupart des voitures à louer en Algérie sont manuelles. Si vous ne conduisez que des automatiques, faites votre demande dès que vous connaissez vos dates, surtout pour l'été et les fêtes." },
      { h: 'Permis limité à la boîte automatique', p: 'Certains permis européens ne permettent de conduire que des automatiques. Regardez le vôtre avant de choisir, et dites-le-nous dans votre demande.' },
    ], faq: [], wa: 'une voiture automatique' },
  { slug: 'voiture-mariage-oran', label: 'Voiture de mariage Oran', match: (c) => /mariage/.test(low(c.name)),
    title: 'Location voiture mariage Oran', h1a: 'Location de voiture de mariage à Oran', h1b: 'pour le grand jour',
    desc: 'Louez une voiture de mariage décorée à Oran',
    intro: "Une belle voiture décorée de fleurs pour le cortège et les photos. Donnez-nous la date de votre mariage, on vérifie et on revient vers vous.",
    bullets: ['Voiture premium à boîte automatique', 'Décoration florale pour la cérémonie', 'Échange simple par WhatsApp pour tout préparer'],
    guide: [
      { h: 'Quand réserver la voiture du mariage ?', p: "Le plus tôt possible : une seule voiture ne peut pas faire deux mariages le même jour, et l'été est la saison la plus demandée. Envoyez-nous la date dès que la salle est réservée." },
      { h: 'Ce qu’il faut nous dire', list: ['La date du mariage et l’heure du cortège.', 'Le lieu de départ et la salle.', 'Vos souhaits pour les fleurs et les couleurs.', 'Le nombre de voitures qu’il vous faut pour la famille.'] },
    ], faq: [], wa: 'une voiture pour un mariage' },
  { slug: 'voiture-pas-cher-oran', label: 'Voiture pas chère Oran', match: (c) => c.currency === 'EUR' && Number(c.resale_price) > 0 && Number(c.resale_price) <= 35,
    title: 'Location voiture pas cher Oran', h1a: 'Location de voiture pas chère à Oran', h1b: 'le prix affiché, sans surprise',
    desc: 'Les voitures les moins chères à louer à Oran',
    intro: "Nos petits prix à Oran : des voitures simples et économiques pour rouler en ville comme sur la route. Sans caution, kilométrage illimité.",
    bullets: ['Prix par jour affiché sur chaque fiche', 'Kilométrage illimité, sans supplément', 'Voitures économiques en carburant'],
    guide: [
      { h: 'Ce qui fait vraiment le prix d’une location', p: "Un petit prix par jour peut cacher une caution bloquée, des kilomètres comptés ou des frais ajoutés sur place. Comparez toujours le total. Chez nous, il n'y a pas de caution et le kilométrage est illimité." },
      { h: 'Comment payer moins cher', list: ['Choisissez une citadine si vous êtes deux ou trois.', 'Faites votre demande tôt, surtout pour juillet et août.', 'Décalez vos dates de quelques jours si vous le pouvez.'] },
    ], faq: [], wa: 'une voiture à petit prix' },
  // 29/12 : ces pages existent seulement quand un véhicule de ce genre est en ligne (sinon renvoi vers /cars, absentes du plan du site)
  { slug: 'buggy-quad-oran', kinds: ['buggy', 'quad'], label: 'Location buggy et quad Oran',
    title: 'Location buggy et quad Oran', h1a: 'Location de buggy et quad à Oran', h1b: 'pour vos sorties', desc: 'Louez un buggy ou un quad à Oran',
    intro: "Une sortie entre amis ou en famille ? Choisissez votre buggy ou votre quad et vos dates, on vérifie et on vous répond sur WhatsApp.",
    bullets: ['Prix par jour affiché sur chaque fiche', 'Véhicule vérifié avant chaque départ', 'Conditions de chaque véhicule écrites sur sa fiche'], wa: 'un buggy ou un quad' },
  { slug: 'jet-ski-bateau-oran', kinds: ['jetski', 'bateau'], label: 'Location jet-ski et bateau Oran',
    title: 'Location jet-ski et bateau Oran', h1a: 'Location de jet-ski et bateau à Oran', h1b: 'pour vos journées en mer', desc: 'Louez un jet-ski ou un bateau à Oran',
    intro: "Envie de profiter de la mer ? Choisissez votre jet-ski ou votre bateau et vos dates, on vérifie et on vous répond sur WhatsApp.",
    bullets: ['Prix par jour affiché sur chaque fiche', 'Matériel vérifié avant chaque sortie', 'Papiers demandés et lieu de départ confirmés avant la réservation'], wa: 'un jet-ski ou un bateau' },
  { slug: 'moto-scooter-oran', kinds: ['moto'], label: 'Location moto et scooter Oran',
    title: 'Location moto et scooter Oran', h1a: 'Location de moto et scooter à Oran', h1b: 'pour circuler facilement', desc: 'Louez une moto ou un scooter à Oran',
    intro: "Pour éviter les bouchons et vous garer partout. Choisissez votre deux-roues et vos dates, on vérifie et on vous répond sur WhatsApp.",
    bullets: ['Prix par jour affiché sur chaque fiche', 'Véhicule vérifié avant chaque départ', 'Conditions de chaque véhicule écrites sur sa fiche'], wa: 'une moto ou un scooter' },
].map((t) => (t.kinds ? { guide: [], faq: [], ...t, match: (c) => t.kinds.includes(kindOf(c.category)) } : { ...t, match: (c) => isCar(c) && t.match(c) }));   // un bateau de 9 places n'est pas une « voiture 9 places »
// Libellés traduits à la main : la traduction automatique donnait « الموقع SUV Oran » (« le site SUV Oran »)
const LABELS = {
  'buggy-quad-oran': { ar: 'كراء باغي وكواد في وهران', en: 'Buggy & quad rental in Oran' },
  'jet-ski-bateau-oran': { ar: 'كراء جت سكي وقارب في وهران', en: 'Jet ski & boat rental in Oran' },
  'moto-scooter-oran': { ar: 'كراء دراجة نارية وسكوتر في وهران', en: 'Motorbike & scooter rental in Oran' },
  '7-9-places-oran': { ar: 'سيارات 7 و9 مقاعد في وهران', en: '7 & 9-seater rental in Oran' },
  'suv-oran': { ar: 'كراء سيارة دفع رباعي في وهران', en: 'SUV rental in Oran' },
  'voiture-automatique-oran': { ar: 'سيارة أوتوماتيك في وهران', en: 'Automatic car in Oran' },
  'voiture-mariage-oran': { ar: 'سيارة أعراس في وهران', en: 'Wedding car in Oran' },
  'voiture-pas-cher-oran': { ar: 'سيارة بسعر اقتصادي في وهران', en: 'Cheap car rental in Oran' },
};
export const typeLabel = (t, lang) => LABELS[t.slug]?.[lang] || null;
export const typeHref = (t) => `/location/${t.slug}`;
export const typesFor = (cars) => CAR_TYPES.filter((t) => (cars || []).some(t.match));
