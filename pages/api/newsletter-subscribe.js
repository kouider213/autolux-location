// Inscription newsletter (public). Email + langue. Anti-doublon via index unique.
import { likeSafe, tooMany } from '../../lib/lookup';
import { supabaseAdmin } from '../../lib/supabase';
import { sendEmail, newsletterWelcomeEmail } from '../../lib/email';
import { notifyTelegram, buildNotif } from '../../lib/telegramNotify';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Méthode non autorisée' });
  if (tooMany(req, 'newsletter', 5)) return res.status(429).json({ error: 'Trop d’essais, réessayez dans quelques minutes.' });
  const email = String(req.body?.email || '').trim().slice(0, 160), lang = ['fr', 'ar', 'en', 'es'].includes(req.body?.lang) ? req.body.lang : 'fr', source = String(req.body?.source || 'site').slice(0, 40);
  if (!email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    return res.status(400).json({ error: 'Email invalide' });
  }

  const clean = String(email).trim().toLowerCase();
  const admin = supabaseAdmin();
  if (!admin) return res.status(500).json({ error: 'config serveur manquante' });

  // L'index unique est sur lower(email) (expression) → onConflict:'email' échoue ("no unique constraint
  // matching", swallowé à tort comme doublon). On insère + réactive un éventuel désabonné explicitement.
  const { error } = await admin
    .from('newsletter_subscribers')
    .insert({ email: clean, lang, source, status: 'active' });

  let isNew = true;
  if (error) {
    if (/duplicate key|already exists/i.test(error.message)) {
      isNew = false;
      // Déjà inscrit : aucun nouveau mail (sinon on pouvait en envoyer des dizaines à quelqu'un d'autre) ; un désinscrit qui revient est réactivé
      await admin.from('newsletter_subscribers').update({ status: 'active', lang }).ilike('email', likeSafe(clean));
    } else {
      console.error('[newsletter]', error.message);
      return res.status(500).json({ error: 'Erreur serveur' });
    }
  }

  if (isNew) {
    await notifyTelegram(buildNotif({ icon: '📧', type: 'Nouvel ABONNÉ newsletter', email: clean, lang, adminPath: '/admin/newsletter' }));
  }

  // Bienvenue, dans la langue d'inscription (attendu : sinon l'hébergeur le coupe)
  if (isNew) { const { subject, html } = newsletterWelcomeEmail(lang); await sendEmail(clean, subject, html, { unsubscribe: true }).catch(() => {}); }

  return res.json({ ok: true });
}
