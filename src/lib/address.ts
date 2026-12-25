// Adresse du demandeur : qui la voit, et jusqu'à quand.
import type { BookingStatus } from './constants';
import { DAY } from './time';

/** L'adresse redevient cachée 7 jours après la visite, même si personne n'a cliqué sur « effectué ». */
export const ADDRESS_DAYS_AFTER_VISIT = 7;

/** L'aidant voit l'adresse ? Oui si le rendez-vous est confirmé et pas trop vieux. Sinon non. */
export const helperSeesAddress = (booking: { status: BookingStatus; scheduledAt: Date }) =>
  booking.status === 'confirmed' && booking.scheduledAt.getTime() > Date.now() - ADDRESS_DAYS_AFTER_VISIT * DAY;

export type Place = { address: string | null; postalCode: string; city: string };

/** Garde seulement l'adresse d'un membre : le reste du compte ne part pas dans le navigateur. */
export const placeOf = ({ address, postalCode, city }: Place): Place => ({ address, postalCode, city });
