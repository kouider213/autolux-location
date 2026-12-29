// Réglages lus par l'image de partage (/api/og). Base muette ou lente : l'image d'origine part quand même.
import { supabase } from './db';
import { cleanRules } from './rules';
export async function ownRules() {
  try {
    const { data } = await Promise.race([supabase.from('site_settings').select('content').eq('id', 1).single(), new Promise((_, ko) => { setTimeout(() => ko(new Error('lent')), 2500); })]);
    return { rules: cleanRules(data?.content?.rules, data?.content?.agencies, data?.content?.partner_rules), tx: data?.content?.tx };
  } catch { return { rules: null, tx: null }; }
}
