// Photos Supabase servies en taille d'écran par notre propre site (/photo, voir pages/api/photo.js) :
// plus léger, et sans dépendre du redimensionnement Supabase (coupé le 19/12). Toute autre adresse est rendue telle quelle.
export function thumb(url, width = 800) {
  if (!url || typeof url !== 'string') return url;
  const m = url.match(/^https:\/\/[a-z0-9]+\.supabase\.co\/storage\/v1\/object\/public\/([^?#]+\.(?:jpe?g|png|webp))$/i);
  if (m) return `/photo/${width}/${m[1]}`;
  // Cloudinary (photos partenaires) : l'original pèse jusqu'à 800 Ko → format auto (webp/avif), qualité auto, largeur limitée.
  const c = url.match(/^(https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/)(?!(?:[a-z]{1,2}_[^/]*,?)+\/)(.+)$/);
  return c ? `${c[1]}f_auto,q_auto,c_limit,w_${width}/${c[2]}` : url;
}
