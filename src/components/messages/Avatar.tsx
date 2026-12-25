const TONES = ['bg-brand-700 text-white', 'bg-brand-200 text-brand-900', 'bg-ink text-white'];

type Props = { user: { id: number; firstName: string }; size?: string };

/** Rond avec la première lettre du prénom. Couleur selon le numéro du membre. */
export function Avatar({ user, size = 'h-14 w-14 text-xl' }: Props) {
  return (
    <span
      aria-hidden="true"
      className={`font-display flex shrink-0 items-center justify-center rounded-full font-extrabold ${size} ${TONES[user.id % TONES.length]}`}
    >
      {user.firstName.charAt(0)}
    </span>
  );
}
