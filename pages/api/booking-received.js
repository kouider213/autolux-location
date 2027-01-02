// Envoie l'email "demande de réservation reçue" (le formulaire insère la résa côté client,
// donc l'email n'était pas envoyé). Best-effort, non bloquant.
import { sendEmail, forAgency, bookingReceivedEmail } from '../../lib/email';
import { notifyTelegram, buildNotif, waLink, tgCall, TG_CHAT } from '../../lib/telegramNotify';
import { supabaseAdmin } from '../../lib/supabase';
import { rentalDays, niceDate } from '../../lib/date';
import { agencyFor } from '../../lib/agencies';
import { getRules } from '../../lib/rules';
import { tooMany } from '../../lib/lookup';
import { othersOn } from '../../lib/hold';

const UUID = /^[0-9a-f]{8}-[0-9a-f-]{27}$/i, cut = (v, n) => String(v ?? '').trim().slice(0, n);

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Méthode non autorisée' });
  // 29/12 : cette adresse est publique. Avant, elle envoyait un mail de FIK à n'importe qui, avec n'importe quel texte.
  // Maintenant : la réservation doit exister et dater de moins de 2 h, et c'est ELLE qui donne le nom, l'e-mail, les dates et le prix.
  if (tooMany(req, 'recue', 6)) return res.status(429).json({ ok: false });
  const q = req.body || {}, booking_id = UUID.test(cut(q.booking_id, 40)) ? cut(q.booking_id, 40) : null, lang = ['fr', 'ar', 'en', 'es'].includes(q.lang) ? q.lang : 'fr', birth = cut(q.birth, 20);
  const extras = Array.isArray(q.extras) ? q.extras.slice(0, 10).map((x) => cut(x, 200)) : [];
  const admin = supabaseAdmin();
  const { data: b } = booking_id && admin ? await admin.from('bookings').select('id, car_id, client_name, client_phone, client_email, start_date, end_date, final_price, client_price_per_day, owner_price_per_day, currency, created_at, cars(name, currency)').eq('id', booking_id).maybeSingle() : { data: null };
  if (booking_id && (!b || Date.now() - Date.parse(b.created_at) > 2 * 3600_000)) return res.status(200).json({ ok: true, skipped: true });
  // Pas de réservation (la base n'a pas pu l'enregistrer) : Kouider est prévenu quand même, mais aucun mail ne part
  const client_name = b ? b.client_name : cut(q.client_name, 80), client_phone = b ? b.client_phone : cut(q.client_phone, 30), client_email = b ? b.client_email : cut(q.client_email, 120);
  const car_name = b ? b.cars?.name : cut(q.car_name, 80), start_date = b ? b.start_date : cut(q.start_date, 10), end_date = b ? b.end_date : cut(q.end_date, 10), total = b ? b.final_price : Number(q.total) || 0, currency = (b ? b.currency || b.cars?.currency : cut(q.currency, 3)) || 'EUR';
  if (!b && (!client_name || client_phone.replace(/\D/g, '').length < 8)) return res.status(400).json({ ok: false });
  const id_path = cut(q.id_path, 120);

  // 22/11 Kouider : « il doit me dire mon bénéfice » → calculé depuis la résa en base (règle unique :
  // (prix client/j − prix propriétaire/j) × jours de 24 h ; prix propriétaire inconnu → on le dit, jamais inventé)
  let profitLine = b ? '' : '⚠️ La base n’a pas enregistré cette demande : à ajouter à la main.', cityLine = '', rivalLine = '';
  const carId = b?.car_id || null;
  if (b) {
    try {
      const ag = agencyFor(await getRules(admin), carId);
      if (ag) cityLine = `🏙️ Agence : ${ag.city}`;
      const days = rentalDays(b.start_date, b.end_date), cp = Number(b.client_price_per_day), op = b.owner_price_per_day == null ? null : Number(b.owner_price_per_day);
      const cur = currency === 'DZD' ? 'DA' : '€';
      const f = n => Math.round(n).toLocaleString('fr-FR');
      profitLine = op == null || !cp ? '📈 Ton bénéfice : inconnu (prix propriétaire pas renseigné sur la voiture)'
        : `📈 Ton bénéfice : ${f((cp - op) * days)} ${cur} (${f(cp)} − ${f(op)} ${cur}/j × ${days} j${extras.length ? ', hors options' : ''})${cur === '€' && (cp - op) * days < 40 ? '\n⚠️ PEU RENTABLE (moins de 40 €)' : ''}`;
    } catch { /* non bloquant */ }
  }

  // Une autre demande acceptée sur la même voiture, sans acompte : il le sait avant d'accepter
  if (b && admin) try {
    const { held, waiting } = await othersOn(admin, await getRules(admin), b);
    if (held.length) rivalLine = `⛔ Voiture déjà bloquée pour ${held[0].client_name} sur ces dates.`;
    else if (waiting.length) rivalLine = `⚠️ ${waiting.map((x) => x.client_name).join(', ')} : déjà accepté sur cette voiture, mais acompte pas encore reçu. Le premier qui paie l’acompte a la voiture.`;
  } catch { /* non bloquant */ }

  // Notif Telegram à Kouider (toujours, même sans email client)
  const notif = await notifyTelegram(buildNotif({
    icon: '🚗', type: 'Nouvelle RÉSERVATION',
    name: client_name, phone: client_phone, email: client_email, lang,
    lines: [car_name ? `🚘 ${car_name}` : '', cityLine, (start_date || end_date) ? `📅 Du ${niceDate(start_date, 'fr')} au ${niceDate(end_date, 'fr')}${start_date && end_date ? ` (${rentalDays(start_date, end_date)} jours)` : ''}` : '', total ? `💰 ${total} ${currency === 'DZD' ? 'DA' : '€'}` : '', profitLine, rivalLine, ...extras, b ? `👉 Dis à Dzaryx : « accepte ${String(client_name).trim()} » (prix total possible) ou « refuse ${String(client_name).trim()} »` : ''],
    adminPath: booking_id ? `/admin/bookings?id=${encodeURIComponent(booking_id)}` : '/admin/bookings',
  }), booking_id ? [
    [{ text: '✅ Accepter', data: `bk:acc:${booking_id}` }, { text: '❌ Refuser', data: `bk:rej:${booking_id}` }],
    [waLink(client_phone) ? { text: '💬 WhatsApp client', url: waLink(client_phone) } : null, { text: '📋 Ouvrir', url: `https://fikconciergerie.com/admin/bookings?id=${encodeURIComponent(booking_id)}` }],
  ] : undefined).catch(() => {});

  // 22/11 : preuve de l'âge → photo de la pièce d'identité envoyée juste sous la demande (lien privé 1 h, bucket client-ids)
  if (/^[\w-]+\/[\w-]+\.(jpg|png|webp)$/.test(id_path)) {
    try {
      const { data } = admin ? await admin.storage.from('client-ids').createSignedUrl(String(id_path), 3600) : { data: null };
      if (data?.signedUrl) await tgCall('sendPhoto', { chat_id: TG_CHAT, photo: data.signedUrl, caption: `🪪 Pièce d'identité de ${String(client_name || '?').trim()}${birth ? ` — né(e) le ${birth} d'après le formulaire` : ''}. Vérifie que la date de naissance correspond.` });
    } catch { /* non bloquant */ }
  }

  // Email "demande reçue" au client (si email fourni)
  if (b && client_email && /@/.test(client_email)) {
    const { subject, html } = await forAgency(bookingReceivedEmail({ client_name, car_name, start_date, end_date, total, currency, booking_id, lang }), carId);
    const r = await sendEmail(client_email, subject, html);
    return res.status(200).json({ ok: !!r.ok, notified: !!notif?.ok });
  }
  return res.status(200).json({ ok: true, emailSkipped: true, notified: !!notif?.ok });
}
