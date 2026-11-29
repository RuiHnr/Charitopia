"use client";

import { motion, useReducedMotion } from "motion/react";
import type { CSSProperties, ReactNode } from "react";

/** How long the clouds take to close over the screen, and to part again. */
export const CLOUDS_IN_MS = 650;
export const CLOUDS_OUT_MS = 750;

const EASE_IN_OUT = [0.65, 0, 0.35, 1] as const;

// Each bank covers the half of the screen on its side of a diagonal through the center, so the two
// together always cover everything, whatever the aspect ratio. In vmax so it holds on any screen:
// the screen's half diagonal is at most ~71vmax, so a bank parked 90vmax out is fully off screen.
const BANK_ANGLE_DEG = 32;
const OFFSCREEN = "90vmax";

/**
 * Back to front. Each layer is a row of puffs on a solid body; the back layers reach further past
 * the seam, so their scallops peek out above the layer in front (the layered react-clouds look).
 * `lag` is the parallax: back layers trail the front one a little.
 */
const LAYERS = [
  { color: "var(--color-primary-soft)", reach: 9, puff: 15, lag: 0.08 },
  { color: "var(--color-bg-end)", reach: 5, puff: 13, lag: 0.04 },
  { color: "var(--color-surface)", reach: 1, puff: 11, lag: 0 },
] as const;

// Fixed jitter (0..1), not Math.random(): the clouds look the same on every mount and resize.
const JITTER = [0.62, 0.15, 0.88, 0.37, 0.71, 0.05, 0.53, 0.94, 0.26, 0.79, 0.41, 0.12, 0.67, 0.33, 0.85, 0.58];
const BANK_WIDTH_VMAX = 220;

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
 */
export function CloudTransition({ covered, children }: Props) {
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
        ([0, 180] as const).flatMap((turn) =>
          LAYERS.map((layer, depth) => (
            <div
              key={`${depth}-${turn}`}
              className="absolute top-1/2 left-1/2 size-0"
              style={{ transform: `rotate(${BANK_ANGLE_DEG + turn}deg)` }}
            >
              <motion.div
                className="absolute"
                style={{ left: `-${BANK_WIDTH_VMAX / 2}vmax`, top: `-${layer.reach}vmax`, width: `${BANK_WIDTH_VMAX}vmax` }}
                initial={{ y: OFFSCREEN }}
                animate={{ y: covered ? "0vmax" : OFFSCREEN }}
                transition={{
                  duration: (covered ? CLOUDS_IN_MS : CLOUDS_OUT_MS) / 1000,
                  delay: layer.lag,
                  ease: covered ? [0.22, 1, 0.36, 1] : EASE_IN_OUT,
                }}
              >
                <CloudRow puff={layer.puff} color={layer.color} seed={depth * 5 + turn / 60} />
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
            covered
              ? { duration: 0.4, delay: CLOUDS_IN_MS / 1000, ease: [0.22, 1, 0.36, 1] }
              : { duration: CLOUDS_OUT_MS / 2000 }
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
      <div className="absolute inset-x-0 top-0 h-[110vmax]" style={{ background: color }} />
    </div>
  );
}
