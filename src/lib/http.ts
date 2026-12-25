// Ce qu'on lit dans la requête (IP, adresse du site, site d'origine) et réponses JSON des routes /api.
import { headers } from 'next/headers';
import { NextResponse } from 'next/server';

// ─── Lire la requête ───

/**
 * IP du visiteur. Sur Vercel, fiable. Sur un VPS, nginx doit écraser l'en-tête (voir DEPLOIEMENT.md),
 * sinon un visiteur peut mentir sur son IP et contourner les limites.
 */
export async function clientIp(): Promise<string> {
  const h = await headers();
  return h.get('x-real-ip')?.trim() || h.get('x-forwarded-for')?.split(',')[0]?.trim() || 'inconnue';
}

/**
 * Adresse du site pour les liens des e-mails. En production, APP_URL est obligatoire :
 * l'en-tête Host peut être falsifié pour piéger un lien « mot de passe oublié ».
 */
export async function appUrl(): Promise<string> {
  const configured = process.env.APP_URL?.trim().replace(/\/+$/, '');
  if (configured) return configured;
  if (process.env.NODE_ENV === 'production') {
    throw new Error('APP_URL est manquant : indiquez l’adresse publique du site (ex. https://proxiclic.fr).');
  }
  const h = await headers();
  return `http://${h.get('host') ?? 'localhost:3000'}`;
}

/** L'appel vient bien de notre site, pas d'un autre ? */
export function sameOrigin(request: Request): boolean {
  const origin = request.headers.get('origin');
  if (!origin) return request.headers.get('sec-fetch-site') !== 'cross-site';
  try {
    return new URL(origin).host === (request.headers.get('x-forwarded-host') ?? request.headers.get('host'));
  } catch {
    return false;
  }
}

// ─── Répondre en JSON ───

/** Données personnelles : jamais gardées en cache. */
export const NO_STORE = { 'Cache-Control': 'no-store' };

export const jsonError = (error: string, status: number) => NextResponse.json({ error }, { status });
