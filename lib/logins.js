// 29/12 : connexions à l'admin (qui, quand, quel appareil, quelle ville). Appareil jamais vu → Telegram tout de suite. Côté serveur seulement.
import { supabaseAdmin } from './supabase';
import { notifyTelegram } from './telegramNotify';

const KEY = 'site:logins', esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
export function deviceOf(ua = '') {
  const os = /iPhone/.test(ua) ? 'iPhone' : /iPad/.test(ua) ? 'iPad' : /Android/.test(ua) ? 'Téléphone Android' : /Windows/.test(ua) ? 'PC Windows' : /Macintosh/.test(ua) ? 'Mac' : /Linux/.test(ua) ? 'PC Linux' : 'Appareil inconnu';
  const nav = /Edg\//.test(ua) ? 'Edge' : /OPR\//.test(ua) ? 'Opera' : /CriOS|Chrome\//.test(ua) ? 'Chrome' : /FxiOS|Firefox\//.test(ua) ? 'Firefox' : /Safari\//.test(ua) ? 'Safari' : '';
  return nav ? `${os} · ${nav}` : os;
}
export async function readLogins() {
  const { data, error } = await supabaseAdmin().from('app_kv').select('value').eq('key', KEY).maybeSingle();
  if (error) throw new Error(error.message);
  try { return JSON.parse(data?.value || '[]'); } catch { return []; }
}
/** Jamais bloquant : une panne ici n'empêche pas d'entrer. */
export async function noteLogin(req, acc, ok) {
  try {
    const place = [req.headers['x-vercel-ip-city'], req.headers['x-vercel-ip-country']].filter(Boolean).map((x) => { try { return decodeURIComponent(x); } catch { return x; } }).join(', ');
    const e = { at: Date.now(), id: acc.id, name: acc.name || acc.username || '', device: deviceOf(req.headers['user-agent']), place, ok };
    const old = await readLogins(), mine = old.filter((x) => x.id === acc.id && x.ok);
    const fresh = ok && mine.length > 0 && !mine.some((x) => x.device === e.device);
    // les essais ratés ne peuvent pas pousser les vraies connexions hors de la liste
    const next = [e, ...old], good = next.filter((x) => x.ok).slice(0, 40), bad = next.filter((x) => !x.ok).slice(0, 15);
    await supabaseAdmin().from('app_kv').upsert({ key: KEY, value: JSON.stringify([...good, ...bad].sort((a, b) => b.at - a.at)), expires_at: null, updated_at: new Date().toISOString() });
    if (fresh) await notifyTelegram(`🔐 <b>Nouvel appareil sur l'admin du site</b>\n👤 ${esc(e.name)}\n📱 ${esc(e.device)}${place ? `\n📍 ${esc(place)} (ville approximative)` : ''}\n\nC'est toi ? Rien à faire.\nSinon : Mon compte → change ton mot de passe, tous les appareils seront déconnectés.`, [[{ text: '🔑 Ouvrir Mon compte', url: 'https://fikconciergerie.com/admin/compte' }]]);
    return fresh;
  } catch (x) { console.error('[connexions]', x.message); return false; }
}
