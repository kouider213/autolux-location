/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  images: {
    domains: ['res.cloudinary.com', 'images.unsplash.com'],
    unoptimized: true,
  },
  // Photos en taille d'écran : pages/api/photo.js
  async rewrites() {
    return [{ source: '/photo/:w(\\d+)/:path*', destination: '/api/photo?w=:w' }];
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
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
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
