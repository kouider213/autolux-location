// WhatsApp de confirmation : le même texte partout (bouton Telegram, admin du site, Dzaryx).
import { condFor, condLines, extraLines, ruleText } from './rules';
import { clientLang } from './format';
import { spaceLink } from './clientSpace';
import { niceDate } from './date';

const SPACE = {
  fr: '📲 Votre espace réservation : ajoutez les dates à votre agenda, téléchargez votre bon et suivez tout ici 👇',
  en: '📲 Your booking space: add the dates to your calendar, download your voucher and follow everything here 👇',
  ar: '📲 صفحة الحجز تاعك: زيد التواريخ لليومية تاع التليفون، حمّل الوصل وتبّع كلش من هنا 👇',
  es: '📲 Su espacio de reserva: añada las fechas a su calendario, descargue su bono y sígalo todo aquí 👇',
};
/** 22/11 : WhatsApp de confirmation prêt après ✅ Accepter (acompte = 3 jours de location, déduit du total). */
function confirmText(b, price, cond) {
  const first = String(b.client_name || '').trim().split(/\s+/).map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(' ');
  const car = b.cars?.name || 'votre véhicule';
  const days = Math.max(1, Math.round((Date.parse(b.end_date) - Date.parse(b.start_date)) / 86_400_000));
  const cur = b.currency === 'DZD' ? 'DA' : '€';
  const acompte = b.client_price_per_day ? Math.min(price || Infinity, Math.round(Number(b.client_price_per_day) * cond.advance)) : null;
  const lg = clientLang(b) === 'es' ? 'es' : ['en', 'ar'].includes(b.client_lang) ? b.client_lang : 'fr', D = [niceDate(b.start_date, lg), niceDate(b.end_date, lg)];
  const pickup = (/📍 Prise[^\n]*/.exec(b.notes || '') || [''])[0].replace(/^📍\s*/, '');
  if (clientLang(b) === 'es') return `Hola ${first}, buenas noticias: su reserva está confirmada ✅\n\n🚗 ${car}\n📅 Del ${D[0]} al ${D[1]} (${days} ${days > 1 ? 'días' : 'día'})\n💰 Total: ${price} ${cur}\n\nPara bloquear el vehículo se pide un anticipo de 3 días de alquiler${acompte ? ` (${acompte} ${cur})` : ''}, descontado del total.\n\nLe escribiremos para el contrato. ¡Hasta pronto en Orán!`;
  if (b.client_lang === 'en') return `Hello ${first}, good news: your booking is confirmed ✅\n\n🚗 ${car}\n📅 From ${D[0]} to ${D[1]} (${days} days)\n💰 Total: ${price} ${cur}${pickup ? `\n📍 ${pickup.replace(/^Prise\s*:\s*/, 'Pick-up: ')}` : ''}\n\nTo secure the vehicle, a deposit of 3 rental days${acompte ? ` (${acompte} ${cur})` : ''} is requested, deducted from the total.\n\nWe will get back to you for the contract. See you soon in Oran!`;
  if (b.client_lang === 'ar') return `السلام عليكم ${first}، خبر زين: الحجز تاعك مؤكد ✅\n\n🚗 ${car}\n📅 من ${D[0]} إلى ${D[1]} (${days} أيام)\n💰 المجموع: ${price} ${cur}${pickup ? `\n📍 ${pickup}` : ''}\n\nباش نحجزو لك السيارة نهائياً، نطلبو عربون تاع 3 أيام كراء${acompte ? ` (${acompte} ${cur})` : ''} يتنقص من المجموع.\n\nنرجعو لك من أجل العقد. نشوفوك قريب في وهران!`;
  return `Bonjour ${first}, bonne nouvelle : votre réservation est confirmée ✅\n\n🚗 ${car}\n📅 Du ${D[0]} au ${D[1]} (${days} jours)\n💰 Total : ${price} ${cur}${pickup ? `\n📍 ${pickup}` : ''}\n\nPour bloquer le véhicule, un acompte de 3 jours de location${acompte ? ` (${acompte} ${cur})` : ''} est demandé, déduit du total.\n\nNous revenons vers vous pour le contrat. À très vite à Oran !`;
}
/** Même message, avec les conditions et la ville de la voiture ; caution et conditions en plus annoncées quand il y en a. */
export const confirmFor = (b, price, rules) => {
  const c = condFor(rules, b.car_id), l = clientLang(b), more = [...(c.deposit ? [condLines(c, l)[0]] : []), ...extraLines(c, l)];
  return ruleText(price > 0 ? confirmText(b, price, c) : confirmText(b, price, c).replace(/\n💰[^\n]*/, ''), rules, b.car_id) + (more.length ? `\n${more.map(x => `• ${x}`).join('\n')}` : '') + `\n\n${SPACE[l] || SPACE.fr}\n${spaceLink(b.id, l)}`;
};
