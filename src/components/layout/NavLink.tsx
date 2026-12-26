'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { MESSAGES_READ_EVENT } from '@/lib/events';
import { pluralize } from '@/lib/format';

const REFRESH_EVERY_MS = 10_000;

type Props = {
  href: string;
  /** Nombre affiché au départ, calculé par le serveur. */
  badge?: number;
  /** Ce que compte la pastille, lu à voix haute : [un seul, plusieurs]. */
  badgeLabel?: [string, string];
  /** true = la pastille se met à jour toute seule. */
  live?: boolean;
  children: React.ReactNode;
};

/** Lien du menu. Rouge si on est sur la page. */
export function NavLink({
  href,
  badge = 0,
  badgeLabel = ['message non lu', 'messages non lus'],
  live = false,
  children,
}: Props) {
  const pathname = usePathname();
  const active = pathname === href || pathname.startsWith(`${href}/`);
  const unread = useUnreadCount(badge, live, pathname);
  const count = live ? unread : badge;

  return (
    <Link
      href={href}
      aria-current={active ? 'page' : undefined}
      className={`flex min-h-12 items-center gap-2 rounded-full px-4 font-bold no-underline transition-colors ${
        active ? 'bg-brand-700 text-white' : 'text-ink hover:bg-brand-100'
      }`}
    >
      {children}
      {count > 0 && (
        <span
          className={`flex h-7 min-w-7 items-center justify-center rounded-full px-1.5 text-sm ${
            active ? 'text-brand-700 bg-white' : 'bg-brand-700 text-white'
          }`}
        >
          {count}
          <span className="sr-only"> {pluralize(count, ...badgeLabel)}</span>
        </span>
      )}
    </Link>
  );
}

/** Redemande le nombre de non lus : à chaque page, toutes les 10 s, au retour sur l'onglet, après lecture. */
function useUnreadCount(initial: number, live: boolean, pathname: string): number {
  const [count, setCount] = useState(initial);

  useEffect(() => {
    if (!live) return;
    let cancelled = false;

    async function refresh() {
      try {
        const response = await fetch('/api/unread', { cache: 'no-store' });
        if (!response.ok || cancelled) return;
        const data: { count: number } = await response.json();
        if (!cancelled) setCount(data.count);
      } catch {
        // Coupure réseau : on réessaie au prochain tour.
      }
    }

    refresh();
    const timer = setInterval(() => {
      if (!document.hidden) refresh();
    }, REFRESH_EVERY_MS);
    window.addEventListener(MESSAGES_READ_EVENT, refresh);
    window.addEventListener('focus', refresh);

    return () => {
      cancelled = true;
      clearInterval(timer);
      window.removeEventListener(MESSAGES_READ_EVENT, refresh);
      window.removeEventListener('focus', refresh);
    };
  }, [live, pathname]);

  return count;
}
