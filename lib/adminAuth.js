// 13/11 : routes d'administration fermées au public (avant : n'importe qui pouvait accepter/refuser une réservation,
// modifier une résa, les pages légales, uploader…). Autorisé = session admin du site (profil) OU Dzaryx (jeton interne).
import { createClient } from '@supabase/supabase-js';

export async function isAdminRequest(req) {
  const internal = req.headers['x-internal-token'];
  if (internal && process.env.INTERNAL_API_TOKEN && internal === process.env.INTERNAL_API_TOKEN) return true;
  const token = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '').trim();
  if (!token) return false;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, service = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !anon || !service) return false;
  const { data } = await createClient(url, anon).auth.getUser(token);
  if (!data?.user) return false;
  const { data: prof } = await createClient(url, service, { auth: { persistSession: false } }).from('profiles').select('id').eq('id', data.user.id).maybeSingle();
  return !!prof;
}

export async function requireAdmin(req, res) {
  if (await isAdminRequest(req)) return true;
  res.status(401).json({ error: 'non autorisé — reconnecte-toi à l\'admin' });
  return false;
}

/** Admin principal seulement (ou Dzaryx). Renvoie { id, internal } ou null après avoir répondu. */
export async function requireOwner(req, res) {
  const internal = req.headers['x-internal-token'];
  if (internal && process.env.INTERNAL_API_TOKEN && internal === process.env.INTERNAL_API_TOKEN) return { internal: true };
  const token = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '').trim();
  const { data } = token ? await createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY).auth.getUser(token) : { data: null };
  if (!data?.user) { res.status(401).json({ error: 'Session expirée, reconnectez-vous.' }); return null; }
  const { data: p } = await createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } }).from('profiles').select('id, is_super').eq('id', data.user.id).maybeSingle();
  if (!p?.is_super) { res.status(403).json({ error: 'Réservé à l’administrateur principal.' }); return null; }
  return { id: p.id, email: data.user.email };
}
