"use client";

import { motion } from "motion/react";
import type { ArchetypeId } from "@/lib/types";
import { ArchetypeFrame } from "./ArchetypeFrame";
import { Button } from "./ui/Button";
import { ARCHETYPE_COPY } from "./utopia-content";

export function ArchetypeCard({ archetype, onContinue }: { archetype: ArchetypeId; onContinue: () => void }) {
  const copy = ARCHETYPE_COPY[archetype];
  const Icon = copy.icon;

  return (
    <motion.section
      initial={{ opacity: 0, y: 8, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, scale: 0.98 }}
      transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
      aria-labelledby="archetype-name"
      className="pointer-events-auto relative flex w-full max-w-md flex-col items-center gap-4 overflow-hidden rounded-xl bg-surface-raised px-12 py-12 text-center shadow-lg"
    >
      <ArchetypeFrame archetype={archetype} />
      <span className={`relative flex size-16 items-center justify-center rounded-full bg-surface shadow-md ${copy.iconClass}`}>
        <Icon className="size-8" aria-hidden />
      </span>
      <p className="text-sm font-medium text-fg-muted">Your charity archetype</p>
      <h2 id="archetype-name" className="font-display text-3xl font-bold text-fg">
        {copy.name}
      </h2>
      <p className="max-w-prose text-lg text-fg-muted">{copy.description}</p>
      <Button variant="solid" size="lg" ringOffset="surface" onClick={onContinue} autoFocus className="mt-2">
        See your utopia
      </Button>
    </motion.section>
  );
}
