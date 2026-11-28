import { UserRound } from "lucide-react";
import { depthLook } from "./ui/button-classes";

type ArchetypeAvatarProps = {
  /** e.g. { name: "The Educator", initial: "E" }; null until the donor has done the intro. */
  archetype: { name: string; initial: string } | null;
};

/** The donor's archetype as a round avatar in the top bar. Display only, so not a button. */
export function ArchetypeAvatar({ archetype }: ArchetypeAvatarProps) {
  // TODO(hackathon): placeholder until the utopia intro (#8) stores an archetype to pass in here.
  const label = archetype ? `Your archetype: ${archetype.name}` : "Your archetype appears after the intro";
  return (
    <span
      role="img"
      aria-label={label}
      title={label}
      // Same raised white as the search button beside it, without hover or press: it isn't clickable.
      className={`flex size-11 items-center justify-center rounded-full text-primary ${depthLook.raised}`}
    >
      {archetype ? (
        <span className="font-display text-lg font-bold">{archetype.initial}</span>
      ) : (
        <UserRound className="size-5" aria-hidden />
      )}
    </span>
  );
}
