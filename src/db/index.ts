import { createClient, type Client } from '@libsql/client';
import { drizzle } from 'drizzle-orm/libsql';
import * as schema from './schema';

// Nettoyage des erreurs de saisie fréquentes dans l'interface de l'hébergeur : espaces, retour à la ligne,
// guillemets copiés autour de la valeur.
const clean = (value: string | undefined) => value?.trim().replace(/^(['"])(.*)\1$/, '$2').trim() || undefined;

const url = clean(process.env.DATABASE_URL);
if (!url) {
  throw new Error("DATABASE_URL est manquant. Copiez .env.example vers .env et renseignez-le.");
}
if (!/^(file|libsql|https?|wss?):/.test(url)) {
  throw new Error('DATABASE_URL doit commencer par file:, libsql:// ou https:// (ex. libsql://ma-base.turso.io).');
}
/** Jeton Turso : dans DATABASE_AUTH_TOKEN, ou à la fin de l'adresse (?authToken=…). */
const authToken = clean(process.env.DATABASE_AUTH_TOKEN ?? process.env.TURSO_AUTH_TOKEN);

// En développement, on réutilise la même connexion entre deux rechargements à chaud.
const globalForDb = globalThis as unknown as { __proxitechClient?: Client };
export const client = globalForDb.__proxitechClient ?? createClient({ url, authToken });
if (process.env.NODE_ENV !== 'production') globalForDb.__proxitechClient = client;

export const db = drizzle(client, { schema });
export { schema };
