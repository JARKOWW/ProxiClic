// Connexion à la base (SQLite en local, Turso en ligne). Partout ailleurs : import { db } from '@/db'.
import { createClient, type Client } from '@libsql/client';
import { drizzle } from 'drizzle-orm/libsql';
import * as schema from './schema';

// ─── Réglages ───

/** Enlève les erreurs de copier-coller : espaces, guillemets autour de la valeur. */
const clean = (value: string | undefined) =>
  value
    ?.trim()
    .replace(/^(['"])(.*)\1$/, '$2')
    .trim() || undefined;

const url = clean(process.env.DATABASE_URL);
if (!url) {
  throw new Error('DATABASE_URL est manquant. Copiez .env.example vers .env et renseignez-le.');
}
if (!/^(file|libsql|https?|wss?):/.test(url)) {
  throw new Error('DATABASE_URL doit commencer par file:, libsql:// ou https:// (ex. libsql://ma-base.turso.io).');
}
/** Jeton Turso. Peut aussi être à la fin de l'adresse (?authToken=…). */
const authToken = clean(process.env.DATABASE_AUTH_TOKEN ?? process.env.TURSO_AUTH_TOKEN);

// ─── Connexion ───

// En développement, Next.js recharge ce fichier sans arrêt : on garde la même connexion.
const globalForDb = globalThis as unknown as { __proxitechClient?: Client };
export const client = globalForDb.__proxitechClient ?? createClient({ url, authToken });
if (process.env.NODE_ENV !== 'production') globalForDb.__proxitechClient = client;

export const db = drizzle(client, { schema });
export { schema };
