// Pages écrites dans une autre langue (vraie page servie en arabe / anglais, pas une traduction dans le navigateur).
// Une ligne = la même page dans chaque langue. Sert aux liens hreflang, au plan du site et au bouton de langue.
export const LANG_PAGES = [
  { fr: '/importation-voiture-algerie', ar: '/ar/istirad/sayara-ila-aljazair', en: '/en/import/car-to-algeria' },
  { fr: '/voiture-moins-de-3-ans-algerie', ar: '/ar/istirad/sayara-aqal-min-3-sanawat', en: '/en/import/cars-under-3-years' },
  { fr: '/dedouanement-voiture-algerie', ar: '/ar/istirad/jamarik-sayara-aljazair', en: '/en/import/algeria-car-customs' },
  { fr: '/importation-voiture-europe-algerie', ar: '/ar/istirad/sayara-min-urubba', en: '/en/import/car-from-europe-to-algeria' },
  { fr: '/quelle-voiture-importer-algerie', ar: '/ar/istirad/ay-sayara-nastawrid', en: '/en/import/which-car-to-import' },
  { fr: '/voiture-ccr-algerie', ar: '/ar/istirad/sayara-ccr-aljazair', en: '/en/import/ccr-car-algeria' },
  { fr: '/location-voiture-oran', ar: '/ar/kira-sayarat-wahran', en: '/en/car-rental-oran' },
  { fr: '/location-voiture-aeroport-oran', ar: '/ar/kira-sayarat-matar-wahran', en: '/en/car-rental-oran-airport' },
];
export const altsFor = (path) => LANG_PAGES.find((g) => Object.values(g).includes(path)) || null;
