"use client";

import { motion, useReducedMotion } from "motion/react";
import type { CSSProperties, ReactNode } from "react";

/** How long the front clouds take to close over the screen, and to part again. */
const CLOUDS_IN_MS = 650;
const CLOUDS_OUT_MS = 750;
/** The parallax: back layers trail the front one by up to this much. */
const MAX_LAG_MS = 80;
/** A small buffer, so the screen is surely covered before the globe switches behind it. */
const SETTLE_MS = 100;

/** When the clouds fully cover the screen, counted from mount: the globe may switch behind them. */
export const CLOUDS_COVERED_MS = CLOUDS_IN_MS + MAX_LAG_MS + SETTLE_MS;
/** When the clouds have fully left, counted from `covered` turning false. */
export const CLOUDS_GONE_MS = CLOUDS_OUT_MS + MAX_LAG_MS;

const EASE_IN_OUT = [0.65, 0, 0.35, 1] as const;
const EASE_OUT = [0.22, 1, 0.36, 1] as const;

// Each bank covers the half of the screen on its side of a diagonal through the center, so the two
// together always cover everything, whatever the aspect ratio. In vmax so it holds on any screen:
// the screen's half diagonal is at most ~71vmax, so a bank parked 90vmax out is fully off screen.
const BANK_ANGLE_DEG = 32;
const OFFSCREEN = "90vmax";
const BANK_WIDTH_VMAX = 220;
/** Bottom-left, then top-right: the second one lies over the first (see below). */
const BANKS = [
  { turn: 0, seed: 0 },
  { turn: 180, seed: 7 },
] as const;

/**
 * Back to front. Each layer is a row of puffs on a solid body; the back layers reach further past
 * the seam, so their scallops peek out above the layer in front (the layered react-clouds look).
 */
const LAYERS = [
  { color: "var(--color-primary-soft)", reach: 9, puff: 15, lagMs: MAX_LAG_MS },
  { color: "var(--color-bg-end)", reach: 5, puff: 13, lagMs: MAX_LAG_MS / 2 },
  { color: "var(--color-surface)", reach: 1, puff: 11, lagMs: 0 },
] as const;

// Fixed jitter (0..1), not Math.random(): the clouds look the same on every mount and resize.
const JITTER = [0.62, 0.15, 0.88, 0.37, 0.71, 0.05, 0.53, 0.94, 0.26, 0.79, 0.41, 0.12, 0.67, 0.33, 0.85, 0.58];

/**
 * The scalloped edge, after the box-shadow technique of react-clouds (github.com/sahil-tandon/react-clouds,
 * MIT): one circle, copied along the row by its own box-shadow, so a whole row is a single cheap element.
 */
function puffShadow(puff: number, color: string, seed: number): string {
  const shadows: string[] = [];
  for (let x = 0, i = seed; x < BANK_WIDTH_VMAX + puff; i++) {
    const j = JITTER[i % JITTER.length] ?? 0.5;
    shadows.push(`${x.toFixed(1)}vmax ${(j * puff * 0.3).toFixed(1)}vmax 0 ${color}`);
    x += puff * (0.45 + j * 0.2);
  }
  return shadows.join(", ");
}

type Props = {
  /** true: the clouds close (or stay closed); false: they part the way they came. */
  covered: boolean;
  /** Shown on the clouds once they have closed; leaves together with them. */
  children: ReactNode;
};

/**
 * The twist's cloud cover: two cloud banks sweep in from the bottom-left and top-right corners,
 * hide the switch from the utopia to the real globe, then part. With reduced motion, a plain fade.
 *
 * TODO(hackathon): the bank geometry and the puff rows are computed, so they use inline styles
 * (rotation, vmax sizes, the box-shadow row), which DESIGN.md §Tokens bans. Colors are still tokens.
 */
export function TwistClouds({ covered, children }: Props) {
  const reduceMotion = useReducedMotion();

  return (
    <div
      // Blocks the globe while the clouds are closed; lets go as soon as they start to part.
      className={`absolute inset-0 z-40 overflow-hidden ${covered ? "pointer-events-auto" : "pointer-events-none"}`}
      aria-live="polite"
    >
      {reduceMotion ? (
        <motion.div
          className="absolute inset-0 bg-bg-end"
          initial={{ opacity: 0 }}
          animate={{ opacity: covered ? 1 : 0 }}
          transition={{ duration: (covered ? CLOUDS_IN_MS : CLOUDS_OUT_MS) / 1000 }}
        />
      ) : (
        // Bank by bank: the top-right bank lies over the bottom-left one, so its tinted back layers
        // trace the seam. Layer by layer, both fronts are the same white and the seam vanishes.
        BANKS.flatMap((bank) =>
          LAYERS.map((layer, depth) => (
            <div
              key={`${bank.turn}-${depth}`}
              className="absolute top-1/2 left-1/2 size-0"
              style={{ transform: `rotate(${BANK_ANGLE_DEG + bank.turn}deg)` }}
            >
              <motion.div
                className="absolute"
                style={{ left: `-${BANK_WIDTH_VMAX / 2}vmax`, top: `-${layer.reach}vmax`, width: `${BANK_WIDTH_VMAX}vmax` }}
                initial={{ y: OFFSCREEN }}
                animate={{ y: covered ? "0vmax" : OFFSCREEN }}
                transition={
                  covered
                    ? // A little overshoot: the banks push past the seam, which stays covered.
                      { type: "spring", visualDuration: CLOUDS_IN_MS / 1000, bounce: 0.2, delay: layer.lagMs / 1000 }
                    : { duration: CLOUDS_OUT_MS / 1000, delay: layer.lagMs / 1000, ease: EASE_IN_OUT }
                }
              >
                <CloudRow puff={layer.puff} color={layer.color} seed={bank.seed + depth * 5} />
              </motion.div>
            </div>
          )),
        )
      )}

      <div className="absolute inset-0 flex items-center justify-center p-6">
        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={covered ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.96 }}
          transition={
            covered ? { duration: 0.4, delay: CLOUDS_IN_MS / 1000, ease: EASE_OUT } : { duration: CLOUDS_OUT_MS / 2000 }
          }
          className="text-center"
        >
          {children}
        </motion.div>
      </div>
    </div>
  );
}

function CloudRow({ puff, color, seed }: { puff: number; color: string; seed: number }) {
  const circle: CSSProperties = {
    width: `${puff}vmax`,
    height: `${puff}vmax`,
    left: `-${puff / 2}vmax`,
    top: `-${puff / 2}vmax`,
    background: color,
    boxShadow: puffShadow(puff, color, seed),
  };
  return (
    <div className="relative">
      <div className="absolute rounded-full" style={circle} />
      {/* The body under the puffs: deep enough to cover the bank's half of the screen. */}
      <div className="absolute inset-x-0 top-0" style={{ height: "110vmax", background: color }} />
    </div>
  );
}
