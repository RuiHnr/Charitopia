"use client";

import { ArrowRight, Sparkles } from "lucide-react";
import { motion } from "motion/react";
import { depthLook } from "./ui/button-classes";

/**
 * The popup once every hand is placed: the whole card is one button that opens the archetype.
 * Pink marks it as the game's next move (docs/adr/0007-pink-game-colour-in-the-intro.md).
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
      className="group pointer-events-auto flex w-full max-w-xs flex-col items-center gap-3 rounded-xl bg-surface px-8 py-7 text-center shadow-glow-game transition ease-out motion-safe:hover:-translate-y-0.5 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-bg focus-visible:outline-none"
    >
      <span className={`flex size-14 items-center justify-center rounded-full ${depthLook.game}`}>
        <Sparkles className="size-7" aria-hidden />
      </span>
      <span className="font-display text-2xl font-bold text-fg">Your utopia is ready!</span>
      <span className="text-fg-muted">All your hands are placed. Who does that make you?</span>
      {/* Looks like the game button, but the whole card is the button. */}
      <span
        className={`mt-1 inline-flex h-11 items-center gap-2 rounded-full px-6 font-medium transition ease-out motion-safe:group-hover:-translate-y-px ${depthLook.game}`}
      >
        See my archetype
        <ArrowRight className="size-5 motion-safe:transition-transform motion-safe:group-hover:translate-x-0.5" aria-hidden />
      </span>
    </motion.button>
  );
}
