"use client";

import { Heart } from "lucide-react";
import { motion } from "motion/react";
import { createPortal } from "react-dom";

/** One burst: where on screen a building was just placed, and the building's category color. */
export type Burst = { id: number; x: number; y: number; colorClass: string };

/** Three hearts, staggered, each drifting a little to its own side as it rises. */
const HEARTS = [
  { dx: -14, rise: 52, delay: 0 },
  { dx: 6, rise: 60, delay: 0.08 },
  { dx: 18, rise: 44, delay: 0.16 },
];
/** Per heart; with the last one's delay the whole burst is gone within about 900 ms. */
const DURATION = 0.74;

/**
 * A small burst of hearts rising from a freshly placed building: the intro's reward for each
 * place. Portaled to the body and fixed at the drop point, so the globe's transforms can't shift it.
 * Under reduced motion (the intro's MotionConfig) the hearts only fade, without rising.
 */
export function HeartBurst({ burst, onDone }: { burst: Burst; onDone: () => void }) {
  return createPortal(
    <div aria-hidden className={`pointer-events-none fixed z-50 ${burst.colorClass}`} style={{ left: burst.x, top: burst.y }}>
      {HEARTS.map((heart, i) => (
        // The outer span centers the heart on the drop point; Motion moves the inner one.
        <span key={i} className="absolute -translate-x-1/2 -translate-y-1/2">
          <motion.span
            className="block"
            initial={{ opacity: 0, x: 0, y: 0, scale: 0.6 }}
            animate={{ opacity: [0, 1, 0], x: heart.dx, y: -heart.rise, scale: 1 }}
            transition={{ duration: DURATION, delay: heart.delay, ease: "easeOut", opacity: { duration: DURATION, delay: heart.delay, times: [0, 0.2, 1] } }}
            onAnimationComplete={i === HEARTS.length - 1 ? onDone : undefined}
          >
            <Heart className="size-5 fill-current drop-shadow-sm" />
          </motion.span>
        </span>
      ))}
    </div>,
    document.body,
  );
}
