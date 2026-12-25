import { legalInfo } from '@/lib/legal';

/**
 * Au démarrage du serveur de production : signale dans les journaux les réglages manquants.
 * Le site démarre quand même, mais une page légale incomplète ou des e-mails non envoyés se voient tout de suite.
 */
const REQUIRED = {
  SESSION_SECRET: 'clé de signature des sessions',
  DATABASE_URL: 'adresse de la base de données',
  APP_URL: 'adresse publique du site, utilisée dans les liens des e-mails',
  BREVO_API_KEY: 'envoi des e-mails (confirmation, mot de passe oublié)',
  EMAIL_FROM: 'adresse d’expédition des e-mails',
  CRON_SECRET: 'protection de la purge quotidienne des données',
  LEGAL_EDITOR_NAME: 'mentions légales : éditeur',
  LEGAL_PUBLICATION_DIRECTOR: 'mentions légales : directeur de la publication',
  LEGAL_CONTACT_EMAIL: 'mentions légales et signalements : e-mail de contact',
  LEGAL_HOST_PHONE: 'mentions légales : téléphone de l’hébergeur',
  LEGAL_TURSO_DPA: 'politique de confidentialité : contrat de données de Turso (offre payante)',
} as const;

export function register() {
  if (process.env.NODE_ENV !== 'production') return;
  const onTurso = legalInfo().tursoLocation !== null;
  const missing = Object.entries(REQUIRED).filter(
    ([name]) => !process.env[name]?.trim() && (name !== 'LEGAL_TURSO_DPA' || onTurso),
  );
  if (missing.length === 0) return;
  console.warn(
    `⚠ Réglages manquants (voir DEPLOIEMENT.md) :\n${missing.map(([name, use]) => `  - ${name} : ${use}`).join('\n')}`,
  );
}
