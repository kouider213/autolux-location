// WhatsApp de confirmation : le même texte partout (bouton Telegram, admin du site, Dzaryx).
import { condFor, condLines, extraLines, ruleText } from './rules';
import { clientLang } from './format';
import { spaceLink } from './clientSpace';

const dm = d => d ? `${String(d).slice(8, 10)}/${String(d).slice(5, 7)}` : '?';
const SPACE = {
  fr: '📲 Votre espace réservation : ajoutez les dates à votre agenda, téléchargez votre bon et suivez tout ici 👇',
  en: '📲 Your booking space: add the dates to your calendar, download your voucher and follow everything here 👇',
  ar: '📲 صفحة الحجز تاعك: زيد التواريخ لليومية تاع التليفون، حمّل الوصل وتبّع كلش من هنا 👇',
  es: '📲 Su espacio de reserva: añada las fechas a su calendario, descargue su bono y sígalo todo aquí 👇',
};
/** 22/11 : WhatsApp de confirmation prêt après ✅ Accepter (acompte = 3 jours de location, déduit du total). */
function confirmText(b, price, cond) {
  const first = String(b.client_name || '').trim().split(/\s+/)[0] || '';
  const car = b.cars?.name || 'votre véhicule';
  const days = Math.max(1, Math.round((Date.parse(b.end_date) - Date.parse(b.start_date)) / 86_400_000));
  const cur = b.currency === 'DZD' ? 'DA' : '€';
  const acompte = b.client_price_per_day ? Math.min(price || Infinity, Math.round(Number(b.client_price_per_day) * cond.advance)) : null;
  const pickup = (/📍 Prise[^\n]*/.exec(b.notes || '') || [''])[0].replace(/^📍\s*/, '');
  if (clientLang(b) === 'es') return `Hola ${first}, buenas noticias: su reserva está confirmada ✅\n🚗 ${car}\n📅 Del ${dm(b.start_date)} al ${dm(b.end_date)} (${days} ${days > 1 ? 'días' : 'día'})\n💰 Total: ${price} ${cur}\nPara bloquear el vehículo se pide un anticipo de 3 días de alquiler${acompte ? ` (${acompte} ${cur})` : ''}, descontado del total. Le escribiremos para el contrato. ¡Hasta pronto en Orán!`;
  if (b.client_lang === 'en') return `Hello ${first}, good news: your booking is confirmed ✅\n🚗 ${car}\n📅 ${dm(b.start_date)} → ${dm(b.end_date)} (${days} days)\n💰 Total: ${price} ${cur}${pickup ? `\n📍 ${pickup.replace(/^Prise\s*:\s*/, 'Pick-up: ')}` : ''}\nTo secure the vehicle, a deposit of 3 rental days${acompte ? ` (${acompte} ${cur})` : ''} is requested, deducted from the total. We will get back to you for the contract. See you soon in Oran!`;
  if (b.client_lang === 'ar') return `السلام عليكم ${first}، خبر زين: الحجز تاعك مؤكد ✅\n🚗 ${car}\n📅 ${dm(b.start_date)} ← ${dm(b.end_date)} (${days} أيام)\n💰 المجموع: ${price} ${cur}${pickup ? `\n📍 ${pickup}` : ''}\nباش نحجزو لك السيارة نهائياً، نطلبو عربون تاع 3 أيام كراء${acompte ? ` (${acompte} ${cur})` : ''} يتنقص من المجموع. نرجعو لك من أجل العقد. نشوفوك قريب في وهران!`;
  return `Bonjour ${first}, bonne nouvelle : votre réservation est confirmée ✅\n🚗 ${car}\n📅 Du ${dm(b.start_date)} au ${dm(b.end_date)} (${days} jours)\n💰 Total : ${price} ${cur}${pickup ? `\n📍 ${pickup}` : ''}\nPour bloquer le véhicule, un acompte de 3 jours de location${acompte ? ` (${acompte} ${cur})` : ''} est demandé, déduit du total. Nous revenons vers vous pour le contrat. À très vite à Oran !`;
}
/** Même message, avec les conditions et la ville de la voiture ; caution et conditions en plus annoncées quand il y en a. */
export const confirmFor = (b, price, rules) => {
  const c = condFor(rules, b.car_id), l = clientLang(b), more = [...(c.deposit ? [condLines(c, l)[0]] : []), ...extraLines(c, l)];
  return ruleText(price > 0 ? confirmText(b, price, c) : confirmText(b, price, c).replace(/\n💰[^\n]*/, ''), rules, b.car_id) + (more.length ? `\n${more.map(x => `• ${x}`).join('\n')}` : '') + `\n\n${SPACE[l] || SPACE.fr}\n${spaceLink(b.id, l)}`;
};
