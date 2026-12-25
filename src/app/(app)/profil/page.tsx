import type { Metadata } from 'next';
import { AccountSections } from '@/components/account/AccountSections';
import { MyGrade } from '@/components/account/MyGrade';
import { ProfileForm } from '@/components/account/ProfileForm';
import { requireUser } from '@/lib/auth';
import { communesFor } from '@/lib/communes';
import { ROLE_NAMES } from '@/lib/constants';
import { formatDate } from '@/lib/format';
import { helperStats } from '@/lib/stats';

export const metadata: Metadata = { title: 'Mon profil' };

/** Mon profil : résumé, grade (aidant), formulaire, mot de passe, données, suppression. */
export default async function ProfilePage() {
  const user = await requireUser();
  const cities = (await communesFor(user.postalCode)).map((commune) => commune.name);

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="page-title">Mon profil</h1>
      <p className="page-lead">
        Les autres membres voient uniquement votre prénom, l’initiale de votre nom, votre quartier et votre
        présentation.
      </p>

      <dl className="bg-brand-100 mt-6 grid gap-x-6 gap-y-2 rounded-2xl p-5 sm:grid-cols-3">
        <div>
          <dt className="text-ink-soft text-sm">Type de compte</dt>
          <dd className="font-bold">{ROLE_NAMES[user.role]}</dd>
        </div>
        <div>
          <dt className="text-ink-soft text-sm">Adresse e-mail</dt>
          <dd className="font-bold break-all">{user.email}</dd>
        </div>
        <div>
          <dt className="text-ink-soft text-sm">Membre depuis le</dt>
          <dd className="font-bold">{formatDate(user.createdAt)}</dd>
        </div>
      </dl>

      {user.role === 'helper' && <MyGrade userId={user.id} stats={await helperStats(user.id)} />}

      <div className="card mt-6">
        <ProfileForm user={user} cities={cities} />
      </div>
      <AccountSections />
    </div>
  );
}
