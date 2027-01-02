// WhatsApp de confirmation : le même texte partout (bouton Telegram, admin du site, Dzaryx).
import { condFor, condLines, extraLines, ruleText } from './rules';
import { clientLang } from './format';
import { spaceLink } from './clientSpace';
import { niceDate } from './date';
import { awaitsDeposit } from './hold';
import { paidOf } from './paid';

const TRACK = {
  fr: '📲 Suivez votre demande ici 👇', en: '📲 Follow your request here 👇', ar: '📲 تبّع الطلب تاعك من هنا 👇', es: '📲 Siga su solicitud aquí 👇',
};
const SPACE = {
  fr: '📲 Votre espace réservation : ajoutez les dates à votre agenda, téléchargez votre bon et suivez tout ici 👇',
  en: '📲 Your booking space: add the dates to your calendar, download your voucher and follow everything here 👇',
  ar: '📲 صفحة الحجز تاعك: زيد التواريخ لليومية تاع التليفون، حمّل الوصل وتبّع كلش من هنا 👇',
  es: '📲 Su espacio de reserva: añada las fechas a su calendario, descargue su bono y sígalo todo aquí 👇',
};
/** 22/11 : WhatsApp de confirmation prêt après ✅ Accepter (acompte = 3 jours de location, déduit du total). */
function confirmText(b, price, cond, wait) {
  const first = String(b.client_name || '').trim().split(/\s+/).map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(' ');
  const car = b.cars?.name || 'votre véhicule';
  const days = Math.max(1, Math.round((Date.parse(b.end_date) - Date.parse(b.start_date)) / 86_400_000));
  const cur = b.currency === 'DZD' ? 'DA' : '€';
  const acompte = b.client_price_per_day ? Math.min(price || Infinity, Math.round(Number(b.client_price_per_day) * cond.advance)) : null;
  const lg = clientLang(b) === 'es' ? 'es' : ['en', 'ar'].includes(b.client_lang) ? b.client_lang : 'fr', D = [niceDate(b.start_date, lg), niceDate(b.end_date, lg)];
  const pickup = (/📍 Prise[^\n]*/.exec(b.notes || '') || [''])[0].replace(/^📍\s*/, '');
  // 02/01/2027 : accepter ≠ bloquer. Sans acompte, on dit « nous pouvons prendre votre réservation » ; acompte reçu, « réservée à votre nom ».
  const car2 = `\n\n🚗 ${car}\n📅 `, dep = acompte ? ` (${acompte} ${cur})` : '', paid = paidOf(b), rest = Math.max(0, (price || 0) - paid), sum = `\n💰 `;
  if (lg === 'es') return wait
    ? `Hola ${first}, buenas noticias: podemos tomar su reserva ✅${car2}Del ${D[0]} al ${D[1]} (${days} ${days > 1 ? 'días' : 'día'})${sum}Total: ${price} ${cur}\n\nPor ahora el vehículo no está bloqueado. Quedará reservado a su nombre en cuanto recibamos el anticipo de 3 días de alquiler${dep}, descontado del total.\n\n¿Desea que le enviemos nuestros datos bancarios?`
    : `Hola ${first}, su reserva está confirmada ✅ El vehículo está reservado a su nombre.${car2}Del ${D[0]} al ${D[1]} (${days} ${days > 1 ? 'días' : 'día'})${sum}Total: ${price} ${cur}${paid > 0 ? `\nPago recibido: ${paid} ${cur}${rest > 0 ? `, pendiente al recoger las llaves: ${rest} ${cur}` : ''}` : ''}\n\nLe escribiremos para el contrato. ¡Hasta pronto en Orán!`;
  if (lg === 'en') { const pl = pickup ? `\n📍 ${pickup.replace(/^Prise\s*:\s*/, 'Pick-up: ')}` : ''; return wait
    ? `Hello ${first}, good news: we can take your booking ✅${car2}From ${D[0]} to ${D[1]} (${days} days)${sum}Total: ${price} ${cur}${pl}\n\nThe vehicle is not held yet. It will be reserved in your name as soon as we receive the deposit of 3 rental days${dep}, deducted from the total.\n\nWould you like us to send you our bank details?`
    : `Hello ${first}, your booking is confirmed ✅ The vehicle is reserved in your name.${car2}From ${D[0]} to ${D[1]} (${days} days)${sum}Total: ${price} ${cur}${paid > 0 ? `\nPayment received: ${paid} ${cur}${rest > 0 ? `, left to pay when you get the keys: ${rest} ${cur}` : ''}` : ''}${pl}\n\nWe will get back to you for the contract. See you soon in Oran!`; }
  if (lg === 'ar') return wait
    ? `السلام عليكم ${first}، خبر زين: نقدرو ناخدو الحجز تاعك ✅${car2}من ${D[0]} إلى ${D[1]} (${days} أيام)${sum}المجموع: ${price} ${cur}${pickup ? `\n📍 ${pickup}` : ''}\n\nالسيارة مازال ماشي محجوزة. تتحجز باسمك غير يوصلنا عربون تاع 3 أيام كراء${dep} يتنقص من المجموع.\n\nتحب نبعثولك المعلومات البنكية تاعنا؟`
    : `السلام عليكم ${first}، الحجز تاعك مؤكد ✅ السيارة محجوزة باسمك.${car2}من ${D[0]} إلى ${D[1]} (${days} أيام)${sum}المجموع: ${price} ${cur}${paid > 0 ? `\nوصلنا: ${paid} ${cur}${rest > 0 ? `، الباقي عند تسليم المفاتيح: ${rest} ${cur}` : ''}` : ''}${pickup ? `\n📍 ${pickup}` : ''}\n\nنرجعو لك من أجل العقد. نشوفوك قريب في وهران!`;
  return wait
    ? `Bonjour ${first}, bonne nouvelle : nous pouvons prendre votre réservation ✅${car2}Du ${D[0]} au ${D[1]} (${days} jours)${sum}Total : ${price} ${cur}${pickup ? `\n📍 ${pickup}` : ''}\n\nPour le moment, le véhicule n'est pas encore bloqué. Il sera réservé à votre nom dès réception de l'acompte de 3 jours de location${dep}, déduit du total.\n\nSouhaitez-vous que nous vous envoyions nos coordonnées bancaires ?`
    : `Bonjour ${first}, votre réservation est confirmée ✅ Le véhicule est réservé à votre nom.${car2}Du ${D[0]} au ${D[1]} (${days} jours)${sum}Total : ${price} ${cur}${paid > 0 ? `\nPaiement reçu : ${paid} ${cur}${rest > 0 ? `, reste à régler à la remise des clés : ${rest} ${cur}` : ''}` : ''}${pickup ? `\n📍 ${pickup}` : ''}\n\nNous revenons vers vous pour le contrat. À très vite à Oran !`;
}
/** Même message, avec les conditions et la ville de la voiture ; caution et conditions en plus annoncées quand il y en a. */
export const confirmFor = (b, price, rules) => {
  const c = condFor(rules, b.car_id), l = clientLang(b), more = [...(c.deposit ? [condLines(c, l)[0]] : []), ...extraLines(c, l)];
  const wait = awaitsDeposit({ ...b, status: 'CONFIRMED' }, rules), t = confirmText(b, price, c, wait);   // b peut encore être « en attente » : on écrit le message de l'accord
  return ruleText(price > 0 ? t : t.replace(/\n💰[^\n]*/, ''), rules, b.car_id) + (more.length ? `\n${more.map(x => `• ${x}`).join('\n')}` : '') + `\n\n${(wait ? TRACK : SPACE)[l] || SPACE.fr}\n${spaceLink(b.id, l)}`;
};
