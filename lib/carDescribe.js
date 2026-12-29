// Description écrite toute seule quand la case est vide (même texte que Dzaryx : backend/src/integrations/car-describe.ts).
import { isCar, isWater, kindOf } from './vehicleKinds';
const INTRO = {
  citadine: 'Compacte, économique et facile à garer : idéale pour circuler dans Oran et ses environs.',
  berline: 'Confortable et bien équipée : parfaite pour les longs trajets comme pour la ville.',
  suv: "Position de conduite haute, espace et confort : à l'aise en ville comme sur les routes de l'Ouest algérien.",
  familiale: 'Spacieuse avec un grand coffre : pensée pour les familles, les bagages et les trajets à plusieurs.',
  premium: 'Élégante et soignée : pour un séjour ou un événement où chaque détail compte.',
  utilitaire: 'Pratique et robuste : pour transporter du monde ou du matériel sans souci.',
};
const FUN = {
  buggy: 'Pour une sortie pleine de sensations, à deux ou entre amis.',
  quad: 'Maniable et amusant : parfait pour une balade en plein air.',
  moto: 'Pratique et légère : pour circuler facilement et se garer partout.',
  jetski: 'Pour profiter de la mer et des sensations, en toute simplicité.',
  bateau: 'Pour une belle journée en mer, en famille ou entre amis.',
  autre: 'Un véhicule prêt à partir, simple à réserver.',
};
export function carDescription(c) {
  // 29/12 : jamais « climatisation » ni « boîte manuelle » sur un jet-ski
  if (!isCar(c)) {
    const f = String(c.fuel || '').toLowerCase(), b = String(c.transmission || '').toLowerCase();
    const l = [c.seats ? `${c.seats} place${c.seats > 1 ? 's' : ''}` : '', /[eé]lec/.test(f) ? '100 % électrique' : '', !isWater(c) && b.startsWith('auto') ? 'Boîte automatique' : '', 'Nettoyé et vérifié avant chaque location'].filter(Boolean);
    return [`${String(c.name).trim()} — ${FUN[kindOf(c.category)]}`, '', ...l.map((p) => `• ${p}`), '', 'Sans caution, lieu de départ et papiers demandés confirmés sur WhatsApp.'].join('\n');
  }
  const fuel = String(c.fuel || '').toLowerCase(), box = String(c.transmission || '').toLowerCase();
  const pts = [
    c.seats ? `${c.seats} places` : '',
    fuel.includes('diesel') ? 'Moteur diesel, très économique sur la route' : fuel.includes('hybr') ? 'Motorisation hybride, très sobre' : /[eé]lec/.test(fuel) ? '100 % électrique' : fuel ? 'Moteur essence' : '',
    box.startsWith('auto') ? 'Boîte automatique' : box ? 'Boîte manuelle' : '', 'Climatisation', 'Véhicule nettoyé et vérifié avant chaque location',
  ].filter(Boolean);
  return [`${String(c.name).trim()} — ${INTRO[String(c.category || '').toLowerCase()] || 'Fiable et confortable : une voiture simple et agréable pour tous vos déplacements.'}`, '', ...pts.map((p) => `• ${p}`), '', "Récupération et retour à l'aéroport d'Oran, sans caution, confirmation rapide sur WhatsApp."].join('\n');
}
