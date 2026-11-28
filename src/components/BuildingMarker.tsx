"use client";

import { HandHeart } from "lucide-react";
import { motion } from "motion/react";
import { GLIDE_MS, type Building } from "./utopia-content";

type Props = {
  building: Building;
  /** Ids of the hands on this building, in placement order. */
  handIds: number[];
  /** A dragged hand is over this building. */
  highlighted: boolean;
  /** A free hand is left to place. */
  canPlace: boolean;
  /** The archetype is shown or the twist runs: hands can no longer move. */
  locked: boolean;
  twisting: boolean;
  onPlace: () => void;
  onRemove: (handId: number) => void;
};

const GLIDE_S = GLIDE_MS / 1000;

/**
 * One utopia building, standing on the globe (rendered into its globe.gl element through a portal).
 * It is the drop target for helping hands and shows the hands it holds.
 */
export function BuildingMarker({ building, handIds, highlighted, canPlace, locked, twisting, onPlace, onRemove }: Props) {
  const Icon = building.icon;
  const label = building.label.toLowerCase();

  return (
    // Shrinks while it glides, then fades as it lands: it becomes its category's real pins.
    <motion.div
      className="flex flex-col items-center gap-1"
      animate={twisting ? { scale: 0.35, opacity: 0 } : { scale: 1, opacity: 1 }}
      transition={
        twisting
          ? { scale: { duration: GLIDE_S, ease: [0.65, 0, 0.35, 1] }, opacity: { duration: 0.4, delay: GLIDE_S - 0.3 } }
          : { duration: 0.32 }
      }
    >
      <button
        type="button"
        onClick={onPlace}
        disabled={!canPlace}
        aria-label={`Place a helping hand on the ${label} (${handIds.length} placed)`}
        className="group flex flex-col items-center gap-1 rounded-full focus-visible:outline-none disabled:cursor-default"
      >
        <span
          className={`flex size-11 items-center justify-center rounded-full sm:size-14 text-surface shadow-md ring-offset-2 ring-offset-surface transition duration-200 ease-out group-hover:scale-105 group-focus-visible:ring-4 group-focus-visible:ring-ring group-disabled:group-hover:scale-100 ${building.discClass} ${
            highlighted ? "scale-110 ring-4 ring-primary" : ""
          }`}
        >
          <Icon className="size-6 sm:size-7" aria-hidden />
        </span>
        <span className="rounded-full bg-surface px-2 py-0.5 text-xs font-semibold sm:px-2.5 sm:text-sm whitespace-nowrap text-fg shadow-sm">
          {building.label}
        </span>
      </button>

      <ul className="flex h-7 gap-1" aria-label={`Hands on the ${label}`}>
        {handIds.map((id) => (
          <li key={id}>
            <motion.button
              type="button"
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: "spring", duration: 0.35, bounce: 0.4 }}
              onClick={() => onRemove(id)}
              disabled={locked}
              aria-label={`Take a helping hand back from the ${label}`}
              className="flex size-7 items-center justify-center rounded-full bg-primary-soft text-primary shadow-sm transition-colors duration-200 hover:bg-surface focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:cursor-default"
            >
              <HandHeart className="size-4" aria-hidden />
            </motion.button>
          </li>
        ))}
      </ul>
    </motion.div>
  );
}
