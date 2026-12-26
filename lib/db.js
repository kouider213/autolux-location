// Lecture de la base pour les pages publiques : seulement la partie « requêtes » de Supabase.
// La partie connexion (compte, temps réel, fichiers : ~45 Ko compressés) reste dans lib/supabase.js, pour l'admin et /login.
import { PostgrestClient } from '@supabase/postgrest-js';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

export const supabase = url && key
  ? new PostgrestClient(`${url.replace(/\/$/, '')}/rest/v1`, { headers: { apikey: key, Authorization: `Bearer ${key}` } })
  : null;
