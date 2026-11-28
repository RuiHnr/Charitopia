"use client";

import { AnimatePresence, LayoutGroup, MotionConfig, motion } from "motion/react";
import { useState } from "react";
import { deriveArchetype, HANDS_PER_INTRO } from "@/lib/archetype";
import type { Category, DonorProfile } from "@/lib/types";
import { ArchetypeCard } from "./ArchetypeCard";
import { BuildingTile } from "./BuildingTile";
import { HandTray } from "./HandTray";
import { BUILDINGS, type Building } from "./utopia-content";

type Hand = { id: number; category: Category; placedAt: number };

const HAND_IDS = Array.from({ length: HANDS_PER_INTRO }, (_, i) => i);

// The buildings flank the globe in two columns; the middle ones sit further out to hint at a ring.
const LEFT = BUILDINGS.slice(0, 3);
const RIGHT = BUILDINGS.slice(3);
const LEFT_OFFSETS = ["", "lg:-translate-x-8", ""];
const RIGHT_OFFSETS = ["", "lg:translate-x-8", ""];

const EASE_OUT = [0.22, 1, 0.36, 1] as const;

type Props = {
  /** The twist is running: the buildings make way for the real globe. */
  twisting: boolean;
  onComplete: (profile: DonorProfile) => void;
};

export function UtopiaIntro({ twisting, onComplete }: Props) {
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

  function renderColumn(buildings: Building[], offsets: string[]) {
    return (
      <ul className="grid grid-cols-3 gap-3 lg:grid-cols-1 lg:gap-6">
        {buildings.map((building, i) => (
          <motion.li
            key={building.category}
            className={`h-full lg:h-auto ${offsets[i]}`}
            animate={twisting ? { opacity: 0, scale: 0.6 } : { opacity: 1, scale: 1 }}
            transition={{ duration: 0.8, ease: EASE_OUT, delay: twisting ? i * 0.08 : 0 }}
          >
            <BuildingTile
              building={building}
              handIds={hands.filter((h) => h.category === building.category).map((h) => h.id)}
              highlighted={hovered === building.category}
              canPlace={!locked && !allPlaced}
              locked={locked}
              onPlace={() => place(freeHandIds[0], building.category)}
              onRemove={remove}
            />
          </motion.li>
        ))}
      </ul>
    );
  }

  return (
    // reducedMotion="user": with the OS setting on, Motion keeps the fades and drops the movement.
    <MotionConfig reducedMotion="user">
      <LayoutGroup>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center gap-6 p-4 sm:p-6 lg:p-8">
          {/* No exit wait: the twist line must appear the moment the donor presses the button. */}
          {twisting ? (
            <motion.header
              key="twist"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, ease: EASE_OUT }}
              className="text-center"
              aria-live="polite"
            >
              <h2 className="font-display text-3xl font-bold text-fg lg:text-5xl">Your utopia actually exists.</h2>
              <p className="mt-2 text-lg text-fg-muted">These are real projects building exactly that.</p>
            </motion.header>
          ) : (
            <header key="build" className="text-center">
              <h2 className="font-display text-3xl font-bold text-fg lg:text-5xl">Build your utopia</h2>
              <p className="mt-2 text-base text-fg-muted lg:text-lg">
                Place {HANDS_PER_INTRO} helping hands on what matters most to you. No money involved.
              </p>
            </header>
          )}

          <div className="pointer-events-auto flex w-full max-w-6xl flex-col gap-3 lg:flex-1 lg:flex-row lg:items-center lg:justify-between">
            {renderColumn(LEFT, LEFT_OFFSETS)}
            {renderColumn(RIGHT, RIGHT_OFFSETS)}
          </div>

          <div className="pointer-events-auto mt-auto flex h-28 items-center justify-center lg:mt-0">
            <AnimatePresence mode="wait">
              {!locked && !allPlaced && (
                <motion.div key="tray" exit={{ opacity: 0, y: 8 }} transition={{ duration: 0.2 }}>
                  <HandTray
                    freeHandIds={freeHandIds}
                    total={HANDS_PER_INTRO}
                    onDrop={place}
                    onHover={setHovered}
                  />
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
                  className="h-12 rounded-md bg-primary px-6 font-medium text-primary-fg shadow-md transition-colors duration-200 ease-out hover:bg-primary-hover focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-bg focus-visible:outline-none"
                >
                  See my archetype
                </motion.button>
              )}
            </AnimatePresence>
          </div>
        </div>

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
      </LayoutGroup>
    </MotionConfig>
  );
}
