import type { BookingStatus } from './constants';

export const ADDRESS_MAX_LENGTH = 200;

/** Un rendez-vous que personne n'a marqué comme effectué ne doit pas laisser l'adresse visible indéfiniment. */
export const ADDRESS_DAYS_AFTER_VISIT = 7;

/** L'aidant voit l'adresse du demandeur seulement si le rendez-vous est confirmé, et jusqu'à 7 jours après sa date. */
export const helperSeesAddress = (booking: { status: BookingStatus; scheduledAt: Date }) =>
  booking.status === 'confirmed' &&
  booking.scheduledAt.getTime() > Date.now() - ADDRESS_DAYS_AFTER_VISIT * 86_400_000;
