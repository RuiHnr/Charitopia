"use client";

import { motion } from "motion/react";
import type { CSSProperties, ReactNode } from "react";
import { Button } from "./ui/Button";

type Props = {
  children: ReactNode;
  /** Where the target is: "down" (box above it), "up" (box below it), "right" (box to its left). */
  pointing: "down" | "up" | "right";
  className?: string;
  /** Pixel placement worked out at runtime (next to the globe's outline). */
  style?: CSSProperties;
  /** Shows a Next button. Its press doesn't reach the walkthrough's click-anywhere listener, so one
   *  press moves on exactly one step. */
  onNext?: () => void;
};

const ARROW = {
  down: "top-full left-1/2 -mt-1.5 -ml-1.5",
  up: "bottom-full left-1/2 -mb-1.5 -ml-1.5",
  right: "top-1/2 left-full -mt-1.5 -ml-1.5",
} as const;

/** An instruction box with a small arrow pointing at what it explains (the intro's walkthrough). */
export function CoachMark({ children, pointing, className = "", style, onNext }: Props) {
  return (
    <motion.div
      role="note"
      aria-live="polite"
      initial={{ opacity: 0, x: pointing === "right" ? -6 : 0, y: pointing === "down" ? -6 : pointing === "up" ? 6 : 0 }}
      animate={{ opacity: 1, x: 0, y: 0 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
      style={style}
      // UtopiaIntro's placement assumes the sm:w-80 width (COACH_MARK_WIDTH_PX); change both together.
      className={`pointer-events-auto absolute w-72 rounded-xl bg-surface p-4 text-sm text-fg shadow-lg sm:w-80 ${className}`}
    >
      <span
        aria-hidden
        className={`absolute size-3 rotate-45 bg-surface ${ARROW[pointing]}`}
      />
      <div className="relative flex flex-col gap-3">
        {children}
        {onNext && (
          <Button
            variant="solid"
            size="sm"
            ringOffset="surface"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={onNext}
            // Keyboard donors land on it when the welcome card (and its focused button) goes.
            autoFocus
            className="self-end px-4"
          >
            Next
          </Button>
        )}
      </div>
    </motion.div>
  );
}
