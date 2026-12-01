import type { Metadata, Viewport } from 'next';
import { Atkinson_Hyperlegible, Geist_Mono, Inter } from 'next/font/google';
import { HelpAssistant } from '@/components/HelpAssistant';
import { getCurrentUser, usesSimpleView } from '@/lib/auth';
import { APP_NAME, APP_TAGLINE } from '@/lib/constants';
import './globals.css';

// Police conçue par le Braille Institute pour une lisibilité maximale.
const atkinson = Atkinson_Hyperlegible({
  subsets: ['latin'],
  weight: ['400', '700'],
  variable: '--font-atkinson',
  display: 'swap',
});

// Titres sobres et serrés, dans l'esprit Apple.
const inter = Inter({ subsets: ['latin'], weight: ['600', '700'], variable: '--font-inter', display: 'swap' });

// Petites étiquettes techniques, dans l'esprit Nothing.
const geistMono = Geist_Mono({ subsets: ['latin'], weight: ['500'], variable: '--font-geist-mono', display: 'swap' });

export const metadata: Metadata = {
  title: { default: `${APP_NAME} — ${APP_TAGLINE}`, template: `%s — ${APP_NAME}` },
  description:
    "Proxi'Clic met en relation des voisins : des jeunes à l'aise avec le numérique aident les seniors pour l'imprimante, le Wi-Fi, le smartphone et bien plus, directement à domicile.",
};

export const viewport: Viewport = { themeColor: '#f5f5f7' };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // Le rôle détermine la taille du texte (voir globals.css).
  const user = await getCurrentUser();

  return (
    <html
      lang="fr"
      data-role={user?.role}
      data-view={user && usesSimpleView(user) ? 'simple' : undefined}
      className={`${atkinson.variable} ${inter.variable} ${geistMono.variable}`}>
      <body className="flex min-h-screen flex-col font-sans">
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
