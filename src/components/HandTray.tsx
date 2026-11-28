"use client";

import { HandHeart } from "lucide-react";
import { motion } from "motion/react";
import type { Category } from "@/lib/types";

type Props = {
  /** Ids of the hands not placed yet. */
  freeHandIds: number[];
  total: number;
  onDrop: (handId: number, category: Category) => void;
  onHover: (category: Category | null) => void;
};

/**
 * The building under the pointer, found through the DOM so drop targets stay plain HTML.
 * elementsFromPoint (not elementFromPoint): the dragged hand itself is the topmost element there.
 */
function buildingAt(x: number, y: number): Category | null {
  for (const el of document.elementsFromPoint(x, y)) {
    const building = el.closest<HTMLElement>("[data-building]");
    if (building) return (building.dataset.building as Category | undefined) ?? null;
  }
  return null;
}

export function HandTray({ freeHandIds, total, onDrop, onHover }: Props) {
  const placed = total - freeHandIds.length;

  return (
    <div className="flex flex-col items-center gap-2 rounded-lg border border-border bg-surface/90 px-6 py-3 shadow-md backdrop-blur">
      <ul className="flex h-12 items-center gap-3" aria-label="Helping hands left to place">
        {freeHandIds.map((id) => (
          <li key={id}>
            <motion.div
              layoutId={`hand-${id}`}
              drag
              dragSnapToOrigin
              dragElastic={1}
              whileHover={{ scale: 1.1 }}
              whileDrag={{ scale: 1.2, zIndex: 50 }}
              onDrag={(_, info) => onHover(buildingAt(info.point.x - window.scrollX, info.point.y - window.scrollY))}
              onDragEnd={(_, info) => {
                onHover(null);
                const category = buildingAt(info.point.x - window.scrollX, info.point.y - window.scrollY);
                if (category) onDrop(id, category);
              }}
              className="relative flex size-12 cursor-grab touch-none items-center justify-center rounded-full border-2 border-primary bg-primary-soft text-primary active:cursor-grabbing"
            >
              <HandHeart className="size-6" aria-hidden />
              <span className="sr-only">Helping hand</span>
            </motion.div>
          </li>
        ))}
      </ul>
      <p className="text-sm text-fg-muted">
        <span className="tabular-nums">
          {placed} of {total}
        </span>{" "}
        placed · drag a hand onto a building, or tap the building
      </p>
    </div>
  );
}
