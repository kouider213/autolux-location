// Messages au client pour un bien à louer (WhatsApp prêt à envoyer, e-mail), dans sa langue. Jamais la vraie raison d'un refus.
import { niceDate } from './date';
import { lengthTxt } from './stay';
import { money } from './listing';

const L = (o, lang) => o[lang] || o.fr;
const link = (b) => `https://fikconciergerie.com/suivi-sejour/${b.id}${b.lang && b.lang !== 'fr' ? `?lang=${b.lang}` : ''}`;
export function stayText(b, kind) {
  const l = b.lang || 'fr', n = String(b.name || '').trim().split(/\s+/)[0] || '', from = niceDate(b.from, l), to = niceDate(b.to, l), len = lengthTxt(b.n, b.unit, l), tot = b.total ? money(b.total, b.currency) : '';
  if (kind === 'accept') return L({
    fr: `Bonjour ${n}, votre réservation est confirmée ✅\n\n🏠 ${b.title}\n📅 Arrivée : ${from}\n📅 Départ : ${to}\n🕒 ${len}${tot ? `\n💰 ${tot}` : ''}\n\nTout est ici : ${link(b)}\n\nÀ quelle heure pensez-vous arriver ?\nFik Conciergerie`,
    en: `Hello ${n}, your booking is confirmed ✅\n\n🏠 ${b.title}\n📅 Arrival: ${from}\n📅 Departure: ${to}\n🕒 ${len}${tot ? `\n💰 ${tot}` : ''}\n\nEverything is here: ${link(b)}\n\nWhat time do you expect to arrive?\nFik Conciergerie`,
    ar: `السلام عليكم ${n}، تم تأكيد حجزكم ✅\n\n🏠 ${b.title}\n📅 الوصول: ${from}\n📅 المغادرة: ${to}\n🕒 ${len}${tot ? `\n💰 ${tot}` : ''}\n\nكل التفاصيل هنا: ${link(b)}\n\nفي أي ساعة تتوقعون الوصول؟\nFik Conciergerie`,
    es: `Hola ${n}, su reserva está confirmada ✅\n\n🏠 ${b.title}\n📅 Llegada: ${from}\n📅 Salida: ${to}\n🕒 ${len}${tot ? `\n💰 ${tot}` : ''}\n\nTodo está aquí: ${link(b)}\n\n¿A qué hora piensa llegar?\nFik Conciergerie`,
  }, l);
  return L({
    fr: `Bonjour ${n}, merci beaucoup pour votre demande chez Fik Conciergerie (${b.title}, du ${from} au ${to}). Malheureusement, ce logement n'est pas libre à ces dates et nous en sommes désolés. Nous pouvons vous proposer un autre logement ou d'autres dates : qu'est-ce qui vous arrangerait ?`,
    en: `Hello ${n}, thank you very much for your request with Fik Conciergerie (${b.title}, ${from} to ${to}). Unfortunately this place is not free on these dates and we are sorry. We can offer you another place or other dates: what would suit you?`,
    ar: `السلام عليكم ${n}، شكراً جزيلاً على طلبكم عند Fik Conciergerie (${b.title}، من ${from} إلى ${to}). للأسف هذا السكن غير متاح في هذه التواريخ ونعتذر منكم. يمكننا أن نقترح عليكم سكناً آخر أو تواريخ أخرى: ما الذي يناسبكم؟`,
    es: `Hola ${n}, muchas gracias por su solicitud en Fik Conciergerie (${b.title}, del ${from} al ${to}). Lamentablemente este alojamiento no está libre en esas fechas y lo sentimos. Podemos proponerle otro alojamiento u otras fechas: ¿qué le vendría bien?`,
  }, l);
}
