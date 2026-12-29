// 28/12 : tout ce qui change une page publique depuis l'espace admin prévient le site tout seul (voiture, photo, avis, blog, réglages…).
// Avant, chaque page de l'admin devait y penser : la location, les packs, les avis et le blog ne le faisaient pas.
// La même table existe côté Dzaryx (backend/src/integrations/site-sync.ts).
export const KIND_OF = {
  cars: 'car', car_photos: 'car', vehicles_for_sale: 'sale', vehicle_sale_photos: 'sale', properties: 'property', property_photos: 'property',
  packs: 'pack', pack_photos: 'pack', reviews: 'review', blog_posts: 'blog', site_settings: 'settings', site_faq: 'settings', site_conditions: 'settings', legal_pages: 'settings',
};
export function kindOfWrite(url, method) {
  if (!method || /^(GET|HEAD|OPTIONS)$/i.test(method)) return null;
  const m = /\/rest\/v1\/([a-z_]+)(?:\?|$)/.exec(String(url));
  return (m && KIND_OF[m[1]]) || null;
}

const timers = {};
/** fetch() du client Supabase : après une écriture réussie dans l'admin, les pages concernées sont refaites (une seule fois par rafale). */
export const watchedFetch = async (input, init) => {
  // Demande, dossier, importation ou écriture de comptes effacés dans l'admin : copiés d'abord dans la corbeille. Copie ratée = rien n'est effacé.
  const gone = typeof window !== 'undefined' && window.location.pathname.startsWith('/admin') && /^DELETE$/i.test(init?.method || '') && /\/rest\/v1\/(client_leads|dossiers|import_orders|cash_entries|reviews)\?(?:.*&)?id=eq\.([\w-]+)/.exec(String(input?.url || input));
  if (gone) {
    const auth = new Headers(init.headers).get('authorization');
    const c = await fetch('/api/admin-history', { method: 'POST', headers: { 'Content-Type': 'application/json', ...(auth ? { Authorization: auth } : {}) }, body: JSON.stringify({ action: 'bin', table: gone[1], ids: [gone[2]] }) }).catch(() => null);
    if (!c?.ok) return new Response(JSON.stringify({ message: 'copie dans la corbeille impossible, rien n’a été effacé. Réessayez.' }), { status: 503, headers: { 'Content-Type': 'application/json' } });
  }
  const r = await fetch(input, init);
  try {
    const kind = r.ok && typeof window !== 'undefined' && window.location.pathname.startsWith('/admin') && kindOfWrite(input?.url || input, init?.method);
    if (kind) {
      const auth = new Headers(init.headers).get('authorization');
      clearTimeout(timers[kind]);
      timers[kind] = setTimeout(() => {
        fetch('/api/refresh', { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json', ...(auth ? { Authorization: auth } : {}) }, body: JSON.stringify({ kind }) }).catch(() => {});
      }, 900);
    }
  } catch { /* jamais bloquant */ }
  return r;
};
