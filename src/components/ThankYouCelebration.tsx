"use client";

import { Heart } from "lucide-react";
import { animate, motion, useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";
import { formatEur } from "@/lib/format";
import type { ArchetypeId, Category } from "@/lib/types";
import { Button } from "./ui/Button";
import { ARCHETYPE_COPY } from "./utopia-content";

const HEART_CLASS: Record<Category, string> = {
  education: "text-cat-education",
  environment: "text-cat-environment",
  animals: "text-cat-animals",
  health: "text-cat-health",
  community: "text-cat-community",
  emergency: "text-cat-emergency",
};

const PIECES = 32;
const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];

/** A fixed pseudo-random 0..1 per piece and channel, so the burst renders the same on every render. */
const rand = (i: number, channel: number) => {
  const x = Math.sin(i * 12.9898 + channel * 78.233) * 43758.5453;
  return x - Math.floor(x);
};

/**
 * One burst of gold coins and hearts (in the colours of the categories given to) flying out of the
 * checkmark and drifting down. Every piece plays once; nothing loops.
 */
function Burst({ categories }: { categories: Category[] }) {
  const colours = categories.length > 0 ? categories : (Object.keys(HEART_CLASS) as Category[]);
  return (
    <div aria-hidden className="pointer-events-none absolute top-16 left-1/2 size-0">
      {Array.from({ length: PIECES }, (_, i) => {
        const angle = (i / PIECES) * Math.PI * 2 + rand(i, 1) * 0.5;
        const distance = 140 + rand(i, 2) * 150;
        const x = Math.cos(angle) * distance;
        const y = Math.sin(angle) * distance * 0.75 - 40;
        const isCoin = i % 2 === 0;
        const colour = colours[i % colours.length] ?? "education";
        return (
          <motion.span
            key={i}
            className="absolute -top-3 -left-3"
            initial={{ x: 0, y: 0, scale: 0.3, opacity: 0, rotate: 0 }}
            animate={{
              x: [0, x, x * 1.06, x * 1.1],
              // Out fast, then a soft fall under gravity; full colour until the last moment.
              y: [0, y, y + 50, y + 110 + rand(i, 3) * 60],
              scale: [0.3, 1.1, 1, 0.9],
              opacity: [0, 1, 1, 0],
              rotate: (rand(i, 4) - 0.5) * 540,
            }}
            transition={{ duration: 1.6 + rand(i, 5) * 0.4, delay: 0.12 + rand(i, 6) * 0.12, ease: EASE_OUT, times: [0, 0.3, 0.7, 1] }}
          >
            {isCoin ? (
              <span className="block size-6 rounded-full bg-coin-face shadow-sm" />
            ) : (
              <Heart className={`size-6 fill-current ${HEART_CLASS[colour]}`} />
            )}
          </motion.span>
        );
      })}
    </div>
  );
}

/** €0 → €127 over about a second, easing out, so the amount lands with the burst. */
function useCountUp(target: number, enabled: boolean): number {
  const [value, setValue] = useState(enabled ? 0 : target);
  useEffect(() => {
    if (!enabled) return;
    const controls = animate(0, target, { duration: 1.1, delay: 0.25, ease: EASE_OUT, onUpdate: (v) => setValue(Math.round(v)) });
    return () => controls.stop();
  }, [target, enabled]);
  return value;
}

type ThankYouCelebrationProps = {
  paidEur: number;
  /** "That's about 2.8 × tree …", or null when nothing has an impact unit. */
  impact: string | null;
  categories: Category[];
  archetype: ArchetypeId | null;
  onClose: () => void;
};

/**
 * The reward once the money has landed: a dimmed screen, a burst of coins and hearts, a checkmark
 * that draws itself, the amount counting up, what it buys and the donor's archetype. One short
 * burst, then calm. Closes with its button, Escape or a click beside it. Reduced motion: no burst,
 * no counting; everything simply appears.
 */
export function ThankYouCelebration({ paidEur, impact, categories, archetype, onClose }: ThankYouCelebrationProps) {
  const reduceMotion = useReducedMotion() ?? false;
  const shownEur = useCountUp(paidEur, !reduceMotion);
  const copy = archetype ? ARCHETYPE_COPY[archetype] : null;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
      onClick={onClose}
      className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-fg/25 p-4 backdrop-blur-sm"
    >
      <motion.section
        role="dialog"
        aria-modal="true"
        aria-labelledby="thank-you-title"
        aria-describedby="thank-you-amount"
        onClick={(e) => e.stopPropagation()}
        initial={{ opacity: 0, scale: 0.85, y: 24 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 8 }}
        transition={{ type: "spring", stiffness: 320, damping: 22 }}
        className="relative flex w-full max-w-sm flex-col items-center gap-4 rounded-xl bg-surface-raised px-6 pt-8 pb-6 text-center shadow-lg"
      >
        {!reduceMotion && <Burst categories={categories} />}

        {/* A gold coin face with a checkmark that draws itself. */}
        <motion.span
          initial={{ scale: 0.4 }}
          animate={{ scale: [0.4, 1.12, 1] }}
          transition={{ duration: 0.55, ease: EASE_OUT, times: [0, 0.6, 1] }}
          className="relative flex size-20 items-center justify-center rounded-full bg-coin-face shadow-md"
        >
          <svg viewBox="0 0 24 24" className="size-10" aria-hidden>
            <motion.path
              d="M5 12.5l4.5 4.5L19 7.5"
              fill="none"
              strokeWidth={3}
              strokeLinecap="round"
              strokeLinejoin="round"
              className="stroke-accent-fg"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 0.45, delay: 0.3, ease: "easeOut" }}
            />
          </svg>
        </motion.span>

        <div className="flex flex-col gap-1">
          <h2 id="thank-you-title" className="font-display text-3xl font-bold text-fg">
            Thank you!
          </h2>
          <p id="thank-you-amount" className="text-lg text-fg">
            Your{" "}
            <span className="font-bold tabular-nums">
              {/* Screen readers get the final amount, not every step of the count. */}
              <span aria-hidden>{formatEur(shownEur)}</span>
              <span className="sr-only">{formatEur(paidEur)}</span>
            </span>{" "}
            is on its way.
          </p>
        </div>

        {impact && <p className="text-sm text-fg-muted">{impact}</p>}

        {copy && (
          <span className="flex items-center gap-1.5 rounded-full bg-muted px-3 py-1 text-sm font-medium text-fg">
            <copy.icon className={`size-4 ${copy.iconClass}`} aria-hidden />
            Spoken like a true {copy.name}
          </span>
        )}

        <Button variant="solid" size="lg" ringOffset="surface" onClick={onClose} autoFocus className="mt-2 w-full">
          See where it went
        </Button>
      </motion.section>
    </motion.div>
  );
}
