"use client";

import { X } from "lucide-react";
import { animate, motion, useMotionValue } from "motion/react";
import { clientPoint, GLIDE_MS, type Building } from "./utopia-content";

const GLIDE_S = GLIDE_MS / 1000;
// An unfunded project pin is a 28px ring (Globe.tsx › pinElement); the building is 48px.
const PIN_SCALE = 28 / 48;
const EASE_IN_OUT = [0.65, 0, 0.35, 1] as const;
const SNAP_BACK = { type: "spring", duration: 0.35, bounce: 0 } as const;

/** What a drop of a placed building did: it moved, went back to the tray, or neither (it snaps back). */
export type BuildingDropResult = "moved" | "removed" | "none";

type Props = {
  building: Building;
  /** The archetype is shown or the twist runs: the building can no longer move. */
  locked: boolean;
  twisting: boolean;
  /** No project of its type to glide to: it fades where it stands in the twist. */
  hasTarget: boolean;
  onDrop: (clientX: number, clientY: number) => BuildingDropResult;
  onRemove: () => void;
};

/**
 * A building the donor placed on the utopia globe (rendered into its globe.gl element through a
 * portal, centered on its spot). It can be dragged to a new spot, or back onto the tray or its × to
 * remove it. In the twist globe.gl glides it to its project while it shrinks into that project's
 * hollow category ring, so the pin that replaces it sits exactly where it landed.
 */
export function BuildingMarker({ building, locked, twisting, hasTarget, onDrop, onRemove }: Props) {
  const Icon = building.icon;
  const label = building.label.toLowerCase();
  const x = useMotionValue(0);
  const y = useMotionValue(0);

  return (
    <motion.div
      className={`relative touch-none select-none ${locked ? "" : "cursor-grab active:cursor-grabbing"}`}
      style={{ x, y }}
      drag={!locked}
      dragMomentum={false}
      whileDrag={{ scale: 1.15 }}
      onDragEnd={(_, info) => {
        const point = clientPoint(info);
        const result = onDrop(point.x, point.y);
        if (result === "moved") {
          // The globe moves the element to the new spot in its next frames; drop the drag offset only
          // then, so the building doesn't flash back to where it was.
          requestAnimationFrame(() =>
            requestAnimationFrame(() => {
              x.set(0);
              y.set(0);
            }),
          );
        } else if (result === "none") {
          animate(x, 0, SNAP_BACK);
          animate(y, 0, SNAP_BACK);
        }
      }}
      initial={{ scale: 0 }}
      animate={
        twisting
          ? { scale: hasTarget ? PIN_SCALE : 0.9, opacity: hasTarget ? 1 : 0 }
          : { scale: 1, opacity: 1 }
      }
      transition={
        twisting
          ? { scale: { duration: GLIDE_S, ease: EASE_IN_OUT }, opacity: { duration: 0.4 } }
          // DESIGN.md: at most 320ms; the bounce says "it landed".
          : { type: "spring", duration: 0.3, bounce: 0.4 }
      }
    >
      <div
        role="img"
        aria-label={`${building.label} on the globe. Drag it to move it, or onto the tray to remove it.`}
        className={`flex size-12 items-center justify-center rounded-full border-4 bg-surface shadow-md transition-colors duration-300 ${
          building.iconClass
        } ${twisting ? building.borderClass : "border-surface"}`}
      >
        <motion.span animate={{ opacity: twisting ? 0 : 1 }} transition={{ duration: twisting ? GLIDE_S * 0.6 : 0.2 }}>
          <Icon className="size-6" aria-hidden />
        </motion.span>
      </div>

      {/* Outside the centered disc, so globe.gl centers the disc itself on the spot. */}
      <motion.span
        animate={{ opacity: twisting ? 0 : 1 }}
        transition={{ duration: 0.3 }}
        className="pointer-events-none absolute top-full left-1/2 mt-1 -translate-x-1/2 rounded-full bg-surface px-2 py-0.5 text-xs font-semibold whitespace-nowrap text-fg shadow-sm"
      >
        {building.label}
      </motion.span>

      {!locked && (
        <button
          type="button"
          onClick={onRemove}
          aria-label={`Remove the ${label}`}
          className="absolute -top-1.5 -right-1.5 flex size-6 items-center justify-center rounded-full bg-surface text-fg-muted shadow-sm transition-colors duration-200 hover:text-fg focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        >
          <X className="size-3.5" aria-hidden />
        </button>
      )}
    </motion.div>
  );
}
