// 29/12 (Kouider : « le jour où je veux rajouter un buggy, un jet-ski, un bateau ou autre en location, que ce soit possible et parfait »).
// Le genre d'un véhicule vient de sa catégorie. Même logique côté Dzaryx : backend/src/integrations/vehicle-kinds.ts (garder les deux d'accord).
const flat = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
export function kindOf(category) {
  const c = flat(category);
  if (/jet.?ski|scooter des mers/.test(c)) return 'jetski';
  if (/bateau|boat|yacht|zodiac|rigide|voilier/.test(c)) return 'bateau';
  if (/buggy|ssv/.test(c)) return 'buggy';
  if (/quad|atv/.test(c)) return 'quad';
  if (/moto|scooter/.test(c)) return 'moto';
  if (/^autre|velo|trottinette|remorque|caravane/.test(c)) return 'autre';
  return 'car';
}
export const isCar = (c) => kindOf(c?.category) === 'car';
export const isWater = (c) => ['jetski', 'bateau'].includes(kindOf(c?.category));
/** Ce qui n'a pas de sens pour ce véhicule n'est jamais affiché (boîte de vitesses d'un jet-ski, siège bébé sur un quad…). */
export const hasGearbox = (c) => !isWater(c) && !!c?.transmission && (isCar(c) || kindOf(c.category) !== 'autre');
export const CATEGORIES = ['citadine', 'berline', 'SUV', 'familiale', 'utilitaire', 'premium', 'buggy', 'quad', 'moto', 'jet-ski', 'bateau', 'autre'];
/** Catégories vraiment présentes, dans l'ordre connu, puis celles écrites autrement. « suv » et « SUV » = la même. */
export const categoriesOf = (cars) => {
  const seen = new Map(); for (const c of cars || []) if (c.category && !seen.has(flat(c.category))) seen.set(flat(c.category), c.category);
  const known = CATEGORIES.filter((x) => seen.has(flat(x)));
  return [...known, ...[...seen].filter(([k]) => !CATEGORIES.some((x) => flat(x) === k)).map(([, v]) => v)];
};
export const sameCategory = (a, b) => flat(a) === flat(b);
