"use client";

import { motion } from "motion/react";
import { GLIDE_MS, type Building } from "./utopia-content";

const GLIDE_S = GLIDE_MS / 1000;
// An unfunded project pin is a 28px ring (Globe.tsx › pinElement); the disc starts at the building's 56px.
const PIN_SCALE = 28 / 56;

/**
 * One of a building's real projects. Invisible on its building during the intro; in the twist it
 * shows, glides (globe.gl moves it) and shrinks into the hollow category ring the project's pin uses,
 * so the pin that replaces it after the twist sits exactly where it landed.
 */
export function ProjectDisc({ building, twisting }: { building: Building; twisting: boolean }) {
  const Icon = building.icon;
  return (
    <motion.div
      aria-hidden
      className={`flex size-14 items-center justify-center rounded-full border-4 bg-surface shadow-md ${building.iconClass} ${building.borderClass}`}
      initial={false}
      animate={twisting ? { opacity: 1, scale: PIN_SCALE } : { opacity: 0, scale: 1 }}
      transition={
        twisting
          ? { opacity: { duration: 0.25 }, scale: { duration: GLIDE_S, ease: [0.65, 0, 0.35, 1] } }
          : { duration: 0 }
      }
    >
      <motion.span
        animate={{ opacity: twisting ? 0 : 1 }}
        transition={{ duration: twisting ? GLIDE_S * 0.6 : 0 }}
      >
        <Icon className="size-7" />
      </motion.span>
    </motion.div>
  );
}
