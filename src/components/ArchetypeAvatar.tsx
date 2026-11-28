import { UserRound } from "lucide-react";

type ArchetypeAvatarProps = {
  /** e.g. { name: "The Educator", initial: "E" }; null until the donor has done the intro. */
  archetype: { name: string; initial: string } | null;
  /** On the globe the avatar is also the way back into the utopia intro (concept.md › Archetype). */
  onRetake?: () => void;
};

const avatarClass = "flex size-11 items-center justify-center rounded-full bg-surface text-primary shadow-sm";

/** The donor's archetype as a round avatar in the top bar; a button that retakes the intro when it can. */
export function ArchetypeAvatar({ archetype, onRetake }: ArchetypeAvatarProps) {
  const label = archetype ? `Your archetype: ${archetype.name}` : "Your archetype appears after the intro";
  const face = archetype ? (
    <span className="font-display text-lg font-bold">{archetype.initial}</span>
  ) : (
    <UserRound className="size-5" aria-hidden />
  );

  if (onRetake) {
    return (
      <button
        type="button"
        onClick={onRetake}
        aria-label={`${label}. Retake the intro`}
        title={`${label} · Retake the intro`}
        className={`${avatarClass} transition-shadow duration-200 ease-out hover:shadow-md focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-bg focus-visible:outline-none`}
      >
        {face}
      </button>
    );
  }
  return (
    <span role="img" aria-label={label} title={label} className={avatarClass}>
      {face}
    </span>
  );
}
