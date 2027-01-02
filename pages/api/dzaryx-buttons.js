// 15/11 : Dzaryx envoie ses choix « 1️⃣ … 2️⃣ … » avec de VRAIS boutons via ce bot (Kouider : « comme sur les notifs FIK,
// cliquer au lieu de taper 1 ou 2 »). Seul Dzaryx (jeton interne) peut l'appeler. Clic → /api/telegram-notif (dz:…).
import { requireAdmin } from '../../lib/adminAuth';
import { notifyTelegram, tgCall, TG_CHAT } from '../../lib/telegramNotify';

const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end();
  if (!(await requireAdmin(req, res))) return;
  const { text, buttons, video } = req.body || {};
  const btns = (Array.isArray(buttons) ? buttons : []).filter(b => b && typeof b.text === 'string' && /^(?:dz:[a-z0-9]{1,16}:[1-5]|bk:dep:[0-9a-f-]{36})$/.test(String(b.data))).slice(0, 5);
  // 26/11 : sans bouton = simple message (réponses du Dzaryx de secours)
  if (!text) return res.status(400).json({ ok: false, error: 'text requis' });
  // 01/12 : pub prête → la VIDÉO avec ses boutons dans le même message (avant : vidéo dans le chat Dzaryx, boutons ici)
  if (typeof video === 'string' && /^https:\/\/[a-z0-9-]+\.supabase\.co\/storage\/v1\/object\/public\//.test(video)) {
    const kb = btns.length ? { inline_keyboard: btns.map(b => [{ text: b.text.slice(0, 60), callback_data: b.data }]) } : undefined;
    const v = await tgCall('sendVideo', { chat_id: TG_CHAT, video, caption: esc(String(text).slice(0, 1000)), parse_mode: 'HTML', supports_streaming: true, ...(kb ? { reply_markup: kb } : {}) });
    if (v?.ok) return res.status(200).json({ ok: true, video: true });
    console.error('[dzaryx-buttons] sendVideo', v?.description);   // vidéo refusée → message à boutons classique
  }
  const r = await notifyTelegram(esc(String(text).slice(0, 3500)), btns.length ? btns.map(b => [{ text: b.text.slice(0, 60), data: b.data }]) : undefined);
  return res.status(r?.ok ? 200 : 502).json({ ok: !!r?.ok });
}
