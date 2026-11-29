"use client";

import { motion } from "motion/react";
import { useState } from "react";
import { buildingsLeft } from "@/lib/utopia-buildings";
import type { Category } from "@/lib/types";
import { BUILDING_TRAY_ATTRIBUTE, BUILDINGS, clientPoint, type Building } from "./utopia-content";

type Props = {
  placed: readonly { category: Category }[];
  /** A building dropped at a viewport point; true if it now stands there (the tray then gives a fresh one). */
  onDrop: (category: Category, clientX: number, clientY: number) => boolean;
};

/**
 * The six building types, each with how many are left. A building dragged onto the globe stands where
 * it's dropped; dropped anywhere else it snaps back. Placed buildings dropped back here are removed.
 */
export function BuildingTray({ placed, onDrop }: Props) {
  return (
    <div
      {...{ [BUILDING_TRAY_ATTRIBUTE]: "" }}
      className="rounded-xl bg-surface px-3 py-2 shadow-md sm:px-5"
    >
      <ul className="grid grid-cols-3 gap-x-1 gap-y-2 sm:grid-cols-6 sm:gap-x-2" aria-label="Places to build">
        {BUILDINGS.map((building) => (
          <TrayItem
            key={building.category}
            building={building}
            left={buildingsLeft(placed, building.category)}
            onDrop={onDrop}
          />
        ))}
      </ul>
    </div>
  );
}

function TrayItem({ building, left, onDrop }: { building: Building; left: number; onDrop: Props["onDrop"] }) {
  // A dropped building stands on the globe now; a fresh one (new key) appears in the tray instead of
  // the dragged one flying back.
  // TODO(hackathon): placing is drag-only; keyboard and tap donors have no way to place a building yet.
  const [given, setGiven] = useState(0);
  const Icon = building.icon;
  const empty = left === 0;
  const label = building.label.toLowerCase();

  return (
    <li className="flex w-20 flex-col items-center gap-0.5 text-center">
      <motion.div
        key={given}
        role="img"
        aria-label={empty ? `No ${label} left` : `${building.label}, ${left} left. Drag it onto the globe.`}
        drag={!empty}
        dragSnapToOrigin
        dragMomentum={false}
        whileHover={empty ? undefined : { scale: 1.08 }}
        whileDrag={{ scale: 1.15, zIndex: 50 }}
        onDragEnd={(_, info) => {
          const { x, y } = clientPoint(info);
          if (onDrop(building.category, x, y)) setGiven((n) => n + 1);
        }}
        title={empty ? "None left: remove one from the globe first" : undefined}
        // touch-none: on phones the drag must move the building, not scroll the page.
        className={`flex size-11 touch-none items-center justify-center rounded-full bg-surface shadow-md select-none ${building.iconClass} ${
          empty ? "cursor-not-allowed opacity-40" : "cursor-grab active:cursor-grabbing"
        }`}
      >
        <Icon className="size-6" aria-hidden />
      </motion.div>
      <span className="text-xs leading-tight font-semibold text-fg">{building.label}</span>
      <span className="text-xs text-fg-muted tabular-nums">{left} left</span>
    </li>
  );
}
