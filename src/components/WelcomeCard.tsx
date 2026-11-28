"use client";

import { motion } from "motion/react";
import { Button } from "./ui/Button";

/** The first thing on every app open: what Charitopia is for, in front of the intro globe. */
export function WelcomeCard({ onStart }: { onStart: () => void }) {
  return (
    <motion.section
      aria-labelledby="welcome-title"
      initial={{ opacity: 0, y: 8, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, scale: 0.98 }}
      transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
      className="pointer-events-auto flex w-full max-w-md flex-col items-center gap-4 rounded-xl bg-surface-raised p-8 text-center shadow-lg"
    >
      <h2 id="welcome-title" className="font-display text-3xl font-bold text-fg">
        Charitopia
      </h2>
      <p className="max-w-prose text-lg text-fg-muted">
        Find the charity project that fits you, and see exactly where every euro goes: from you, through
        the charity, to the people it helps.
      </p>
      <Button variant="solid" size="lg" ringOffset="surface" onClick={onStart} autoFocus className="mt-2">
        Let&apos;s start
      </Button>
    </motion.section>
  );
}
