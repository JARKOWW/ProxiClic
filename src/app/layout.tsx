import type { Metadata, Viewport } from 'next';
import { Atkinson_Hyperlegible, Bricolage_Grotesque } from 'next/font/google';
import { HelpAssistant } from '@/components/assistant/HelpAssistant';
import { getCurrentUser } from '@/lib/auth';
import { APP_NAME, APP_TAGLINE } from '@/lib/constants';
import { usesSimpleView } from '@/lib/navigation';
import './globals.css';

// ─── Polices ───

/** Texte. Créée par le Braille Institute : très facile à lire. */
const atkinson = Atkinson_Hyperlegible({
  subsets: ['latin'],
  weight: ['400', '700'],
  variable: '--font-atkinson',
  display: 'swap',
});

/** Titres. */
const bricolage = Bricolage_Grotesque({
  subsets: ['latin'],
  weight: ['600', '700', '800'],
  variable: '--font-bricolage',
  display: 'swap',
});

// ─── Titre de l'onglet et description pour Google ───

export const metadata: Metadata = {
  title: { default: `${APP_NAME} — ${APP_TAGLINE}`, template: `%s — ${APP_NAME}` },
  description:
    "Proxi'Clic met en relation des voisins : des jeunes à l'aise avec le numérique aident les seniors pour l'imprimante, le Wi-Fi, le smartphone et bien plus, directement à domicile.",
};

export const viewport: Viewport = { themeColor: '#8B0000' };

// ─── Cadre de toutes les pages ───

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();

  return (
    <html
      lang="fr"
      // Rôle et affichage → taille du texte (globals.css).
      data-role={user?.role}
      data-view={user && usesSimpleView(user) ? 'simple' : undefined}
      className={`${atkinson.variable} ${bricolage.variable}`}
    >
      <body className="flex min-h-screen flex-col font-sans">
        {/* Décor : halos de couleur et barre de défilement */}
        <div aria-hidden="true" className="aurora" />
        <div aria-hidden="true" className="scroll-progress" />
        {/* Au clavier : saute le menu */}
        <a
          href="#contenu"
          className="btn btn-primary sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50"
        >
          Aller au contenu principal
        </a>
        {children}
        <HelpAssistant aiEnabled={!!process.env.GROQ_API_KEY} />
      </body>
    </html>
  );
}
