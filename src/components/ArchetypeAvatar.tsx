import { UserRound } from "lucide-react";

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
      className="flex size-11 items-center justify-center rounded-full bg-surface text-primary shadow-sm"
    >
      {archetype ? (
        <span className="font-display text-lg font-bold">{archetype.initial}</span>
      ) : (
        <UserRound className="size-5" aria-hidden />
      )}
    </span>
  );
}
