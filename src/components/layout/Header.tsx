import Link from 'next/link';
import { logout } from '@/actions/auth';
import { setSimpleView } from '@/actions/profile';
import { isAdmin, type SessionUser } from '@/lib/auth';
import { SIMPLE_HOME, usesSimpleView } from '@/lib/navigation';
import { openReportCount } from '@/lib/reports';
import { hasDemoData } from '@/lib/stats';
import { Logo } from './Logo';
import { NavLink } from './NavLink';
import { RoleSync } from './RoleSync';
import { VerifyEmailBanner } from './VerifyEmailBanner';

type Props = {
  user: SessionUser | null;
  /** Nombre de messages non lus. */
  unread?: number;
};

/** Haut de toutes les pages : bandeaux, logo, menu, boutons de compte. */
export async function Header({ user, unread = 0 }: Props) {
  const demo = await hasDemoData();
  const simple = !!user && usesSimpleView(user);
  const openReports = isAdmin(user) ? await openReportCount() : 0;
  const links = user ? menuFor(user, simple, unread, openReports) : [];

  return (
    <>
      {demo && (
        <p role="note" className="bg-ink px-4 py-2 text-center text-sm font-bold text-white">
          Site de démonstration : les membres, les avis et les chiffres affichés sont fictifs.
        </p>
      )}
      {user && !user.emailVerifiedAt && <VerifyEmailBanner email={user.email} />}

      <header className="top-0 z-40 px-3 pt-3 sm:px-4 lg:sticky">
        <RoleSync role={user?.role ?? null} simple={simple} />
        <div className="shadow-soft mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-x-6 gap-y-3 rounded-[2rem] border border-white/70 bg-white/55 px-4 py-2.5 backdrop-blur-2xl backdrop-saturate-150 sm:px-5">
          <Logo href={simple ? SIMPLE_HOME : undefined} />

          {links.length > 0 && (
            <nav aria-label="Navigation principale" className="order-3 w-full lg:order-none lg:w-auto">
              <ul className="flex flex-wrap gap-1">
                {links.map((link) => (
                  <li key={link.href}>
                    <NavLink href={link.href} badge={link.badge} badgeLabel={link.badgeLabel} live={link.live}>
                      {link.label}
                    </NavLink>
                  </li>
                ))}
              </ul>
            </nav>
          )}

          {user ? <MemberButtons user={user} simple={simple} /> : <VisitorButtons />}
        </div>
      </header>
    </>
  );
}

// ─── Menu ───

type MenuItem = { href: string; label: string; badge?: number; badgeLabel?: [string, string]; live?: boolean };

/** Liens du menu. Affichage simplifié : aucun, tout est déjà sur une seule page. */
function menuFor(user: SessionUser, simple: boolean, unread: number, openReports: number): MenuItem[] {
  const home: MenuItem =
    user.role === 'helper'
      ? { href: '/demandes', label: 'Demandes' }
      : { href: '/mes-demandes', label: 'Mes demandes' };
  const links: MenuItem[] = simple
    ? []
    : [
        home,
        { href: '/rendez-vous', label: 'Rendez-vous' },
        { href: '/messages', label: 'Messages', badge: unread, live: true },
        { href: '/profil', label: 'Mon profil' },
      ];
  if (isAdmin(user)) {
    links.push({
      href: '/admin',
      label: 'Administration',
      badge: openReports,
      badgeLabel: ['signalement à traiter', 'signalements à traiter'],
    });
  }
  return links;
}

// ─── Boutons de droite ───

function MemberButtons({ user, simple }: { user: SessionUser; simple: boolean }) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <span className="text-ink-soft hidden 2xl:inline">Bonjour, {user.firstName}</span>
      {user.role === 'client' && !simple && (
        <form action={setSimpleView.bind(null, true)}>
          <button type="submit" className="btn btn-secondary px-4 sm:px-6">
            Affichage simplifié
          </button>
        </form>
      )}
      <form action={logout}>
        <button type="submit" className="btn btn-quiet px-4 sm:px-6">
          <span className="sm:hidden">Quitter</span>
          <span className="hidden sm:inline">Se déconnecter</span>
        </button>
      </form>
    </div>
  );
}

function VisitorButtons() {
  return (
    <div className="flex items-center gap-2">
      <Link href="/connexion" className="btn btn-secondary">
        Se connecter
      </Link>
      <Link href="/inscription" className="btn btn-primary hidden sm:inline-flex">
        Créer un compte
      </Link>
    </div>
  );
}
