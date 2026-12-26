// Envoie l'email "demande de réservation reçue" (le formulaire insère la résa côté client,
// donc l'email n'était pas envoyé). Best-effort, non bloquant.
import { sendEmail, forAgency, bookingReceivedEmail } from '../../lib/email';
import { notifyTelegram, buildNotif, waLink, tgCall, TG_CHAT } from '../../lib/telegramNotify';
import { supabaseAdmin } from '../../lib/supabase';
import { rentalDays } from '../../lib/date';
import { agencyFor } from '../../lib/agencies';
import { getRules } from '../../lib/rules';
import { testBooking } from '../../lib/testMode';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Méthode non autorisée' });
  const { client_email, client_name, client_phone, car_name, start_date, end_date, total, currency, booking_id, lang, extras, id_path, birth } = req.body || {};

  // 22/11 Kouider : « il doit me dire mon bénéfice » → calculé depuis la résa en base (règle unique :
  // (prix client/j − prix propriétaire/j) × jours de 24 h ; prix propriétaire inconnu → on le dit, jamais inventé)
  let profitLine = '', carId = null, cityLine = '', test = false;
  if (booking_id) {
    try {
      const admin = supabaseAdmin();
      let { data: b } = admin ? await admin.from('bookings').select('car_id, start_date, end_date, client_price_per_day, owner_price_per_day, currency, cars(currency)').eq('id', booking_id).single() : { data: null };
      if (!b) { b = await testBooking(admin, booking_id); test = !!b; }
      if (b) {
        carId = b.car_id;
        const ag = agencyFor(await getRules(admin), carId);
        if (ag) cityLine = `🏙️ Agence : ${ag.city}`;
        const days = rentalDays(b.start_date, b.end_date), cp = Number(b.client_price_per_day), op = b.owner_price_per_day == null ? null : Number(b.owner_price_per_day);
        const cur = (b.currency || b.cars?.currency || currency) === 'DZD' ? 'DA' : '€';
        const f = n => Math.round(n).toLocaleString('fr-FR');
        profitLine = op == null || !cp ? '📈 Ton bénéfice : inconnu (prix propriétaire pas renseigné sur la voiture)'
          : `📈 Ton bénéfice : ${f((cp - op) * days)} ${cur} (${f(cp)} − ${f(op)} ${cur}/j × ${days} j${Array.isArray(extras) && extras.length ? ', hors options' : ''})${cur === '€' && (cp - op) * days < 40 ? '\n⚠️ PEU RENTABLE (moins de 40 €)' : ''}`;
      }
    } catch { /* non bloquant */ }
  }

  // Notif Telegram à Kouider (toujours, même sans email client)
  const notif = await notifyTelegram(buildNotif({
    icon: test ? '🧪' : '🚗', type: test ? 'TEST (simulation, rien d\'enregistré) : nouvelle RÉSERVATION' : 'Nouvelle RÉSERVATION',
    name: client_name, phone: client_phone, email: client_email, lang,
    lines: [car_name ? `🚘 ${car_name}` : '', cityLine, (start_date || end_date) ? `📅 ${start_date || '?'} → ${end_date || '?'}` : '', total ? `💰 ${total} ${currency === 'DZD' ? 'DA' : '€'}` : '', profitLine, ...(Array.isArray(extras) ? extras.map(String).slice(0, 10) : []), client_name && !test ? `👉 Dis à Dzaryx : « accepte ${String(client_name).trim()} » (prix total possible) ou « refuse ${String(client_name).trim()} »` : ''],
    adminPath: test ? `/suivi/${booking_id}` : booking_id ? `/admin/bookings?id=${encodeURIComponent(booking_id)}` : '/admin/bookings',
  }), booking_id ? [
    [{ text: '✅ Accepter', data: `bk:acc:${booking_id}` }, { text: '❌ Refuser', data: `bk:rej:${booking_id}` }],
    [waLink(client_phone) ? { text: '💬 WhatsApp client', url: waLink(client_phone) } : null, { text: '📋 Ouvrir', url: `https://fikconciergerie.com${test ? '/suivi/' : '/admin/bookings?id='}${encodeURIComponent(booking_id)}` }],
  ] : undefined).catch(() => {});

  // 22/11 : preuve de l'âge → photo de la pièce d'identité envoyée juste sous la demande (lien privé 1 h, bucket client-ids)
  if (id_path && /^[\w-]+\/[\w-]+\.(jpg|png|webp)$/.test(String(id_path))) {
    try {
      const admin = supabaseAdmin();
      const { data } = admin ? await admin.storage.from('client-ids').createSignedUrl(String(id_path), 3600) : { data: null };
      if (data?.signedUrl) await tgCall('sendPhoto', { chat_id: TG_CHAT, photo: data.signedUrl, caption: `🪪 Pièce d'identité de ${String(client_name || '?').trim()}${birth ? ` — né(e) le ${birth} d'après le formulaire` : ''}. Vérifie que la date de naissance correspond.` });
    } catch { /* non bloquant */ }
  }

  // Email "demande reçue" au client (si email fourni)
  if (client_email && /@/.test(client_email)) {
    const { subject, html } = await forAgency(bookingReceivedEmail({ client_name, car_name, start_date, end_date, total, currency, booking_id, lang }), carId);
    const r = await sendEmail(client_email, subject, html);
    return res.status(200).json({ ok: !!r.ok, notified: !!notif?.ok });
  }
  return res.status(200).json({ ok: true, emailSkipped: true, notified: !!notif?.ok });
}
