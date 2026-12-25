import Link from 'next/link';
import { APP_NAME, APP_TAGLINE } from '@/lib/constants';
import { LogoMark } from './Logo';

const LINKS = [
  { href: '/mentions-legales', label: 'Mentions légales' },
  { href: '/confidentialite', label: 'Confidentialité' },
  { href: '/cgu', label: 'Conditions d’utilisation' },
  { href: '/accessibilite', label: 'Accessibilité : non conforme' },
];

/** Bas de toutes les pages. */
export function Footer() {
  return (
    <footer className="mt-20 px-3 pb-24 sm:px-4">
      <div className="bg-brand-900 text-brand-100 mx-auto flex w-full max-w-5xl flex-col gap-4 rounded-[2rem] px-6 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <div className="flex items-center gap-3">
          <LogoMark size={44} />
          <p className="leading-tight">
            <strong className="font-display block text-xl text-white">{APP_NAME}</strong>
            {APP_TAGLINE}
          </p>
        </div>
        <div className="space-y-2 sm:text-right">
          <p>L&apos;entraide numérique entre voisins, tout simplement.</p>
          <ul className="flex flex-wrap gap-x-5 gap-y-1 sm:justify-end">
            {LINKS.map((link) => (
              <li key={link.href}>
                <Link href={link.href} className="font-bold text-white underline underline-offset-4">
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </footer>
  );
}
