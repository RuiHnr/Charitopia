"use client";

import { Coins, HandHeart, type LucideIcon } from "lucide-react";
import { motion } from "motion/react";
import { Button } from "./ui/Button";
import { BUILDINGS } from "./utopia-content";

type Decoration = {
  icon: LucideIcon;
  iconClass: string;
  /** Spot around the text; phones keep only the ones marked `phone`. */
  place: string;
  size: "md" | "lg";
  phone?: boolean;
};

const building = (category: (typeof BUILDINGS)[number]["category"]) => {
  const b = BUILDINGS.find((x) => x.category === category);
  return b ? { icon: b.icon, iconClass: b.iconClass } : { icon: HandHeart, iconClass: "text-primary" };
};

// The game's motifs, scattered around the text: the six buildings, a helping hand and a coin.
// Spots are fractions of the screen, so they keep their composition at any size.
const DECORATIONS: Decoration[] = [
  { ...building("education"), place: "top-1/8 left-1/6", size: "lg", phone: true },
  { ...building("environment"), place: "top-2/5 left-1/12", size: "md" },
  { ...building("community"), place: "bottom-1/6 left-1/5", size: "lg", phone: true },
  { ...building("health"), place: "top-1/8 right-1/6", size: "md", phone: true },
  { ...building("animals"), place: "top-2/5 right-1/12", size: "lg" },
  { ...building("emergency"), place: "bottom-1/6 right-1/5", size: "md", phone: true },
  { icon: HandHeart, iconClass: "text-primary", place: "top-1/12 left-2/5", size: "md" },
  { icon: Coins, iconClass: "text-accent-fg", place: "bottom-1/12 right-2/5", size: "md" },
];

const DISC = { md: "size-14 sm:size-16", lg: "size-16 sm:size-20" } as const;
const ICON = { md: "size-6 sm:size-7", lg: "size-7 sm:size-9" } as const;

/** The first thing on every app open: a full-screen welcome with what Charitopia is for. */
export function WelcomeScreen({ onStart }: { onStart: () => void }) {
  return (
    <motion.section
      aria-labelledby="welcome-title"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.5 }}
      // pointer-events-auto: the intro passes clicks through to the globe; the welcome blocks them.
      className="pointer-events-auto absolute inset-0 overflow-hidden bg-linear-to-br from-bg/90 via-primary-soft/85 to-accent-soft/90 backdrop-blur-sm"
    >
      {DECORATIONS.map(({ icon: Icon, iconClass, place, size, phone }, i) => (
        <motion.span
          key={i}
          aria-hidden
          className={`absolute ${place} ${phone ? "flex" : "hidden sm:flex"} ${DISC[size]} items-center justify-center rounded-full shadow-md ${
            Icon === Coins ? "bg-accent" : "bg-surface"
          } ${iconClass}`}
          initial={{ opacity: 0, scale: 0.6 }}
          animate={{ opacity: 1, scale: 1, y: [0, -10, 0] }}
          transition={{
            opacity: { duration: 0.6, delay: 0.1 + i * 0.07 },
            scale: { duration: 0.6, delay: 0.1 + i * 0.07, ease: [0.22, 1, 0.36, 1] },
            // A slow float, each at its own pace, so they never bob in step.
            y: { duration: 4 + (i % 4) * 0.7, delay: i * 0.3, repeat: Infinity, ease: "easeInOut" },
          }}
        >
          <Icon className={ICON[size]} aria-hidden />
        </motion.span>
      ))}

      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
        className="relative flex size-full flex-col items-center justify-center gap-6 px-6 text-center"
      >
        <p className="text-sm font-semibold tracking-wide text-primary uppercase">Welcome to</p>
        <h2 id="welcome-title" className="font-display text-5xl font-bold text-fg sm:text-7xl">
          Charitopia
        </h2>
        <p className="max-w-xl text-lg text-fg-muted sm:text-2xl">
          Find the charity project that fits you, and see exactly where every euro goes: from you, through the
          charity, to the people it helps.
        </p>
        <Button variant="solid" size="lg" onClick={onStart} autoFocus className="mt-4 px-10 text-lg">
          Let&apos;s start
        </Button>
      </motion.div>
    </motion.section>
  );
}
