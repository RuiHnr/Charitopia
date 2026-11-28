import { UserRound } from "lucide-react";
import { Button } from "./ui/Button";
import { depthLook } from "./ui/button-classes";

type ArchetypeAvatarProps = {
  /** e.g. { name: "The Educator", initial: "E" }; null until the donor has done the intro. */
  archetype: { name: string; initial: string } | null;
  /** On the globe the avatar is also the way back into the utopia intro (concept.md › Archetype). */
  onRetake?: () => void;
};

// The display-only avatar wears the raised look without hover or press (it isn't clickable then).
const avatarClass = `flex size-11 items-center justify-center rounded-full text-primary ${depthLook.raised}`;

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
      <Button
        variant="raised"
        size="icon"
        onClick={onRetake}
        aria-label={`${label}. Retake the intro`}
        title={`${label} · Retake the intro`}
      >
        <span className="text-primary">{face}</span>
      </Button>
    );
  }
  return (
    <span role="img" aria-label={label} title={label} className={avatarClass}>
      {face}
    </span>
  );
}
