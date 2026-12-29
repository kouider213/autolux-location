import { getRules } from './rules';
import { supabase } from './db';
import { typesFor } from './carTypes';
import { isCar } from './vehicleKinds';
import { ORAN, cityIdOf, visibleCars } from './agencies';

// Vraies voitures + prix pour les pages SEO (location Oran, aéroport) : Google lit des modèles et des prix réels.
export async function seoCarsProps(limit = 9, city = ORAN, match = null) {
  try {
    if (!supabase) return { cars: [], fromPrice: '', toPrice: '' };
    const rules = await getRules();
    const { data: all } = await supabase.from('cars').select('id, name, resale_price, currency, image_url, available, category, seats, fuel, transmission').order('resale_price');
    const cityCars = visibleCars(all, rules)?.filter((c) => cityIdOf(rules, c.id) === city);   // une page ville = les voitures de cette ville
    const data = (cityCars || []).filter(match || isCar);   // « de 25 à 55 €/jour » = des voitures, pas un jet-ski
    const types = typesFor((cityCars || []).filter((c) => c.available !== false)).map((t) => t.slug);
    const cars = (data || []).filter((c) => c.available !== false).slice(0, limit);
    const priced = (data || []).filter((c) => c.available !== false && Number(c.resale_price) > 0)
      .sort((x, y) => Number(x.resale_price) - Number(y.resale_price));
    const fmt = (c) => (c ? `${Number(c.resale_price).toLocaleString('fr-FR')} ${c.currency === 'EUR' ? '€' : 'DA'}` : '');
    return { rules, types, cars, fromPrice: fmt(priced[0]), toPrice: fmt(priced[priced.length - 1]) };
  } catch {
    return { cars: [], fromPrice: '', toPrice: '' };
  }
}
