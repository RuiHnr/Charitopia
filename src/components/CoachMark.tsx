"use client";

import { motion } from "motion/react";
import type { ReactNode } from "react";
import { Button } from "./ui/Button";

type Props = {
  children: ReactNode;
  /** Where the target is: "down" (box above it), "up" (box below it), "right" (box to its left). */
  pointing: "down" | "up" | "right";
  /** A "Next" step; without it the box waits for the donor to do what it explains. */
  onNext?: () => void;
  className?: string;
};

const ARROW = {
  down: "top-full left-1/2 -mt-1.5 -ml-1.5",
  up: "bottom-full left-1/2 -mb-1.5 -ml-1.5",
  right: "top-1/2 left-full -mt-1.5 -ml-1.5",
} as const;

/** An instruction box with a small arrow pointing at what it explains (the intro's walkthrough). */
export function CoachMark({ children, pointing, onNext, className = "" }: Props) {
  return (
    <motion.div
      role="note"
      aria-live="polite"
      initial={{ opacity: 0, x: pointing === "right" ? -6 : 0, y: pointing === "down" ? -6 : pointing === "up" ? 6 : 0 }}
      animate={{ opacity: 1, x: 0, y: 0 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
      className={`pointer-events-auto absolute w-72 rounded-xl bg-surface p-4 text-sm text-fg shadow-lg sm:w-80 ${className}`}
    >
      <span
        aria-hidden
        className={`absolute size-3 rotate-45 bg-surface ${ARROW[pointing]}`}
      />
      <div className="relative flex flex-col gap-3">
        <p>{children}</p>
        {onNext && (
          <Button variant="soft" size="sm" ringOffset="surface" onClick={onNext} className="self-end">
            Next
          </Button>
        )}
      </div>
    </motion.div>
  );
}
