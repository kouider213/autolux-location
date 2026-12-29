// Demande de réservation d'un bien à louer. Le serveur relit le bien, le prix et les dates prises : la page ne décide de rien.
import { selfHeaders, selfUrl } from '../../lib/lookup';
import { supabaseAdmin } from '../../lib/supabase';
import { StayError, requestStay } from '../../lib/stayStore';
import { afterRequest } from '../../lib/stayAfter';

const hits = new Map();   // anti-abus simple : 8 demandes / 10 min par adresse
export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST' });
  const b = req.body || {};
  if (b.website) return res.status(200).json({ ok: true });   // champ caché rempli = robot
  const ip = String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || '').split(',')[0].trim(), now = Date.now(), h = (hits.get(ip) || []).filter((t) => now - t < 600_000);
  if (h.length >= 8) return res.status(429).json({ error: 'trop' });
  if (hits.size > 5000) hits.clear();
  hits.set(ip, [...h, now]);
  const admin = supabaseAdmin();
  if (!admin) return res.status(503).json({ error: 'config' });
  try {
    const { stay, property, again } = await requestStay(admin, b);
    const done = again ? { notified: true } : await afterRequest(stay, property);
    if (!again && !done.notified) console.error('[immo-reserve] Telegram pas prévenu');
    // Dzaryx : copie dans l'app (le message Telegram à boutons est déjà parti ci-dessus)
    if (!again && process.env.VERCEL) await fetch(`${selfUrl(req)}/api/notify-dzaryx`, { method: 'POST', headers: selfHeaders(), body: JSON.stringify({ type: 'immo_booking', data: { id: stay.id, title: stay.title, client_name: stay.name, start_date: stay.from, end_date: stay.to, notified: done.notified } }), signal: AbortSignal.timeout(6000) }).catch(() => {});
    return res.status(200).json({ ok: true, id: stay.id, total: stay.total, currency: stay.currency });
  } catch (e) {
    if (e instanceof StayError) return res.status(e.status).json({ error: e.code });
    console.error('[immo-reserve]', e?.message); return res.status(500).json({ error: 'base' });
  }
}
