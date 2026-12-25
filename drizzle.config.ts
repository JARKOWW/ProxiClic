// Réglages de drizzle-kit : npm run db:generate (nouvelle migration) et npm run db:studio (voir la base).
import { defineConfig } from 'drizzle-kit';

try {
  process.loadEnvFile();
} catch {
  // Pas de .env : les variables sont déjà là.
}

export default defineConfig({
  schema: './src/db/schema.ts',
  out: './drizzle',
  dialect: 'sqlite',
  dbCredentials: { url: process.env.DATABASE_URL ?? 'file:./data/proxitech.db' },
});
