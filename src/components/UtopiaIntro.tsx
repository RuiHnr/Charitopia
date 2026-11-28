"use client";

import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { useState } from "react";
import { createPortal } from "react-dom";
import { deriveArchetype, HANDS_PER_INTRO } from "@/lib/archetype";
import type { Category, DonorProfile } from "@/lib/types";
import { ArchetypeCard } from "./ArchetypeCard";
import { BuildingMarker } from "./BuildingMarker";
import { HandTray } from "./HandTray";
import { ProjectDisc } from "./ProjectDisc";
import { BUILDINGS, type IntroBuilding } from "./utopia-content";

type Hand = { id: number; category: Category; placedAt: number };

const HAND_IDS = Array.from({ length: HANDS_PER_INTRO }, (_, i) => i);
const EASE_OUT = [0.22, 1, 0.36, 1] as const;

type Props = {
  /** The globe's intro elements (buildings and their project discs); React renders into them. */
  buildings: readonly IntroBuilding[];
  /** The twist is running: the project discs glide to their real projects. */
  twisting: boolean;
  onComplete: (profile: DonorProfile) => void;
  /** Only for donors who already have an archetype: straight to the globe, no twist. */
  onSkip?: () => void;
};

export function UtopiaIntro({ buildings, twisting, onComplete, onSkip }: Props) {
  const [hands, setHands] = useState<Hand[]>([]);
  const [showArchetype, setShowArchetype] = useState(false);
  const [hovered, setHovered] = useState<Category | null>(null);

  const freeHandIds = HAND_IDS.filter((id) => !hands.some((h) => h.id === id));
  const allPlaced = freeHandIds.length === 0;
  const locked = showArchetype || twisting;
  const archetype = deriveArchetype(hands);

  function place(id: number | undefined, category: Category) {
    if (id === undefined || locked) return;
    setHands((prev) => (prev.some((h) => h.id === id) ? prev : [...prev, { id, category, placedAt: Date.now() }]));
  }

  function remove(id: number) {
    if (locked) return;
    setHands((prev) => prev.filter((h) => h.id !== id));
  }

  return (
    // reducedMotion="user": with the OS setting on, Motion keeps the fades and drops the movement.
    <MotionConfig reducedMotion="user">
      {buildings.map(({ role, category, element }, i) => {
        const building = BUILDINGS.find((b) => b.category === category);
        if (!building) return null;
        if (role === "project") return createPortal(<ProjectDisc building={building} twisting={twisting} />, element, `${category}-${i}`);
        return createPortal(
          <BuildingMarker
            building={building}
            handIds={hands.filter((h) => h.category === category).map((h) => h.id)}
            highlighted={hovered === category}
            canPlace={!locked && !allPlaced}
            locked={locked}
            twisting={twisting}
            onPlace={() => place(freeHandIds[0], category)}
            onRemove={remove}
          />,
          element,
          category,
        );
      })}

      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-between p-4 sm:p-6 lg:p-8">
        {/* No exit wait: the twist line must appear the moment the donor presses the button. */}
        {twisting ? (
          <motion.header
            key="twist"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: EASE_OUT }}
            className="rounded-xl bg-surface px-6 py-3 text-center shadow-md"
            aria-live="polite"
          >
            <h2 className="font-display text-2xl font-bold text-fg">Your utopia actually exists.</h2>
            <p className="text-sm text-fg-muted sm:text-base">These are real projects building exactly that.</p>
          </motion.header>
        ) : (
          <header className="rounded-xl bg-surface px-6 py-3 text-center shadow-md">
            <h2 className="font-display text-2xl font-bold text-fg">Build your utopia</h2>
            <p className="text-sm text-fg-muted sm:text-base">
              Place {HANDS_PER_INTRO} helping hands on what matters most to you.
            </p>
          </header>
        )}

        {/* Fixed height, so swapping the tray for the button doesn't jump. */}
        <div className="pointer-events-auto flex h-24 items-end justify-center">
          <AnimatePresence mode="wait">
            {!locked && !allPlaced && (
              <motion.div key="tray" exit={{ opacity: 0, y: 8 }} transition={{ duration: 0.2 }}>
                <HandTray freeHandIds={freeHandIds} total={HANDS_PER_INTRO} onDrop={place} onHover={setHovered} />
              </motion.div>
            )}
            {!locked && allPlaced && (
              <motion.button
                key="reveal"
                type="button"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.32, ease: EASE_OUT }}
                onClick={() => setShowArchetype(true)}
                className="h-12 rounded-full bg-primary-soft text-primary hover:bg-primary hover:text-primary-fg px-6 font-medium shadow-md transition-colors duration-200 ease-out focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-bg focus-visible:outline-none"
              >
                See my archetype
              </motion.button>
            )}
          </AnimatePresence>
        </div>
      </div>

      {onSkip && !locked && (
        <button
          type="button"
          onClick={onSkip}
          className="pointer-events-auto absolute top-4 right-4 h-10 rounded-full px-4 text-sm font-medium text-fg-muted transition-colors duration-200 ease-out hover:bg-surface hover:text-fg focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-bg focus-visible:outline-none sm:right-6"
        >
          Skip
        </button>
      )}

      <AnimatePresence>
        {showArchetype && !twisting && (
          <motion.div
            key="archetype"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.32 }}
            className="pointer-events-none absolute inset-0 flex items-center justify-center bg-bg/40 p-4"
          >
            <ArchetypeCard
              archetype={archetype}
              onContinue={() =>
                onComplete({ archetype, hands: hands.map(({ category, placedAt }) => ({ category, placedAt })) })
              }
            />
          </motion.div>
        )}
      </AnimatePresence>
    </MotionConfig>
  );
}
