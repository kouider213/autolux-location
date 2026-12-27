import { goodRate } from './priceBoth';

export async function readPriceBoth(admin) {
  const [fx, on] = await Promise.all([admin.from('app_kv').select('value').eq('key', 'fx:square').maybeSingle(), admin.from('app_kv').select('key').like('key', 'price:both:%').limit(1000)]);
  if (fx.error || on.error) throw fx.error || on.error;
  let r = null; try { r = JSON.parse(fx.data?.value); } catch { /* pas encore de taux */ }
  const rate = goodRate(r);
  return { rate, ids: rate ? (on.data || []).map((x) => x.key.slice(11)) : [] };
}
