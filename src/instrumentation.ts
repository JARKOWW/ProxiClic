import { legalInfo } from '@/lib/legal';

/** Réglages attendus en production, et à quoi ils servent. */
const REQUIRED = {
  SESSION_SECRET: 'clé de signature des sessions',
  DATABASE_URL: 'adresse de la base de données',
  APP_URL: 'adresse publique du site, utilisée dans les liens des e-mails',
  BREVO_API_KEY: 'envoi des e-mails (confirmation, mot de passe oublié, notifications)',
  EMAIL_FROM: 'adresse d’expédition des e-mails',
  CRON_SECRET: 'protection de la purge quotidienne des données',
  LEGAL_EDITOR_NAME: 'mentions légales : éditeur',
  LEGAL_PUBLICATION_DIRECTOR: 'mentions légales : directeur de la publication',
  LEGAL_CONTACT_EMAIL: 'mentions légales et signalements : e-mail de contact',
  LEGAL_HOST_PHONE: 'mentions légales : téléphone de l’hébergeur',
  LEGAL_TURSO_DPA: 'politique de confidentialité : contrat de données de Turso (offre payante)',
} as const;

/** Lancé une fois au démarrage du serveur : écrit dans les journaux les réglages oubliés. Ne bloque rien. */
export function register() {
  if (process.env.NODE_ENV !== 'production') return;

  const onTurso = legalInfo().tursoLocation !== null;
  const missing = Object.entries(REQUIRED).filter(([name]) => {
    if (name === 'LEGAL_TURSO_DPA' && !onTurso) return false;
    return !process.env[name]?.trim();
  });
  if (missing.length === 0) return;

  const list = missing.map(([name, use]) => `  - ${name} : ${use}`).join('\n');
  console.warn(`⚠ Réglages manquants (voir DEPLOIEMENT.md) :\n${list}`);
}
