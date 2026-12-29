// Soumission d'un avis. Si bookingId fourni + réservation valide → avis VÉRIFIÉ.
// Sinon → avis simple (non vérifié), modéré par l'admin avant publication.
import { selfHeaders, selfUrl, tooMany } from '../../lib/lookup';
import { supabaseAdmin } from '../../lib/supabase';
import { notifyTelegram, buildNotif } from '../../lib/telegramNotify';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Méthode non autorisée' });
  if (tooMany(req, 'avis', 5)) return res.status(429).json({ error: 'Trop d’envois, réessayez dans quelques minutes.' });
  const { rating } = req.body || {}, s = (v, n) => String(v ?? '').trim().slice(0, n);
  const comment = s(req.body?.comment, 2000), clientName = s(req.body?.clientName, 80), bookingId = /^[0-9a-f]{8}-[0-9a-f-]{27}$/i.test(s(req.body?.bookingId, 40)) ? s(req.body.bookingId, 40) : null;
  const r = Number(rating);
  if (!comment || !Number.isInteger(r) || r < 1 || r > 5) {
    return res.status(400).json({ error: 'note (1-5) + commentaire requis' });
  }

  const admin = supabaseAdmin();
  if (!admin) return res.status(500).json({ error: 'config serveur manquante' });

  let verified = false;
  let name = clientName;

  // Vérifie la réservation si fournie → avis vérifié + nom auto
  if (bookingId) {
    const { data: b } = await admin.from('bookings').select('client_name, status').eq('id', bookingId).maybeSingle();
    // « Vérifié » = la location a vraiment eu lieu (avant : une demande refusée ou en attente suffisait)
    if (b) { verified = ['ACTIVE', 'COMPLETED'].includes(b.status); name = b.client_name || name; }
  }
  if (!name) return res.status(400).json({ error: 'nom requis' });

  // Avis d'une vraie location : prénom et initiale seulement sur le site
  const [first, ...rest] = name.split(/\s+/), shown = verified && rest.length ? `${first} ${[...rest.at(-1)][0].toUpperCase()}.` : name;
  const row = { client_name: shown, rating: r, comment, approved: false };
  // 29/12 : jamais l'identifiant de la réservation ici, les avis sont publics et il ouvre la page de suivi du client (nom, numéro)
  let { data: ins, error } = await admin.from('reviews').insert({ ...row, verified }).select('id').single();
  if (error && /column .* (verified|booking_id)/i.test(error.message)) {
    ({ data: ins, error } = await admin.from('reviews').insert(row).select('id').single());
    verified = false;
  }
  if (error) { console.error('[submit-review]', error.message); return res.status(500).json({ error: 'Votre avis n’a pas pu être envoyé. Réessayez.' }); }

  // Notif Telegram à Kouider (avis à modérer)
  await notifyTelegram(buildNotif({
    icon: '⭐', type: `Nouvel AVIS ${'★'.repeat(r)} ${verified ? '(vérifié)' : '(à modérer)'}`,
    name, lines: [comment ? `💬 ${String(comment).slice(0, 200)}` : ''], adminPath: '/admin/reviews',
  }), ins?.id ? [[{ text: '✅ Publier', data: `rv:ok:${ins.id}` }, { text: '🗑️ Supprimer', data: `rv:del:${ins.id}` }]] : undefined).catch(() => {});

  // Notifie Dzaryx (attendu : sinon l'hébergeur le coupe)
  await fetch(`${selfUrl(req)}/api/notify-dzaryx`, {
    method: 'POST', headers: selfHeaders(),
    body: JSON.stringify({ type: 'new_review', data: { client_name: name, rating: r, comment, verified } }), signal: AbortSignal.timeout(6000),
  }).catch(() => {});

  return res.status(200).json({ ok: true, verified });
}
