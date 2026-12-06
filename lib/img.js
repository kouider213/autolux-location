// Photos Supabase servies en taille d'écran (webp auto si le navigateur l'accepte) au lieu de l'original :
// accueil 3,2 Mo → ~0,7 Mo, et beaucoup moins de quota Supabase consommé. Toute autre adresse est rendue telle quelle.
export function thumb(url, width = 800, quality = 70) {
  if (!url || typeof url !== 'string') return url;
  const m = url.match(/^(https:\/\/[a-z0-9]+\.supabase\.co\/storage\/v1)\/object\/public\/([^?#]+)$/);
  if (m) return `${m[1]}/render/image/public/${m[2]}?width=${width}&quality=${quality}`;
  // Cloudinary (photos partenaires) : l'original pèse jusqu'à 800 Ko → format auto (webp/avif), qualité auto, largeur limitée.
  const c = url.match(/^(https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/)(?!(?:[a-z]{1,2}_[^/]*,?)+\/)(.+)$/);
  return c ? `${c[1]}f_auto,q_auto,c_limit,w_${width}/${c[2]}` : url;
}
