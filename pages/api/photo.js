// Photos du site en taille d'écran (19/12) : Supabase a coupé son redimensionnement et les voitures n'avaient plus de photo.
// Adresse publique : /photo/<largeur>/<dossier>/<fichier> (règle dans next.config.js). Gardée 30 jours par le réseau du site.
// Le moindre souci → photo d'origine : jamais d'image cassée.
const SIZES = [200, 500, 700, 1000, 1200];
const BASE = `${process.env.NEXT_PUBLIC_SUPABASE_URL || ''}/storage/v1/object/public/`;

export default async function handler(req, res) {
  const path = [].concat(req.query.path || []).join('/'), want = Number(req.query.w) || 700;
  if (!/^[\w-]+(\/[\w.()%+ -]+)+\.(jpe?g|png|webp)$/i.test(path) || path.includes('..')) return res.status(404).end();
  const url = BASE + path.split('/').map((p) => encodeURIComponent(p)).join('/'), width = SIZES.find((s) => s >= want) || 1200;
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(8000) });
    if (r.status === 400 || r.status === 404) return res.status(404).end();
    if (!r.ok) throw new Error(`photo ${r.status}`);
    const sharp = (await import('sharp')).default;
    const out = await sharp(Buffer.from(await r.arrayBuffer())).rotate().resize({ width, withoutEnlargement: true }).webp({ quality: 74 }).toBuffer();
    res.setHeader('Content-Type', 'image/webp');
    res.setHeader('Cache-Control', 'public, max-age=2592000, s-maxage=2592000, stale-while-revalidate=86400');
    return res.status(200).send(out);
  } catch (e) {
    console.error('[photo]', path, e.message);
    res.setHeader('Cache-Control', 'public, max-age=60');
    return res.redirect(302, url);
  }
}
