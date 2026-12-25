import Image from 'next/image';
import Link from 'next/link';
import { Stars } from '@/components/reviews/Stars';
import type { SessionUser } from '@/lib/auth';
import { displayName, formatRating } from '@/lib/format';
import { gradeFor } from '@/lib/grades';
import { homeFor } from '@/lib/navigation';
import type { communityStats, topHelpers } from '@/lib/stats';

type Stats = Awaited<ReturnType<typeof communityStats>>;
type Helpers = Awaited<ReturnType<typeof topHelpers>>;

/** Haut de l'accueil : grand titre et boutons à gauche, logo et pastilles à droite. */
export function Hero({ user, stats, helpers }: { user: SessionUser | null; stats: Stats; helpers: Helpers }) {
  return (
    <section className="container-page grid items-center gap-12 pt-12 pb-16 md:grid-cols-[11fr_9fr] md:pt-16 md:pb-20">
      <div className="hero-in">
        <p className="eyebrow">
          <span aria-hidden="true">👋</span> L’informatique à domicile
        </p>
        <Title />
        <p className="text-ink-soft mt-6 max-w-xl text-xl">
          Proxi’Clic met en relation les habitants d’un même quartier : des jeunes à l’aise avec le numérique donnent un
          coup de main à ceux qui en ont besoin, directement à la maison.
        </p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          {user ? (
            <Link href={homeFor(user)} className="btn btn-primary btn-lg">
              Accéder à mon espace <span aria-hidden="true">→</span>
            </Link>
          ) : (
            <>
              <Link href="/inscription?role=client" className="btn btn-primary btn-lg">
                J’ai besoin d’aide <span aria-hidden="true">→</span>
              </Link>
              <Link href="/inscription?role=helper" className="btn btn-secondary btn-lg">
                Je propose mon aide
              </Link>
            </>
          )}
        </div>
        {stats.average !== null && (
          <AverageRating average={stats.average} reviewCount={stats.reviewCount} helpers={helpers} />
        )}
      </div>

      <Picture completed={stats.completed} topHelper={helpers[0]} />
    </section>
  );
}

// ─── Titre animé ───

const TITLE = [
  { word: 'Un' },
  { word: 'voisin', style: 'marker' },
  { word: 'vient' },
  { word: 'vous' },
  { word: 'aider' },
  { word: 'avec' },
  { word: 'vos' },
  { word: 'appareils', style: 'text-brand-700' },
];

/** Les mots arrivent l'un après l'autre (--i = leur rang). Les lecteurs d'écran lisent la phrase normalement. */
function Title() {
  return (
    <h1 className="mt-5 text-5xl font-extrabold sm:text-6xl">
      {TITLE.map(({ word, style }, index) => (
        <span key={word}>
          <span className="word" style={{ '--i': index } as React.CSSProperties}>
            {style ? <span className={style}>{word}</span> : word}
          </span>
          {index < TITLE.length - 1 ? ' ' : '.'}
        </span>
      ))}
    </h1>
  );
}

// ─── Note moyenne du site ───

const AVATAR_STYLES = ['bg-brand-700 text-white', 'bg-brand-200 text-brand-900', 'bg-ink text-white'];

function AverageRating({ average, reviewCount, helpers }: { average: number; reviewCount: number; helpers: Helpers }) {
  return (
    <div className="mt-8 flex flex-wrap items-center gap-4">
      <div className="flex -space-x-3" aria-hidden="true">
        {helpers.map((helper, index) => (
          <span
            key={helper.id}
            className={`flex h-12 w-12 items-center justify-center rounded-full border-4 border-white text-lg font-bold ${AVATAR_STYLES[index % AVATAR_STYLES.length]}`}
          >
            {helper.firstName.charAt(0)}
          </span>
        ))}
      </div>
      <p className="leading-snug">
        <span className="flex items-center gap-2">
          <Stars value={average} />
          <strong>{formatRating(average)} sur 5</strong>
        </span>
        <span className="text-ink-soft">d’après {reviewCount} avis de voisins</span>
      </p>
    </div>
  );
}

// ─── Logo et pastilles flottantes ───

function Picture({ completed, topHelper }: { completed: number; topHelper?: Helpers[number] }) {
  return (
    <div className="parallax relative mx-auto w-full max-w-md px-4 pt-4 pb-10 md:px-0">
      <div aria-hidden="true" className="bg-brand-700 absolute inset-x-8 top-10 bottom-4 rotate-6 rounded-[3rem]" />
      <div aria-hidden="true" className="bg-brand-200 absolute -top-2 -right-2 h-24 w-24 rounded-full" />
      <Image
        src="/logo-proxiclic.png"
        alt=""
        width={512}
        height={512}
        priority
        className="shadow-soft relative w-full -rotate-2 rounded-[3rem] border-8 border-white"
      />

      {completed > 0 && (
        <p className="sticker float absolute top-10 -left-2 -rotate-3 md:-left-10">
          <span aria-hidden="true" className="bg-ok-bg flex h-11 w-11 items-center justify-center rounded-full text-xl">
            ✓
          </span>
          <span className="leading-tight">
            <span className="font-display block text-2xl">{completed}</span>
            <span className="text-ink-soft text-sm font-normal">coups de main réalisés</span>
          </span>
        </p>
      )}
      {topHelper && (
        <p className="sticker float-late absolute right-0 bottom-0 rotate-2 md:-right-6">
          <span
            aria-hidden="true"
            className="bg-brand-100 flex h-11 w-11 items-center justify-center rounded-full text-xl"
          >
            {gradeFor(topHelper.stats.completed).icon}
          </span>
          <span className="leading-tight">
            <span className="block">{displayName(topHelper)}</span>
            <span className="text-ink-soft text-sm font-normal">{gradeFor(topHelper.stats.completed).name}</span>
          </span>
        </p>
      )}
    </div>
  );
}
