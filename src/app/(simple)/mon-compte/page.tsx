import type { Metadata } from 'next';
import Link from 'next/link';
import { AccountSections } from '@/components/AccountSections';
import { AddressForm } from '@/components/AddressForms';
import { requireUser, SIMPLE_HOME } from '@/lib/auth';

export const metadata: Metadata = { title: 'Mon compte' };

/** Gestion du compte en affichage simplifié (l'affichage complet l'a dans « Mon profil »). */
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
        <AddressForm id="mon-adresse" place={{ address: user.address, postalCode: user.postalCode, city: user.city }} />
      </section>
      <AccountSections />
    </div>
  );
}
