// Pages écrites dans une autre langue (vraie page servie en arabe / anglais, pas une traduction dans le navigateur).
// Une ligne = la même page dans chaque langue. Sert aux liens hreflang, au plan du site et au bouton de langue.
export const LANG_PAGES = [
  { fr: '/location-voiture-oran', ar: '/ar/kira-sayarat-wahran', en: '/en/car-rental-oran' },
  { fr: '/location-voiture-aeroport-oran', ar: '/ar/kira-sayarat-matar-wahran', en: '/en/car-rental-oran-airport' },
];
export const altsFor = (path) => LANG_PAGES.find((g) => Object.values(g).includes(path)) || null;
