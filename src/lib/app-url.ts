import { headers } from 'next/headers';

/**
 * Adresse publique du site, utilisée dans les liens envoyés par e-mail.
 * En production, APP_URL est obligatoire (ex. https://proxiclic.fr) : on ne se fie jamais à l'en-tête Host,
 * qu'un attaquant pourrait falsifier pour glisser un lien piégé dans un e-mail de réinitialisation.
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
