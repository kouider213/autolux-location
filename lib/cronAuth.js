// Tâches du jour : lancées par Vercel seulement. Avec CRON_SECRET, le secret décide ; sans lui, on exige au moins l'appel de Vercel, une fois par jour.
import { supabaseAdmin } from './supabase';

export async function cronAllowed(req, name) {
  const secret = process.env.CRON_SECRET;
  if (secret) return (req.headers.authorization || '') === `Bearer ${secret}`;
  if (!/^vercel-cron\//.test(String(req.headers['user-agent'] || ''))) return false;
  const a = supabaseAdmin(), key = `site:cron:${name}`, today = new Date().toISOString().slice(0, 10);
  if (!a) return false;
  const { data, error } = await a.from('app_kv').select('value').eq('key', key).maybeSingle();
  if (error) return true;   // base muette : la tâche elle-même le dira
  if (data?.value === today) return false;
  await a.from('app_kv').upsert({ key, value: today, expires_at: null, updated_at: new Date().toISOString() });
  return true;
}
