// 02/01/2027, Kouider : « j'accepte la demande, mais tant qu'il ne paie pas l'acompte le véhicule n'est pas bloqué. »
// Une seule règle pour tout le site : acceptée sans acompte = on PEUT prendre la réservation ; acompte reçu = voiture bloquée pour lui.
import { paidOf } from './paid';
import { condFor } from './rules';

const OK = ['CONFIRMED', 'ACCEPTED'], day = (d) => String(d || '').slice(0, 10), todayDZ = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Algiers' });
export const HOLD_COLS = 'car_id, status, start_date, end_date, final_price, paid_amount, payment_status, rented_by';
/** Acceptée, mais l'acompte demandé n'est pas encore arrivé. (Pas d'acompte demandé, location déjà commencée, ou gérée par le propriétaire : rien à attendre.) */
export const awaitsDeposit = (b, rules, today = todayDZ()) => OK.includes(b?.status) && b.rented_by !== 'Houari' && paidOf(b) <= 0 && day(b.start_date) > today && condFor(rules, b.car_id).advance > 0;
/** La voiture est vraiment prise sur ces dates. */
export const isHeld = (b, rules, today) => b?.status === 'ACTIVE' || (OK.includes(b?.status) && !awaitsDeposit(b, rules, today));
/** Acompte en argent : prix par jour × jours d'acompte, jamais plus que le total. null = prix inconnu. */
export function depositOf(b, rules) {
  const ppd = Number(b?.client_price_per_day) || 0, adv = condFor(rules, b?.car_id).advance, total = Number(b?.final_price) || 0;
  return ppd > 0 && adv > 0 ? Math.min(total || Infinity, Math.round(ppd * adv)) : null;
}
/** Les autres locations de la même voiture sur ces dates : { held: acompte reçu, waiting: acceptées sans acompte }. */
export async function othersOn(admin, rules, { id, car_id, start_date, end_date }) {
  let q = admin.from('bookings').select(`id, client_name, ${HOLD_COLS}`).eq('car_id', car_id).in('status', [...OK, 'ACTIVE']).lte('start_date', day(end_date)).gte('end_date', day(start_date));
  if (id) q = q.neq('id', id);
  const { data, error } = await q;
  if (error) throw new Error(error.message);
  return { held: (data || []).filter((b) => isHeld(b, rules)), waiting: (data || []).filter((b) => awaitsDeposit(b, rules)) };
}
