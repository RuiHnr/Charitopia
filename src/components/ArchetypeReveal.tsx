"use client";

import { ArrowRight, Sparkles } from "lucide-react";
import { motion } from "motion/react";
import { depthLook } from "./ui/button-classes";

/**
 * The popup once all five buildings stand: the whole card is one button that opens the archetype.
 * A blue ring and halo set the white card off the sun-lit globe. A compact row docked above the tray,
 * so the buildings on the globe stay visible and can still be moved or removed (on a phone a centred
 * card covered the whole globe).
 */
export function ArchetypeReveal({ onReveal }: { onReveal: () => void }) {
  return (
    <motion.button
      type="button"
      onClick={onReveal}
      // Keyboard donors land on it as soon as it appears.
      autoFocus
      // DESIGN.md: enters fade + a small translate, at most 320ms.
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
      className="group pointer-events-auto flex w-max max-w-full items-center gap-3 rounded-xl bg-surface py-3 pr-3 pl-4 text-left shadow-glow-primary transition ease-out motion-safe:hover:-translate-y-0.5 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-bg focus-visible:outline-none sm:gap-4 sm:pl-5"
    >
      <span className={`hidden size-11 shrink-0 items-center justify-center rounded-full sm:flex ${depthLook.solid}`}>
        <Sparkles className="size-6" aria-hidden />
      </span>
      <span className="flex flex-col">
        <span className="font-display text-lg font-bold text-fg sm:text-xl">Your utopia is ready!</span>
        <span className="text-sm text-fg-muted">Who does that make you?</span>
      </span>
      {/* Looks like the solid button, but the whole card is the button. */}
      <span
        className={`inline-flex h-11 shrink-0 items-center gap-2 rounded-full px-4 font-medium transition ease-out motion-safe:group-hover:-translate-y-px sm:px-6 ${depthLook.solid}`}
      >
        See my archetype
        <ArrowRight className="size-5 motion-safe:transition-transform motion-safe:group-hover:translate-x-0.5" aria-hidden />
      </span>
    </motion.button>
  );
}
