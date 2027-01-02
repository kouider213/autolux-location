// 13/11 : boutons du bot « Fik Conciergerie Notifs » (Kouider : « on peut le connecter à Dzaryx ? »).
// Telegram appelle cette route quand il appuie sur ✅ Accepter / ❌ Refuser (réservation) ou ✅ Publier / 🗑️ Supprimer (avis).
// Sécurité : en-tête secret posé au setWebhook (dérivé de INTERNAL_API_TOKEN) + seul SON chat Telegram est obéi.
import { selfHeaders, selfUrl } from '../../lib/lookup';
import crypto from 'crypto';
import { supabaseAdmin } from '../../lib/supabase';
import { getRules } from '../../lib/rules';
import { confirmFor } from '../../lib/confirmMsg';
import { awaitsDeposit, depositOf, othersOn } from '../../lib/hold';
import { clientLang } from '../../lib/format';
import { tgCall, TG_CHAT, waLink } from '../../lib/telegramNotify';
import { STATUS_FR, decideStay } from '../../lib/stayStore';
import { afterDecision, waStay } from '../../lib/stayAfter';

const SITE = 'https://fikconciergerie.com';
export const hookSecret = () => crypto.createHash('sha256').update(`tg-notif|${process.env.INTERNAL_API_TOKEN || ''}`).digest('hex').slice(0, 48);
const internal = () => ({ 'Content-Type': 'application/json', 'x-internal-token': process.env.INTERNAL_API_TOKEN || '' });
const dm = d => d ? `${String(d).slice(8, 10)}/${String(d).slice(5, 7)}` : '?';
/** Messages WhatsApp polis après un refus (langue du formulaire). 22/11 Kouider : 2 choix —
 *  « autre » = ce véhicule n'est pas dispo, on propose un autre véhicule ; « complet » = complets à ces dates, ravis pour d'autres dates.
 *  Jamais la vraie raison (durée trop courte), jamais la Belgique. */
function sorryText(b, kind) {
  const first = String(b.client_name || '').trim().split(/\s+/)[0] || '';
  const car = b.cars?.name || '';
  const en = b.client_lang === 'en', ar = b.client_lang === 'ar';
  const when = en ? ` (${car ? `${car}, ` : ''}${dm(b.start_date)} → ${dm(b.end_date)})` : ar ? ` (${car ? `${car}، ` : ''}${dm(b.start_date)} ← ${dm(b.end_date)})` : ` (${car ? `${car}, ` : ''}du ${dm(b.start_date)} au ${dm(b.end_date)})`;
  if (clientLang(b) === 'es') {
    const w = ` (${car ? `${car}, ` : ''}del ${dm(b.start_date)} al ${dm(b.end_date)})`;
    return kind === 'complet' ? `Hola ${first}, muchas gracias por su solicitud de reserva en FIK Conciergerie${w}. Lamentablemente estamos completos en esas fechas y lo sentimos mucho. Estaremos encantados de recibirle en otras fechas: díganos cuáles le convienen. ¡Que tenga un buen día!`
      : `Hola ${first}, muchas gracias por su solicitud de reserva en FIK Conciergerie${w}. Lamentablemente este vehículo no está disponible en esas fechas y lo sentimos mucho. Podemos proponerle otro vehículo para las mismas fechas: ¿quiere que le enviemos los modelos? ¡Que tenga un buen día!`;
  }
  if (kind === 'complet') {
    if (en) return `Hello ${first}, thank you very much for your booking request with FIK Conciergerie${when}. Unfortunately, we are fully booked on these dates and we are truly sorry. We would be delighted to welcome you on other dates if you wish: just tell us which dates suit you. Have a nice day!`;
    if (ar) return `السلام عليكم ${first}، شكراً جزيلاً على طلب الحجز عند FIK Conciergerie${when}. للأسف كل سياراتنا محجوزة في هذه التواريخ، ونعتذر منك. يسعدنا أن نستقبلك في تواريخ أخرى إذا أردت: قل لنا فقط التواريخ التي تناسبك. يومك سعيد!`;
    return `Bonjour ${first}, merci beaucoup pour votre demande de réservation chez FIK Conciergerie${when}. Malheureusement, nous sommes complets à ces dates, nous en sommes vraiment désolés. Nous serions ravis de vous accueillir à d'autres dates si vous le souhaitez : dites-nous simplement lesquelles vous arrangent. Belle journée à vous !`;
  }
  if (en) return `Hello ${first}, thank you very much for your booking request with FIK Conciergerie${when}. Unfortunately, this vehicle is not available on these dates and we are truly sorry. We can offer you another vehicle for the same dates: would you like us to send you the available models? Have a nice day!`;
  if (ar) return `السلام عليكم ${first}، شكراً جزيلاً على طلب الحجز عند FIK Conciergerie${when}. للأسف هذه السيارة غير متوفرة في هذه التواريخ، ونعتذر منك. نقدر نقترحو عليك سيارة أخرى في نفس التواريخ: تحب نبعثولك السيارات المتوفرة؟ يومك سعيد!`;
  return `Bonjour ${first}, merci beaucoup pour votre demande de réservation chez FIK Conciergerie${when}. Malheureusement, ce véhicule n'est pas disponible à ces dates, nous en sommes vraiment désolés. Nous pouvons vous proposer un autre véhicule pour les mêmes dates : souhaitez-vous que je vous envoie les modèles disponibles ? Belle journée à vous !`;
}
const hhmm = () => new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Brussels' });

