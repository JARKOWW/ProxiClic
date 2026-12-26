import Link from 'next/link';
import { blockUser, unblockUser } from '@/actions/admin';
import { SubmitButton } from '@/components/ui/SubmitButton';
import { MEMBERS_SHOWN, type AdminMember } from '@/lib/admin';
import { isAdmin } from '@/lib/auth';
import { ROLE_NAMES } from '@/lib/constants';
import { formatDate, formatRelative } from '@/lib/format';
import { DeleteUserForm } from './DeleteUserForm';

type Props = { members: AdminMember[]; search: string; onlyBlocked: boolean };

/** Membres : recherche, suspendre, supprimer. */
export function MembersSection({ members, search, onlyBlocked }: Props) {
  return (
    <section aria-labelledby="membres" className="mt-10">
      <h2 id="membres" className="text-3xl">
        Membres
      </h2>
      {/* Formulaire GET : la recherche va dans l'adresse (?q=…&vue=suspendus). */}
      <form className="mt-4 flex flex-wrap items-end gap-3" role="search">
        <label className="min-w-60 flex-1">
          <span className="label">Rechercher (nom, e-mail, ville)</span>
          <input name="q" defaultValue={search} className="input" />
        </label>
        <label className="flex min-h-12 items-center gap-2 font-bold">
          <input type="checkbox" name="vue" value="suspendus" defaultChecked={onlyBlocked} className="h-5 w-5" />
          Suspendus seulement
        </label>
        <button type="submit" className="btn btn-primary">
          Rechercher
        </button>
      </form>
      <p className="text-ink-soft mt-3 text-sm">
        {members.length === MEMBERS_SHOWN
          ? `Les ${MEMBERS_SHOWN} plus récents sont affichés : affinez la recherche.`
          : `${members.length} résultat(s).`}
      </p>
      <ul className="mt-4 space-y-3">
        {members.map((member) => (
          <MemberCard key={member.id} member={member} />
        ))}
      </ul>
    </section>
  );
}

function MemberCard({ member }: { member: AdminMember }) {
  const name = `${member.firstName} ${member.lastName}`;
  // Un admin ne peut ni suspendre ni supprimer un autre admin.
  const isProtected = isAdmin(member);

  return (
    <li className="card p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-lg font-bold">
            {name}{' '}
            <span className="text-ink-soft text-base font-normal">
              · {ROLE_NAMES[member.role]} · {member.neighborhood}, {member.city}
            </span>
          </p>
          <p className="break-all">{member.email}</p>
          <p className="text-ink-soft text-sm">
            N° {member.id} · inscrit le {formatDate(member.createdAt)} · dernière connexion :{' '}
            {member.lastLoginAt ? formatRelative(member.lastLoginAt) : 'jamais'}
            {member.role === 'helper' && (
              <>
                {' · '}
                <Link href={`/aidants/${member.id}`} className="link">
                  profil public
                </Link>
              </>
            )}
          </p>
          <p className="mt-2 flex flex-wrap gap-2">
            {!member.emailVerifiedAt && <span className="badge bg-warn-bg text-warn-ink">E-mail non confirmé</span>}
            {member.blockedAt && (
              <span className="badge bg-brand-700 text-white">Suspendu le {formatDate(member.blockedAt)}</span>
            )}
            {isProtected && <span className="badge bg-mute-bg text-mute-ink">Administrateur</span>}
          </p>
        </div>
        {!isProtected && <BlockButton member={member} name={name} />}
      </div>
      {!isProtected && <DeleteUserForm userId={member.id} name={name} />}
    </li>
  );
}

/** « Suspendre », ou « Réactiver » s'il est déjà suspendu. */
export function BlockButton({ member, name }: { member: Pick<AdminMember, 'id' | 'blockedAt'>; name: string }) {
  const blocked = !!member.blockedAt;
  return (
    <form action={(blocked ? unblockUser : blockUser).bind(null, member.id)}>
      <SubmitButton
        className="btn btn-quiet min-h-10 py-1.5 text-sm"
        confirm={
          blocked ? undefined : `Suspendre le compte de ${name} ? Ses demandes et rendez-vous en cours seront annulés.`
        }
      >
        {blocked ? 'Réactiver' : 'Suspendre'}
      </SubmitButton>
    </form>
  );
}
