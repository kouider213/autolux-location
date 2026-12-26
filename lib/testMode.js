// Mode test client (26/12) : Kouider simule une réservation avec un lien secret. Rien ne va dans la table bookings
// (ni chiffre d'affaires, ni voiture bloquée, ni agenda) : la fausse réservation vit dans app_kv, 24 h, puis s'efface.
const UUID = /^[0-9a-f]{8}-[0-9a-f-]{27}$/i;
const read = async (admin, key) => {
  const { data } = await admin.from('app_kv').select('value, expires_at').eq('key', key).maybeSingle();
  if (!data || (data.expires_at && Date.parse(data.expires_at) < Date.now())) return null;
  try { return JSON.parse(data.value); } catch { return null; }
};
/** Le code du lien est-il celui du test en cours ? (créé par Dzaryx, 24 h) */
export async function testOk(admin, token) {
  if (!admin || !/^[0-9a-f]{24}$/.test(String(token || ''))) return false;
  const s = await read(admin, 'site:test');
  return !!s && s.token === token && s.until > Date.now();
}
export const testBooking = async (admin, id) => (admin && UUID.test(String(id || '')) ? read(admin, `testbk:${id}`) : null);
export async function saveTestBooking(admin, b) {
  const { error } = await admin.from('app_kv').upsert({ key: `testbk:${b.id}`, value: JSON.stringify(b), expires_at: new Date(Date.now() + 86400000).toISOString(), updated_at: new Date().toISOString() });
  return !error;
}
