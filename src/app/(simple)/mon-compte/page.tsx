import type { Metadata } from 'next';
import Link from 'next/link';
import { AccountSections } from '@/components/account/AccountSections';
import { AddressForm } from '@/components/account/AddressForm';
import { placeOf } from '@/lib/address';
import { requireUser } from '@/lib/auth';
import { SIMPLE_HOME } from '@/lib/navigation';

export const metadata: Metadata = { title: 'Mon compte' };

/** Compte en affichage simplifié. En affichage complet, c'est « Mon profil » (/profil). */
export default async function SimpleAccountPage() {
  const user = await requireUser();
  return (
    <div className="space-y-2">
      <p>
        <Link href={SIMPLE_HOME} className="link">
          ← Retour à mon espace
        </Link>
      </p>
      <h1 className="page-title">Mon compte</h1>
      <section className="card mt-6" aria-labelledby="adresse">
        <h2 id="adresse" className="text-xl">
          Mon adresse
        </h2>
        <p className="text-ink-soft mt-1 mb-5">
          Montrée uniquement à l’aidant dont vous avez accepté le rendez-vous. Pour l’effacer, videz la case.
        </p>
        <AddressForm id="mon-adresse" place={placeOf(user)} />
      </section>
      <AccountSections />
    </div>
  );
}
