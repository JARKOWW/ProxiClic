// Où envoyer chaque membre : page d'accueil selon son rôle, retour après une action.
import type { Role } from './constants';

type HomeUser = { role: Role; simpleView: boolean };

/** Affichage simplifié : tout est sur cette seule page. */
export const SIMPLE_HOME = '/mon-espace';

export const usesSimpleView = (user: HomeUser) => user.role === 'client' && user.simpleView;

/** Première page après la connexion. */
export function homeFor(user: HomeUser): string {
  if (user.role === 'helper') return '/demandes';
  return usesSimpleView(user) ? SIMPLE_HOME : '/mes-demandes';
}

/**
 * Où aller après une action. Affichage simplifié → toujours la même page.
 * `ok` = code du message de confirmation (voir components/layout/Flash.tsx).
 */
export const afterAction = (user: HomeUser, path: string, ok: string) =>
  `${usesSimpleView(user) ? SIMPLE_HOME : path}?ok=${ok}`;
