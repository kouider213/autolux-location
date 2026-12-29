// Enregistre un lead (client intéressé par immo / vente voiture / pack) AVANT WhatsApp.
// Insert public via clé service (RLS écriture = authenticated). Best-effort, jamais bloquant.
import { selfHeaders, selfUrl, tooMany } from '../../lib/lookup';
import { supabaseAdmin } from '../../lib/supabase';
import { notifyTelegram, buildNotif, waLink } from '../../lib/telegramNotify';

const VALID_CAT = new Set(['immo_location', 'immo_vente', 'voiture_vente', 'voiture_location', 'pack', 'entreprise']);
// 27/12 : propriétaire qui confie son bien (page /proprietaires) ; rangé en « immo_location », la base ne connaît pas d'autre nom
const CAT_FR = { immo_gestion: 'PROPRIÉTAIRE, bien à gérer', immo_location: 'Immo location', immo_vente: 'Immo vente', voiture_vente: 'Voiture vente', voiture_location: 'Voiture location', pack: 'Pack séjour', entreprise: 'Entreprise / B2B' };

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Méthode non autorisée' });
  if (tooMany(req, 'demande', 8)) return res.status(429).json({ error: 'Trop de demandes, réessayez dans quelques minutes.' });
  // Textes coupés à une taille normale, rien d'autre qu'un texte ou un nombre
  const b = Object.fromEntries(Object.entries(req.body || {}).filter(([, v]) => ['string', 'number'].includes(typeof v)).map(([k, v]) => [k, String(v).trim().slice(0, ['notes', 'criteria'].includes(k) ? 3000 : 120)]));
  // Téléphone requis, sauf pour une entreprise qui laisse son email pro (devis B2B répondu par mail).
  const hasContact = b.client_phone?.trim() || (b.category === 'entreprise' && /@/.test(b.client_email || ''));
  if (!b.client_name?.trim() || !hasContact) return res.status(400).json({ error: 'nom + téléphone requis' });

  const admin = supabaseAdmin();
  if (!admin) return res.status(500).json({ error: 'config serveur manquante' });

  const { data, error } = await admin.from('client_leads').insert({
    client_name: b.client_name.trim(),
    client_phone: (b.client_phone || '').trim(),
    category: b.category === 'immo_gestion' ? 'immo_location' : VALID_CAT.has(b.category) ? b.category : 'immo_vente',
    criteria: b.criteria || null,
    budget_max: Number(b.budget_max) > 0 ? Number(b.budget_max) : null,
    currency: b.currency || 'DZD',
    city: b.city || null,
    notes: b.notes || null,
    lang: b.lang || 'fr',
    client_email: b.client_email || null,
    status: 'nouveau',
  }).select('id').single();
  if (error) { console.error('[lead]', error.message); return res.status(500).json({ error: 'enregistrement' }); }

  // AWAIT obligatoire : en serverless, un fetch non-attendu est tué quand la réponse part
  // → Telegram ne partait pas. On attend l'envoi avant de répondre.
  try {
    await notifyTelegram(buildNotif({
      icon: '🔔', type: 'Nouveau LEAD — ' + (CAT_FR[b.category] || 'Demande'),
      name: b.client_name, phone: b.client_phone, email: b.client_email, lang: b.lang,
      lines: [b.criteria ? `📌 ${b.criteria}` : '', b.notes ? `📝 ${b.notes}` : '', b.budget_max ? `💰 ${b.budget_max} ${b.currency || 'DZD'}` : '', b.city ? `📍 ${b.city}` : ''],
      adminPath: '/admin/leads',
    }), waLink(b.client_phone) ? [[{ text: '💬 WhatsApp', url: waLink(b.client_phone) }, { text: '📋 Ouvrir', url: 'https://fikconciergerie.com/admin/leads' }]] : undefined);
  } catch { /* non-bloquant */ }

  // Push aussi sur l'app Dzaryx (en plus de Telegram) — notif fiable même si Telegram KO.
  try {
    const catLabel = CAT_FR[b.category] || 'Demande';
    const msg = [
      `🔔 Nouvelle demande — ${catLabel}`,
      `👤 ${b.client_name} | ${b.client_phone ? `📞 ${b.client_phone}` : `✉️ ${b.client_email}`}`,
      b.criteria ? `📌 ${b.criteria}` : '',
      b.notes ? `📝 ${b.notes}` : '',
      `→ Voir dans DEMANDES`,
    ].filter(Boolean).join('\n');
    await fetch(`${selfUrl(req)}/api/notify-dzaryx`, {
      method: 'POST', headers: selfHeaders(),
      body: JSON.stringify({ type: 'new_lead', data: { message: msg } }),
    });
  } catch { /* non-bloquant */ }

  return res.status(200).json({ ok: true, id: data.id });
}
