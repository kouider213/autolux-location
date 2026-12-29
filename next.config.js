/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Balises du site avec les textes choisis depuis Dzaryx (jsx/, lib/tx.js)
  webpack: (c) => { c.resolve.alias['fik-jsx'] = require('path').join(__dirname, 'jsx'); return c; },
  images: {
    domains: ['res.cloudinary.com', 'images.unsplash.com'],
    unoptimized: true,
  },
  // Polices, logo et photo lus par pages/api/share.js
  outputFileTracingIncludes: { "/api/share": ["./assets/share/*", "./public/logo.png", "./public/hero-home.jpg"] },
  // Photos en taille d'écran : pages/api/photo.js
  async rewrites() {
    return [{ source: '/photo/:w(\\d+)/:path*', destination: '/api/photo?w=:w' }];
  },
  // Adresses tapées de tête : elles donnaient « Page introuvable »
  async redirects() {
    return [['/calculer', '/dedouanement-voiture-algerie'], ['/douane', '/dedouanement-voiture-algerie'], ['/importation', '/importation-voiture-algerie'], ['/location', '/cars'], ['/voitures', '/cars'], ['/flotte', '/cars'], ['/avis', '/reviews'], ['/immobilier', '/immo'], ['/vente', '/vente-voitures'], ['/reserver', '/reservation'], ['/ar', '/?lang=ar'], ['/en', '/?lang=en'], ['/es', '/?lang=es'], ['/fr', '/']]
      .map(([source, destination]) => ({ source, destination, permanent: false }))
      // 27/12 : importation depuis l'Europe seulement → l'ancienne page Chine mène à la page Europe
      .concat([['/investir', '/immo'], ['/importation-voiture-chine-algerie', '/importation-voiture-europe-algerie'], ['/ar/istirad/sayara-min-sin', '/ar/istirad/sayara-min-urubba'], ['/en/import/car-from-china-to-algeria', '/en/import/car-from-europe-to-algeria']].map(([source, destination]) => ({ source, destination, permanent: true })));
  },
  // PWA headers
  async headers() {
    return [
      {
        // 20/12 : protections de base (pas d'affichage du site dans une page étrangère, liens privés jamais transmis ailleurs)
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(self), payment=(), usb=()' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Content-Security-Policy', value: "frame-ancestors 'self'; base-uri 'self'; object-src 'none'" },
        ],
      },
      {
        source: '/:page(admin|login|reset-password|suivi|suivi-sejour|suivi-dossier|suivi-import|avis)/:rest*',
        headers: [
          { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
        ],
      },
      {
        source: '/fonts/:file*',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }],
      },
      {
        source: '/manifest.json',
        headers: [{ key: 'Content-Type', value: 'application/manifest+json' }],
      },
    ];
  },
};

module.exports = nextConfig;
