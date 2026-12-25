import type { Metadata } from 'next';
import { RegisterForm } from '@/components/account/RegisterForm';
import { ROLES } from '@/lib/constants';

export const metadata: Metadata = { title: 'Créer un compte' };

/** ?role=client ou ?role=helper : rôle déjà coché. */
export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ role?: string }> }) {
  const { role } = await searchParams;
  const defaultRole = ROLES.find((value) => value === role);

  return (
    <>
      <h1 className="page-title">Créer un compte</h1>
      <p className="page-lead">L’inscription est gratuite et ne prend que quelques minutes.</p>
      <div className="card mt-8">
        <RegisterForm defaultRole={defaultRole} />
      </div>
    </>
  );
}
