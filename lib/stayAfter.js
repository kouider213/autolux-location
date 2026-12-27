// Ce qui suit une demande ou une décision sur un bien à louer : e-mail au client, agenda FIK, Telegram. Rien ici ne bloque la réservation.
import { sendEmail, stayEmail } from './email';
import { buildNotif, notifyTelegram, waLink } from './telegramNotify';
import { STATUS_FR, lenTxt, noteEvent, stayLink, totalTxt } from './stayStore';
import { stayText } from './stayMsg';

const SITE = 'https://fikconciergerie.com';
const frD = (d) => `${d.slice(8, 10)}/${d.slice(5, 7)}/${d.slice(0, 4)}`;
export const waStay = (b, kind) => (waLink(b.phone) ? `${waLink(b.phone)}?text=${encodeURIComponent(stayText(b, kind))}` : null);
const mail = async (b, kind) => { if (!b.email) return false; const { subject, html } = stayEmail(b, kind, stayLink(b.id, b.lang)); return !!(await sendEmail(b.email, subject, html).catch(() => null))?.ok; };
const agenda = (method, body) => (!process.env.VERCEL ? Promise.resolve({}) : fetch(`${SITE}/api/calendar-event`, { method, headers: { 'Content-Type': 'application/json', 'x-internal-token': process.env.INTERNAL_API_TOKEN || '' }, body: JSON.stringify(body), signal: AbortSignal.timeout(9000) }).then((r) => r.json()).catch(() => ({})));

export async function afterRequest(b, property) {
  const [notif, emailed] = await Promise.all([
    notifyTelegram(buildNotif({ icon: '🏠', type: 'Demande de LOGEMENT', name: b.name, phone: b.phone, email: b.email, lang: b.lang,
      lines: [`🏡 ${b.title}`, property?.district ? `📍 ${property.district}` : '', `📅 ${frD(b.from)} → ${frD(b.to)} (${lenTxt(b, 'fr')})`, b.guests ? `👥 ${b.guests} personne${b.guests > 1 ? 's' : ''}` : '', `💰 ${totalTxt(b) || 'prix sur demande'}`, b.lang === 'es' ? '🗣️ Langue du client : espagnol' : '', b.notes ? `📝 ${b.notes}` : '', '🗓️ Dates libres au moment de la demande. Elles se bloquent quand tu acceptes.'] }),
    [[{ text: '✅ Accepter', data: `im:acc:${b.id}` }, { text: '❌ Refuser', data: `im:rej:${b.id}` }], [waLink(b.phone) ? { text: '💬 WhatsApp client', url: waLink(b.phone) } : null, { text: '🏠 Voir le bien', url: `${SITE}/immo/${b.property_id}?moi=1` }]]).catch(() => null),
    mail(b, 'received'),
  ]);
  return { notified: !!notif?.ok, emailed };
}
/** Après un accord, un refus ou une annulation. Renvoie ce qui a VRAIMENT été fait. */
export async function afterDecision(admin, b) {
  const out = { emailed: false, agenda: null };
  if (b.status === 'CONFIRMED') {
    const [m, c] = await Promise.all([mail(b, 'accept'), agenda('POST', { icon: '🏠', what: 'Logement', clientName: b.name, clientPhone: b.phone || '', carName: b.title, startDate: b.from, endDate: b.to, length: lenTxt(b, 'fr'), total: totalTxt(b), notes: b.notes || '' })]);
    out.emailed = m; out.agenda = !!c?.success;
    if (c?.eventId) {
      const now = await noteEvent(admin, b, c.eventId).catch(() => null);
      if (now && now.status !== 'CONFIRMED') await agenda('DELETE', { eventId: c.eventId });   // annulée pendant ce temps
    }
  } else if (b.status === 'REJECTED' || b.status === 'CANCELLED') {
    // annulée : le client avait un accord ou une demande → il est prévenu ; un simple blocage n'a pas de client
    const [m, c] = await Promise.all([mail(b, b.status === 'REJECTED' ? 'refuse' : 'cancel'), b.event_id ? agenda('DELETE', { eventId: b.event_id }) : null]);
    out.emailed = m; if (b.event_id) out.agenda = !!c?.success;
  }
  return out;
}
/** Une réservation vue par l'app et Dzaryx. */
export const adminView = (b) => ({ ...b, status_fr: STATUS_FR[b.status] || b.status, length: lenTxt(b, 'fr'), total_txt: totalTxt(b), link: b.status === 'BLOCKED' ? null : stayLink(b.id), wa: b.phone && b.status !== 'PENDING' ? waStay(b, b.status === 'CONFIRMED' ? 'accept' : 'refuse') : null });
