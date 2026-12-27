// Réservations des biens pour l'admin, l'app et Dzaryx : voir, accepter, refuser, annuler, ajouter, bloquer des dates.
import { requireAdmin } from '../../lib/adminAuth';
import { supabaseAdmin } from '../../lib/supabase';
import { StayError, UUID, addStay, decideStay, listStays } from '../../lib/stayStore';
import { adminView, afterDecision } from '../../lib/stayAfter';

export default async function handler(req, res) {
  if (!(await requireAdmin(req, res))) return undefined;
  res.setHeader('Cache-Control', 'no-store');
  const admin = supabaseAdmin();
  if (!admin) return res.status(503).json({ error: 'config serveur manquante' });
  try {
    if (req.method === 'GET') {
      const id = String(req.query.property || '');
      if (id && !UUID.test(id)) return res.status(400).json({ error: 'bien' });
      const l = await listStays(admin, id || null);
      return res.status(200).json({ stays: l.sort((a, b) => a.from.localeCompare(b.from)).map(adminView) });
    }
    if (req.method !== 'POST') return res.status(405).json({ error: 'GET ou POST' });
    const b = req.body || {};
    if (b.action === 'add' || b.action === 'block') {
      const { stay } = await addStay(admin, b, b.action === 'block');
      return res.status(200).json({ ok: true, stay: adminView(stay), ...(stay.status === 'CONFIRMED' ? await afterDecision(admin, stay) : {}) });
    }
    const { stay, already } = await decideStay(admin, b.id, b.action);
    return res.status(200).json({ ok: true, already, stay: adminView(stay), ...(already ? {} : await afterDecision(admin, stay)) });
  } catch (e) {
    if (e instanceof StayError) return res.status(e.status).json({ error: e.message, code: e.code });
    console.error('[immo-bookings]', e?.message); return res.status(500).json({ error: 'Erreur, rien n\'est sûr : vérifie la liste.' });
  }
}
