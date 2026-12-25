import { NextResponse, type NextRequest } from 'next/server';

/**
 * Passe avant chaque page. Pose la règle de sécurité CSP : seuls NOS scripts ont le droit de tourner.
 * Un code secret (nonce) change à chaque visite ; Next.js le met tout seul sur ses scripts.
 * Brancher un service extérieur (carte, statistiques…) = l'autoriser ici, sinon il est bloqué.
 */
export function proxy(request: NextRequest) {
  const nonce = Buffer.from(crypto.randomUUID()).toString('base64');
  const isDev = process.env.NODE_ENV === 'development';
  const csp = [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${isDev ? " 'unsafe-eval'" : ''}`,
    // Attributs style="…" autorisés (barres de notes) : un style n'exécute pas de code.
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' blob: data:",
    "font-src 'self'",
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    ...(isDev ? [] : ['upgrade-insecure-requests']),
  ].join('; ');

  // Dans la requête : pour que Next.js lise le nonce. Dans la réponse : pour le navigateur.
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set('x-nonce', nonce);
  requestHeaders.set('Content-Security-Policy', csp);

  const response = NextResponse.next({ request: { headers: requestHeaders } });
  response.headers.set('Content-Security-Policy', csp);
  return response;
}

// Pages seulement : ni API, ni fichiers statiques, ni préchargement des liens.
export const config = {
  matcher: [
    {
      source: '/((?!api|_next/static|_next/image|favicon.ico|icon.png|apple-icon.png).*)',
      missing: [
        { type: 'header', key: 'next-router-prefetch' },
        { type: 'header', key: 'purpose', value: 'prefetch' },
      ],
    },
  ],
};