async function done(cq, line, keepUrls = true, waUrls = null, extra = []) {   // extra = boutons qui restent à faire (« acompte reçu »)
  const msg = cq.message;
  let urls = keepUrls ? (msg.reply_markup?.inline_keyboard || []).map(r => r.filter(b => b.url)).filter(r => r.length) : [];
  // 22/11 : après un refus, « 💬 WhatsApp client » ouvre WhatsApp avec le message poli « véhicule indisponible » déjà écrit
  if (waUrls?.confirm) urls = urls.map(r => r.map(b => /wa\.me\//.test(b.url) ? { text: '💬 WhatsApp : message prêt', url: waUrls.confirm } : b));
  else if (waUrls) urls = [[{ text: '🚗 « Autre véhicule »', url: waUrls.autre }, { text: '📅 « Complet, autres dates »', url: waUrls.complet }], ...urls.map(r => r.filter(b => !/wa\.me\//.test(b.url))).filter(r => r.length)];
  urls = [...extra, ...urls];
  await tgCall('editMessageText', { chat_id: msg.chat.id, message_id: msg.message_id, text: `${msg.text}\n\n${line}`, disable_web_page_preview: true, ...(urls.length ? { reply_markup: { inline_keyboard: urls } } : {}) });
}

const depBtn = (id, dep, cur) => ({ text: `💶 Acompte reçu (${dep} ${cur})`, callback_data: `bk:dep:${id}` });
/** 02/01/2027 : « 💶 Acompte reçu » → on redemande (un appui par erreur bloquerait la voiture), puis l'acompte est noté et la voiture bloquée. */
async function deposit(req, res, admin, cq, b, act) {
  const ok = () => res.status(200).json({ ok: true }), say = (text, show_alert = false) => tgCall('answerCallbackQuery', { callback_query_id: cq.id, text: text.slice(0, 190), show_alert });
  const rules = await getRules(admin), dep = depositOf(b, rules), cur = b.currency === 'DZD' ? 'DA' : '€', msg = cq.message;
  const urls = (msg.reply_markup?.inline_keyboard || []).map((r) => r.filter((x) => x.url)).filter((r) => r.length);
  const keys = (rows) => tgCall('editMessageReplyMarkup', { chat_id: msg.chat.id, message_id: msg.message_id, reply_markup: { inline_keyboard: [...rows, ...urls] } });
  if (!awaitsDeposit(b, rules) || !dep) { await say(Number(b.paid_amount) > 0 ? `Déjà noté : ${b.paid_amount} ${cur} reçus` : 'Cette réservation n’attend plus d’acompte', true); await keys([]); return ok(); }
  if (act === 'dno') { await say('Rien n’est changé'); await keys([[depBtn(b.id, dep, cur)]]); return ok(); }
  const { held, waiting } = await othersOn(admin, rules, b);
  if (held.length) { await say(`⚠️ La voiture est déjà bloquée pour ${held[0].client_name} sur ces dates. Rien n’est noté : propose une autre voiture.`, true); return ok(); }
  if (act === 'dep') { await say(`Tu as bien reçu ${dep} ${cur} ?`); await keys([[{ text: `✅ Oui, ${dep} ${cur} reçus`, callback_data: `bk:dok:${b.id}` }, { text: '↩️ Non', callback_data: `bk:dno:${b.id}` }]]); return ok(); }
  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Algiers' }), full = dep >= Number(b.final_price || 0), pay = { paid_amount: dep, payment_status: full ? 'PAID' : 'PARTIAL', acompte_amount: dep, acompte_date: today, last_payment_date: today };
  // paid_amount encore à zéro dans la condition : deux appuis rapides ne comptent jamais deux fois
  const { data: saved, error } = await admin.from('bookings').update(pay).eq('id', b.id).or('paid_amount.is.null,paid_amount.eq.0').select('id');
  if (error) throw error;
  if (!saved?.length) { await say('Déjà noté'); await keys([]); return ok(); }
  const { error: logKo } = await admin.from('payment_logs').insert({ booking_id: b.id, amount: dep, payment_date: today, payment_method: 'virement', note: '[acompte] bouton Telegram' });
  if (logKo) console.error('[acompte] mouvement pas noté', logKo.message);
  const told = fetch(`${selfUrl(req)}/api/notify-dzaryx`, { method: 'POST', headers: selfHeaders(), body: JSON.stringify({ type: 'booking_status', data: { id: b.id, status: 'DEPOSIT_PAID', car_name: b.cars?.name, client_name: b.client_name, via: 'bouton Telegram' } }), signal: AbortSignal.timeout(6000) }).catch(() => {});
  await say('✅ Acompte noté, voiture bloquée');
  const wa = waLink(b.client_phone), rest = Math.max(0, Number(b.final_price || 0) - dep);
  await done(cq, `🔒 VOITURE BLOQUÉE à ${hhmm()} : acompte de ${dep} ${cur} reçu${rest ? `, reste ${rest} ${cur} à la remise des clés` : ''}.${waiting.length ? `\n⚠️ ${waiting.map((x) => x.client_name).join(', ')} ${waiting.length > 1 ? 'étaient acceptés' : 'était accepté'} sur la même voiture sans acompte : propose-lui un autre véhicule.` : ''}${wa ? ' WhatsApp de confirmation prêt : appuie 👇' : ''}`, true, wa ? { confirm: `${wa}?text=${encodeURIComponent(confirmFor({ ...b, ...pay }, Math.round(Number(b.final_price || 0)), rules))}` } : null);
  await told;
  return ok();
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end();
  if (!process.env.INTERNAL_API_TOKEN || req.headers['x-telegram-bot-api-secret-token'] !== hookSecret()) return res.status(401).end();
  const cq = req.body?.callback_query;
  // 26/11 : Dzaryx de SECOURS — un message écrit au bot part au cerveau de Dzaryx (Railway), qui répond par ce même bot.
  // Marche même quand le serveur Telegram de Dzaryx (VPS) est en panne. Texte seulement ; seul SON chat est obéi.
  if (!cq) {
    const m = req.body?.message;
    if (m && String(m.chat?.id) === String(TG_CHAT)) {
      const text = String(m.text || m.caption || '').trim();
      if (!text) { await tgCall('sendMessage', { chat_id: m.chat.id, text: 'Ici je lis seulement le texte (Dzaryx de secours). Écris ta demande.' }); return res.status(200).json({ ok: true }); }
      const r = await fetch('https://ibrahim-backend-production.up.railway.app/api/jarvis/backup-chat', { method: 'POST', headers: internal(), body: JSON.stringify({ text }), signal: AbortSignal.timeout(8000) }).catch(() => null);
      if (r && r.ok) await tgCall('sendChatAction', { chat_id: m.chat.id, action: 'typing' });
      else await tgCall('sendMessage', { chat_id: m.chat.id, text: '❌ Dzaryx est injoignable pour le moment. Réessaie dans quelques minutes.' });
    }
    return res.status(200).json({ ok: true });
  }
  if (String(cq.message?.chat?.id) !== String(TG_CHAT)) { await tgCall('answerCallbackQuery', { callback_query_id: cq.id, text: 'Non autorisé' }); return res.status(200).json({ ok: true }); }
  const [kind, act, id] = String(cq.data || '').split(':');
  const admin = supabaseAdmin();
  try {
    if (kind === 'bk') {
      const { data: b } = await admin.from('bookings').select('id, car_id, status, client_name, client_phone, client_lang, start_date, end_date, nb_days, final_price, client_price_per_day, currency, notes, paid_amount, payment_status, rented_by, cars(name)').eq('id', id).single();
      if (!b) { await tgCall('answerCallbackQuery', { callback_query_id: cq.id, text: 'Réservation introuvable' }); return res.status(200).json({ ok: true }); }
      if (['dep', 'dno', 'dok'].includes(act)) return deposit(req, res, admin, cq, b, act);
      if (b.status !== 'PENDING') { await tgCall('answerCallbackQuery', { callback_query_id: cq.id, text: `Déjà traitée (${b.status})` }); await done(cq, `ℹ️ Déjà traitée : ${b.status}`); return res.status(200).json({ ok: true }); }
      const accept = act === 'acc';
      const r = await fetch(`${SITE}/api/update-booking-status`, { method: 'POST', headers: internal(), body: JSON.stringify({ bookingId: id, status: accept ? 'ACCEPTED' : 'REJECTED' }) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) { await tgCall('answerCallbackQuery', { callback_query_id: cq.id, text: `Erreur : ${d.error || r.status}`, show_alert: true }); return res.status(200).json({ ok: true }); }
      let cal = '';
      const rules = await getRules(admin), dep = accept && awaitsDeposit({ ...b, status: 'CONFIRMED' }, rules) ? depositOf(b, rules) || 0 : null, cur = b.currency === 'DZD' ? 'DA' : '€';
      const mail = d.emailed ? ' · e-mail envoyé au client' : d.emailed === false ? ' · ⚠️ l’e-mail au client n’est pas parti' : ' · pas d’e-mail (le client n’en a pas laissé)';
      if (accept) {
        const c = await fetch(`${SITE}/api/calendar-event`, { method: 'POST', headers: internal(), body: JSON.stringify({ clientName: b.client_name, clientPhone: b.client_phone || '', carName: b.cars?.name || '—', startDate: b.start_date, endDate: b.end_date, nbDays: b.nb_days || 1, finalPrice: b.final_price, notes: b.notes || '' }) }).then(x => x.json()).catch(() => ({}));
        cal = c?.success ? ' · agenda ✅' : ' · ⚠️ agenda pas créé';
      }
      // Dzaryx est prévenu (il connaît le nouveau statut pour la suite : WhatsApp de confirmation, bouclier…)
      const told = fetch(`${selfUrl(req)}/api/notify-dzaryx`, { method: 'POST', headers: selfHeaders(), body: JSON.stringify({ type: 'booking_status', data: { id, status: accept ? 'CONFIRMED' : 'REJECTED', car_name: b.cars?.name, client_name: b.client_name, via: 'bouton Telegram' } }), signal: AbortSignal.timeout(6000) }).catch(() => {});
      await tgCall('answerCallbackQuery', { callback_query_id: cq.id, text: accept ? (dep === null ? '✅ Acceptée' : '✅ Acceptée, voiture bloquée dès l’acompte') : '❌ Refusée' });
      const wa = accept ? (waLink(b.client_phone) ? { confirm: `${waLink(b.client_phone)}?text=${encodeURIComponent(confirmFor(b, Math.round(Number(d.finalPrice ?? b.final_price ?? 0)), rules))}` } : null) : waLink(b.client_phone) ? { autre: `${waLink(b.client_phone)}?text=${encodeURIComponent(sorryText(b, 'autre'))}`, complet: `${waLink(b.client_phone)}?text=${encodeURIComponent(sorryText(b, 'complet'))}` } : null;
      await done(cq, accept ? `✅ ACCEPTÉE à ${hhmm()}${mail}${cal}.${dep === null ? '' : ` 🟡 Voiture PAS encore bloquée : elle l’est dès que tu notes l’acompte${dep ? ` (${dep} ${cur})` : ''}.`}${wa ? ' WhatsApp de confirmation prêt : appuie 👇' : ' Pense au WhatsApp de confirmation.'}` : `❌ REFUSÉE à ${hhmm()}${mail}.${wa ? ' Choisis le message WhatsApp 👇 : 🚗 autre véhicule ou 📅 complet à ces dates' : ''}`, true, wa, dep ? [[depBtn(id, dep, cur)]] : []);
      await told;
    } else if (kind === 'im') {
      // 27/12 : demande de logement. L'accord bloque les dates sur le site ; dates prises entre-temps → refusé tout seul, rien n'est changé.
      let r;
      try { r = await decideStay(admin, id, act === 'acc' ? 'accept' : 'refuse'); }
      catch (e) { await tgCall('answerCallbackQuery', { callback_query_id: cq.id, text: String(e.message).slice(0, 190), show_alert: true }); if (e.code === 'deja') await done(cq, `ℹ️ ${e.message}`); return res.status(200).json({ ok: true }); }
      const b = r.stay, yes = b.status === 'CONFIRMED';
      if (r.already) { await tgCall('answerCallbackQuery', { callback_query_id: cq.id, text: `Déjà ${STATUS_FR[b.status]}` }); await done(cq, `ℹ️ Déjà ${STATUS_FR[b.status]}`); return res.status(200).json({ ok: true }); }
      await tgCall('answerCallbackQuery', { callback_query_id: cq.id, text: yes ? '✅ Acceptée' : '❌ Refusée' });
      const a = await afterDecision(admin, b), wa = waStay(b, yes ? 'accept' : 'refuse');
      await done(cq, `${yes ? `✅ ACCEPTÉE à ${hhmm()} — dates bloquées sur le site` : `❌ REFUSÉE à ${hhmm()}`}${a.emailed ? ' · e-mail au client ✅' : ''}${yes ? a.agenda ? ' · agenda ✅' : ' · ⚠️ agenda pas créé' : ''}.${wa ? ` ${yes ? 'WhatsApp de confirmation' : 'WhatsApp poli'} prêt : appuie 👇` : ''}`, true, wa ? { confirm: wa } : null);
    } else if (kind === 'rv') {
      if (act === 'ok') { const { error } = await admin.from('reviews').update({ approved: true }).eq('id', id); if (error) throw error; }
      else { const { error } = await admin.from('reviews').delete().eq('id', id); if (error) throw error; }
      await tgCall('answerCallbackQuery', { callback_query_id: cq.id, text: act === 'ok' ? '✅ Avis publié' : '🗑️ Avis supprimé' });
      await done(cq, act === 'ok' ? `✅ Avis PUBLIÉ sur le site à ${hhmm()}` : `🗑️ Avis SUPPRIMÉ à ${hhmm()}`, false);
    } else if (kind === 'dz') {
      // 15/11 : choix d'une décision Dzaryx → Railway l'exécute, le résultat arrive dans la conversation Dzaryx
      const r = await fetch('https://ibrahim-backend-production.up.railway.app/api/jarvis/decisions-button', { method: 'POST', headers: internal(), body: JSON.stringify({ id: act, n: Number(id) }), signal: AbortSignal.timeout(8000) }).then(x => x.json()).catch(() => ({ error: 'Dzaryx injoignable, réponds le chiffre à Dzaryx' }));
      if (r.error) { await tgCall('answerCallbackQuery', { callback_query_id: cq.id, text: r.error, show_alert: true }); if (/Déjà choisi/.test(r.error)) await done(cq, `ℹ️ ${r.error}`, false); return res.status(200).json({ ok: true }); }
      await tgCall('answerCallbackQuery', { callback_query_id: cq.id, text: `✅ ${r.label}` });
      await done(cq, `👉 Choisi : ${r.label} (${hhmm()}) — Dzaryx s'en occupe, le résultat arrive dans sa conversation.`, false);
    } else {
      await tgCall('answerCallbackQuery', { callback_query_id: cq.id, text: 'Bouton inconnu' });
    }
  } catch (e) {
    await tgCall('answerCallbackQuery', { callback_query_id: cq.id, text: `Erreur : ${e.message || e}`, show_alert: true });
  }
  return res.status(200).json({ ok: true });
}
