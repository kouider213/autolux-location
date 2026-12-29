// Webhook → Ibrahim backend (Railway) — notifie Dzaryx en temps réel
// Appelé sur: nouvelle réservation, nouvel avis, changement statut

// 13/11 : la variable Vercel finit par « / » → « //api/fik-site/notify » = 404, Dzaryx n'était jamais prévenu
const IBRAHIM_BACKEND = (process.env.IBRAHIM_BACKEND_URL || 'https://ibrahim-backend-production.up.railway.app').replace(/\/+$/, '');
// Failover : si Railway est mort, on notifie le backend backup (Render)
// IBRAHIM_BACKEND_BACKUPS="https://xxx.onrender.com" (séparés par virgule)
const BACKENDS = [IBRAHIM_BACKEND, ...(process.env.IBRAHIM_BACKEND_BACKUPS || 'https://dzaryx-backend-backup.onrender.com').split(',').map(s => s.trim().replace(/\/+$/, '')).filter(Boolean)];
const WEBHOOK_SECRET  = process.env.IBRAHIM_WEBHOOK_SECRET;

import { supabaseAdmin } from '../../lib/supabase';
import { tooMany } from '../../lib/lookup';
import { isAdminRequest } from '../../lib/adminAuth';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end();

  let { type, data } = req.body || {};
  // 29/12 : n'importe qui pouvait envoyer une fausse « nouvelle réservation » (et faire sonner Kouider). Depuis un navigateur, on n'accepte que
  // l'identifiant d'une réservation créée à l'instant, et on relit NOUS-MÊMES ses informations.
  const inside = await isAdminRequest(req);   // Dzaryx, le site lui-même, ou l'écran admin connecté
  if (!inside) {
    const id = String(data?.booking_id || ''), admin = supabaseAdmin();
    if (type !== 'new_booking' || !/^[0-9a-f]{8}-[0-9a-f-]{27}$/i.test(id) || !admin || tooMany(req, 'notify', 6)) return res.status(200).json({ ok: true, skipped: true });
    const { data: b } = await admin.from('bookings').select('id, client_name, client_phone, client_age, start_date, end_date, final_price, notes, created_at, cars(name)').eq('id', id).maybeSingle();
    if (!b || Date.now() - Date.parse(b.created_at) > 15 * 60_000) return res.status(200).json({ ok: true, skipped: true });
    data = { car_name: b.cars?.name, client_name: b.client_name, client_phone: b.client_phone, client_age: b.client_age, start_date: b.start_date, end_date: b.end_date, total: b.final_price, notes: b.notes, booking_id: b.id };
  }

  try {
    if (!WEBHOOK_SECRET) {
      console.warn('[notify-dzaryx] IBRAHIM_WEBHOOK_SECRET manquant — skip notification');
      return res.status(200).json({ ok: true, skipped: true });
    }

    let lastStatus = null;
    for (const backend of BACKENDS) {
      try {
        const response = await fetch(`${backend}/api/fik-site/notify`, {
          method:  'POST',
          headers: {
            'Content-Type':     'application/json',
            'x-webhook-secret': WEBHOOK_SECRET,
          },
          body: JSON.stringify({ type, data }),
          signal: AbortSignal.timeout(8000),
        });
        if (response.ok) return res.status(200).json({ ok: true });
        lastStatus = response.status;
        const err = await response.text().catch(() => 'unknown');
        console.error(`[notify-dzaryx] ${backend} responded ${response.status}: ${err}`);
        // 5xx = backend mort → backup ; 4xx = inutile de retenter ailleurs
        if (response.status < 500) break;
      } catch (err) {
        console.error(`[notify-dzaryx] ${backend} unreachable: ${err.message}`);
        lastStatus = 'network';
      }
    }
    res.status(200).json({ ok: true, backend_error: lastStatus }); // non-bloquant
  } catch (err) {
    // Non-bloquant — ne pas bloquer le site si Ibrahim est down
    console.error('[notify-dzaryx] Error:', err.message);
    res.status(200).json({ ok: true, error: err.message });
  }
}
