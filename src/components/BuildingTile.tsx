"use client";

import { HandHeart } from "lucide-react";
import { motion } from "motion/react";
import type { Building } from "./utopia-content";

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
  onPlace: () => void;
  onRemove: (handId: number) => void;
};

/** One utopia building. It is the drop target for helping hands and doubles as their counter. */
export function BuildingTile({ building, handIds, highlighted, canPlace, locked, onPlace, onRemove }: Props) {
  const Icon = building.icon;
  const count = handIds.length;

  return (
    <div
      data-building={building.category}
      className={`flex h-full flex-col items-center gap-2 rounded-lg border border-border bg-surface/90 p-3 shadow-md backdrop-blur transition duration-200 ease-out lg:w-60 lg:items-stretch lg:p-4 ${
        highlighted ? `scale-105 ring-4 ${building.ringClass}` : ""
      }`}
    >
      <button
        type="button"
        onClick={onPlace}
        disabled={!canPlace}
        aria-label={`Place a helping hand on the ${building.label.toLowerCase()} (${count} placed)`}
        className="flex flex-col items-center gap-2 rounded-md text-center focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-surface focus-visible:outline-none disabled:cursor-default lg:flex-row lg:text-left"
      >
        <span className={`flex size-10 shrink-0 items-center justify-center rounded-full text-surface lg:size-12 ${building.discClass}`}>
          <Icon className="size-5 lg:size-6" aria-hidden />
        </span>
        <span className="text-sm font-semibold text-fg lg:text-base">{building.label}</span>
      </button>

      <ul className="flex min-h-8 flex-wrap justify-center gap-1 lg:justify-start" aria-label={`Hands on the ${building.label.toLowerCase()}`}>
        {handIds.map((id) => (
          <li key={id}>
            {/* Same layoutId as in the tray, so the hand visibly travels from the tray to the building. */}
            <motion.button
              layoutId={`hand-${id}`}
              type="button"
              onClick={() => onRemove(id)}
              disabled={locked}
              aria-label={`Take a helping hand back from the ${building.label.toLowerCase()}`}
              className="flex size-8 items-center justify-center rounded-full bg-primary-soft text-primary transition-colors duration-200 hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:cursor-default"
            >
              <HandHeart className="size-4" aria-hidden />
            </motion.button>
          </li>
        ))}
      </ul>
    </div>
  );
}
