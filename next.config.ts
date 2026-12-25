// Réglages de Next.js. La protection contre les scripts étrangers (CSP) est dans src/proxy.ts.
import type { NextConfig } from 'next';

/** En-têtes de sécurité envoyés avec chaque page. */
const securityHeaders = [
  // Le site ne peut pas être affiché dans un autre site.
  { key: 'X-Frame-Options', value: 'DENY' },
  // Le navigateur ne devine pas le type des fichiers.
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  // Les autres sites voient d'où vient le visiteur (le domaine), pas la page exacte.
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  // Caméra, micro, position : jamais demandés.
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
  // HTTPS obligatoire pendant 2 ans. Sans effet en local.
  { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' },
  // Une fenêtre ouverte depuis un autre site ne peut pas agir sur celle-ci.
  { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
];

const nextConfig: NextConfig = {
  // N'annonce pas « Next.js » dans les réponses.
  poweredByHeader: false,
  // Un avis = jusqu'à 3 photos de 900 Ko. Lié à REVIEW_PHOTO_MAX_… (lib/constants.ts).
  experimental: { serverActions: { bodySizeLimit: '4mb' } },
  async headers() {
    return [{ source: '/:path*', headers: securityHeaders }];
  },
};

export default nextConfig;
