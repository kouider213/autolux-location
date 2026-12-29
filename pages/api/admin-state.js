// État du site (admin principal, ou Dzaryx) : ce qui marche, ce qui reste à régler. Les essais n'écrivent qu'à lui-même.
import { requireOwner } from '../../lib/adminAuth';
import { sendEmail, accountEmail } from '../../lib/email';
import { readLogins } from '../../lib/logins';
import { supabaseAdmin } from '../../lib/supabase';
import { notifyTelegram } from '../../lib/telegramNotify';
import { tooMany } from '../../lib/lookup';

const DAY = 86_400_000;
export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Méthode non autorisée' });
  const who = await requireOwner(req, res); if (!who) return undefined;
  res.setHeader('Cache-Control', 'no-store');
  const a = supabaseAdmin(), { action = 'state' } = req.body || {};
  if (action === 'mail' || action === 'telegram') {
    if (tooMany(req, 'essai', 6)) return res.status(429).json({ error: 'Trop d’essais, attendez 10 minutes.' });
    if (action === 'mail' && !who.email) return res.status(400).json({ error: 'Ouvrez cette page connecté pour essayer.' });
    const when = new Date().toLocaleString('fr-FR', { timeZone: 'Europe/Paris', dateStyle: 'long', timeStyle: 'short' });
    const r = action === 'mail' ? await sendEmail(who.email, ...accountEmail('test', { when })) : await notifyTelegram(`✅ Essai depuis l'admin du site, ${when}. Les alertes arrivent bien.`);
    if (!r?.ok) return res.status(502).json({ error: r?.skipped ? 'L’envoi n’est pas réglé sur le site.' : 'L’envoi a été refusé.' });
    return res.status(200).json({ ok: true, to: action === 'mail' ? who.email : 'Telegram' });
  }
  const q = (p) => Promise.resolve(p).catch((e) => ({ error: e }));
  const [cars, photos, props, sales, pending, leads, reviews, faq, last, profs, users, logins, dz] = await Promise.all([
    q(a.from('cars').select('id, name, resale_price, description, image_url, available')), q(a.from('car_photos').select('car_id')),
    q(a.from('properties').select('id', { count: 'exact', head: true })), q(a.from('vehicles_for_sale').select('id', { count: 'exact', head: true })),
    q(a.from('bookings').select('id, created_at').eq('status', 'PENDING')), q(a.from('client_leads').select('id', { count: 'exact', head: true }).eq('status', 'nouveau')),
    q(a.from('reviews').select('id', { count: 'exact', head: true }).eq('approved', false)), q(a.from('site_faq').select('id, question_ar')),
    q(a.from('app_kv').select('key, updated_at').like('key', 'site:%').order('updated_at', { ascending: false }).limit(50)),
    q(a.from('profiles').select('id, name, username, is_super')), q(a.auth.admin.listUsers({ page: 1, perPage: 200 })), q(readLogins()),
    fetch(`${(process.env.IBRAHIM_BACKEND_URL || 'https://ibrahim-backend-production.up.railway.app').replace(/\/$/, '')}/health`, { signal: AbortSignal.timeout(6000) }).then((r) => r.ok).catch(() => false),
  ]);
  const copy = (last.data || []).filter((x) => /^site:(mirror|last)/.test(x.key)).map((x) => x.updated_at).sort().pop() || null;
  const works = [
    { id: 'db', label: 'Base de données', ok: !cars.error, text: cars.error ? 'Ne répond pas' : 'Répond' },
    { id: 'mail', label: 'E-mails', ok: !!process.env.RESEND_API_KEY, text: process.env.RESEND_API_KEY ? 'Envoi réglé, appuyez pour essayer' : 'Envoi non réglé' },
    { id: 'telegram', label: 'Alertes Telegram', ok: !!(process.env.TELEGRAM_BOT_TOKEN && process.env.TELEGRAM_CHAT_ID), text: process.env.TELEGRAM_BOT_TOKEN && process.env.TELEGRAM_CHAT_ID ? 'Réglées, appuyez pour essayer' : 'Non réglées' },
    { id: 'dzaryx', label: 'Dzaryx', ok: dz, text: dz ? 'Répond' : 'Ne répond pas en ce moment' },
    { id: 'copy', label: 'Copie de secours', ok: !!copy, text: copy ? `Dernier changement gardé le ${new Date(copy).toLocaleString('fr-FR', { timeZone: 'Europe/Paris', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}` : 'Pas encore de copie' },
  ];
  // ── À régler ── (une lecture ratée ne dit jamais « tout va bien »)
  const todo = [], add = (level, text, href) => todo.push({ level, text, href }), s = (n) => (n > 1 ? 's' : '');
  const shown = (cars.data || []).filter((c) => c.available !== false), withPhoto = new Set((photos.data || []).map((p) => p.car_id));
  const names = (l) => l.slice(0, 4).map((c) => c.name).join(', ') + (l.length > 4 ? '…' : '');
  const old = (pending.data || []).filter((b) => Date.now() - Date.parse(b.created_at) > DAY).length;
  if (pending.data?.length) add(old ? 'high' : 'mid', `${pending.data.length} réservation${s(pending.data.length)} à accepter ou refuser${old ? `, dont ${old} depuis plus d’un jour` : ''}`, '/admin/bookings');
  if (leads.count) add('mid', `${leads.count} demande${s(leads.count)} client pas encore traitée${s(leads.count)}`, '/admin/leads');
  if (reviews.count) add('mid', `${reviews.count} avis à publier ou refuser`, '/admin/reviews');
  if (!cars.error && !shown.length) add('high', 'Aucune voiture visible sur le site', '/admin/cars');
  const noPrice = shown.filter((c) => !(Number(c.resale_price) > 0)); if (noPrice.length) add('high', `Sans prix : ${names(noPrice)}`, '/admin/cars');
  if (!photos.error) { const l = shown.filter((c) => !c.image_url && !withPhoto.has(c.id)); if (l.length) add('high', `Sans photo : ${names(l)}`, '/admin/cars'); }
  const noText = shown.filter((c) => String(c.description || '').trim().length < 20); if (noText.length) add('low', `Description absente ou très courte : ${names(noText)}`, '/admin/cars');
  if (props.count === 0) add('low', 'La page Immobilier n’a aucune annonce', '/admin/immo');
  if (sales.count === 0) add('low', 'La page Véhicules à vendre n’a aucune annonce', '/admin/vehicles-sale');
  const noAr = (faq.data || []).filter((f) => !String(f.question_ar || '').trim()).length; if (noAr) add('low', `${noAr} question${s(noAr)} sans version arabe`, '/admin/faq');
  const byId = Object.fromEntries((users.data?.users || []).map((u) => [u.id, u]));
  for (const p of profs.data || []) {
    const u = byId[p.id]; if (!u) continue;
    if (p.is_super && !u.app_metadata?.recovery_email) add('mid', 'Pas d’e-mail de secours si vous perdez votre boîte mail', '/admin/compte');
    const seen = Date.parse(u.last_sign_in_at || u.created_at); if (!p.is_super && Date.now() - seen > 60 * DAY) add('mid', `Le compte « ${p.name || p.username} » ne sert plus depuis ${Math.floor((Date.now() - seen) / (30 * DAY))} mois mais peut tout ouvrir`, '/admin/equipe');
  }
  if (!copy) add('mid', 'Ouvrez une fois la corbeille pour prendre la première copie du site', '/admin/historique');
  const rank = { high: 0, mid: 1, low: 2 }, unread = [cars, photos, pending, leads, reviews, faq, profs, users].filter((x) => x.error).length;
  return res.status(200).json({ ok: true, works, unread, todo: todo.sort((x, y) => rank[x.level] - rank[y.level]), logins: Array.isArray(logins) ? logins.slice(0, 15).map(({ id: _id, ...l }) => l) : null });
}
