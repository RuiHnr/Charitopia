"use client";

import { motion } from "motion/react";
import type { ReactNode } from "react";
import type { ArchetypeId } from "@/lib/types";
import { ARCHETYPE_COPY } from "./utopia-content";

// The archetype card's decorative border: a thin frame that breaks in the top-right and bottom-left
// corners for two hand-drawn ornaments (references_pics: a frame with leaf sprigs). Each archetype
// has its own motif, drawn in its category color. All shapes use a 100×100 viewBox.

const S = { fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round" } as const;

/** A leaf: an ellipse at (x, y), tilted by `angle` degrees. */
function Leaf({ x, y, angle }: { x: number; y: number; angle: number }) {
  return <ellipse cx={x} cy={y} rx={8} ry={3.6} fill="currentColor" transform={`rotate(${angle} ${x} ${y})`} />;
}

/** Four-point sparkle. */
function Star({ x, y, r = 5 }: { x: number; y: number; r?: number }) {
  const k = r * 0.28;
  return (
    <path
      d={`M${x} ${y - r}L${x + k} ${y - k}L${x + r} ${y}L${x + k} ${y + k}L${x} ${y + r}L${x - k} ${y + k}L${x - r} ${y}L${x - k} ${y - k}Z`}
      fill="currentColor"
    />
  );
}

function Heart({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <path
      d="M0 6C-10 -1 -7 -10 0 -5C7 -10 10 -1 0 6Z"
      fill="currentColor"
      transform={`translate(${x} ${y}) scale(${s})`}
    />
  );
}

function Plus({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return <path d="M-4 0H4M0 -4V4" {...S} strokeWidth={2.4} transform={`translate(${x} ${y}) scale(${s})`} />;
}

function Paw({ x, y, angle, s = 1 }: { x: number; y: number; angle: number; s?: number }) {
  return (
    <g fill="currentColor" transform={`translate(${x} ${y}) rotate(${angle}) scale(${s})`}>
      <ellipse cx={0} cy={4} rx={6.5} ry={5.5} />
      <circle cx={-7} cy={-4} r={2.6} />
      <circle cx={-2.6} cy={-8.5} r={2.6} />
      <circle cx={2.6} cy={-8.5} r={2.6} />
      <circle cx={7} cy={-4} r={2.6} />
    </g>
  );
}

function House({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M-14 0L0 -13L14 0" {...S} />
      <path d="M-10 -3V16H10V-3" {...S} />
      <path d="M-3 16V7H3V16" {...S} />
    </g>
  );
}

/** A curved stem with paired leaves, hanging down from the top-right corner. */
function Sprig() {
  const nodes = [
    [70, 16],
    [66, 30],
    [62, 44],
    [58, 58],
    [53, 71],
  ] as const;
  return (
    <g>
      <path d="M74 4C66 30 62 58 46 90" {...S} strokeWidth={1.6} />
      {nodes.map(([x, y]) => (
        <g key={y}>
          <Leaf x={x - 10} y={y + 2} angle={-28} />
          <Leaf x={x + 10} y={y - 1} angle={28} />
        </g>
      ))}
      <Leaf x={48} y={84} angle={-60} />
    </g>
  );
}

type Ornaments = { topRight: ReactNode; bottomLeft: ReactNode };

const ORNAMENTS: Record<ArchetypeId, Ornaments> = {
  // Forest Friend: leaf sprigs, as in the reference.
  guardian: {
    topRight: <Sprig />,
    bottomLeft: (
      <g transform="rotate(180 50 50)">
        <Sprig />
      </g>
    ),
  },
  // Bookworm: an open book; a pencil with stars.
  educator: {
    topRight: (
      <g>
        <path d="M18 44Q34 36 50 44V80Q34 72 18 80Z" {...S} />
        <path d="M82 44Q66 36 50 44V80Q66 72 82 80Z" {...S} />
        <path d="M25 52Q34 48 43 52M25 60Q34 56 43 60M57 52Q66 48 75 52M57 60Q66 56 75 60" {...S} strokeWidth={1.4} />
        <Star x={68} y={20} r={6} />
        <Star x={84} y={32} r={3.5} />
      </g>
    ),
    bottomLeft: (
      <g>
        <g transform="rotate(-38 46 56)">
          <rect x={22} y={50} width={44} height={12} rx={2} {...S} />
          <path d="M66 50L80 56L66 62" {...S} />
          <path d="M22 50V62M30 50V62" {...S} strokeWidth={1.4} />
        </g>
        <Star x={22} y={24} r={6} />
        <Star x={74} y={82} r={4} />
        <Star x={10} y={44} r={3.5} />
      </g>
    ),
  },
  // Paw Pal: a trail of paw prints.
  protector: {
    topRight: (
      <g>
        <Paw x={28} y={78} angle={35} s={1.4} />
        <Paw x={70} y={30} angle={35} s={1.6} />
      </g>
    ),
    bottomLeft: (
      <g>
        <Paw x={28} y={72} angle={-145} s={1.6} />
        <Paw x={72} y={24} angle={-145} s={1.4} />
      </g>
    ),
  },
  // Care Giver: first aid. A first-aid kit; a bandage strip and plus signs.
  healer: {
    topRight: (
      <g>
        <rect x={24} y={40} width={54} height={40} rx={8} {...S} />
        <path d="M40 40V32H62V40" {...S} />
        <path d="M51 50V70M41 60H61" {...S} strokeWidth={5} />
        <Plus x={86} y={20} />
        <Plus x={16} y={24} s={0.8} />
      </g>
    ),
    bottomLeft: (
      <g>
        <g transform="rotate(-35 50 56)">
          <rect x={12} y={46} width={76} height={20} rx={10} {...S} />
          <rect x={38} y={49} width={24} height={14} rx={3} fill="currentColor" opacity={0.45} />
          <circle cx={22} cy={56} r={1.3} fill="currentColor" />
          <circle cx={28} cy={52} r={1.3} fill="currentColor" />
          <circle cx={28} cy={60} r={1.3} fill="currentColor" />
          <circle cx={72} cy={52} r={1.3} fill="currentColor" />
          <circle cx={72} cy={60} r={1.3} fill="currentColor" />
          <circle cx={78} cy={56} r={1.3} fill="currentColor" />
        </g>
        <Plus x={16} y={18} />
        <Plus x={84} y={86} s={0.8} />
      </g>
    ),
  },
  // Kind Neighbor: two little houses with a heart; a trail of hearts.
  neighbor: {
    topRight: (
      <g>
        <House x={34} y={62} s={1} />
        <House x={66} y={58} s={1.15} />
        <Heart x={50} y={26} s={1.3} />
      </g>
    ),
    bottomLeft: (
      <g>
        <Heart x={22} y={78} s={1.4} />
        <Heart x={46} y={56} s={1} />
        <Heart x={66} y={36} s={0.7} />
      </g>
    ),
  },
  // Humanitarian Hero: a relief tent; a dove with an olive twig.
  "first-responder": {
    topRight: (
      <g>
        <path d="M18 80L50 30L82 80Z" {...S} />
        <path d="M50 30L42 80M50 30L58 80" {...S} strokeWidth={1.6} />
        <path d="M12 80H88" {...S} />
        <path d="M50 30V16L62 20L50 24" {...S} strokeWidth={1.6} />
      </g>
    ),
    bottomLeft: (
      <g>
        <path
          d="M14 64C24 54 44 52 58 58C66 52 74 50 82 52C78 58 72 62 66 64C56 74 36 76 24 72L12 80L16 68Z"
          fill="currentColor"
        />
        <path d="M34 58C38 40 54 30 72 26C66 40 58 52 48 60Z" fill="currentColor" opacity={0.6} />
        <path d="M82 54C86 50 90 46 92 40" {...S} strokeWidth={1.4} />
        <Leaf x={88} y={44} angle={-60} />
      </g>
    ),
  },
  // World Hugger: a mini globe in a garland of all six motifs.
  "all-rounder": {
    topRight: (
      <g>
        <circle cx={58} cy={44} r={20} {...S} />
        <ellipse cx={58} cy={44} rx={9} ry={20} {...S} strokeWidth={1.4} />
        <path d="M38 44H78" {...S} strokeWidth={1.4} />
        <Heart x={24} y={22} s={0.9} />
        <Star x={88} y={16} r={5} />
        <Leaf x={24} y={74} angle={-40} />
        <Paw x={86} y={80} angle={20} s={0.7} />
      </g>
    ),
    bottomLeft: (
      <g>
        <Heart x={16} y={30} s={1} />
        <Leaf x={22} y={54} angle={60} />
        <Paw x={30} y={78} angle={-20} s={0.9} />
        <Star x={56} y={84} r={5} />
        <Plus x={80} y={88} s={1} />
      </g>
    ),
  },
};

const LINE = "absolute bg-current";
const DRAW = { duration: 0.6, ease: [0.22, 1, 0.36, 1] } as const;

/** Decorative only (aria-hidden): the card's text says everything. */
export function ArchetypeFrame({ archetype }: { archetype: ArchetypeId }) {
  const { topRight, bottomLeft } = ORNAMENTS[archetype];
  return (
    <div aria-hidden className={`pointer-events-none absolute inset-0 opacity-60 ${ARCHETYPE_COPY[archetype].iconClass}`}>
      {/* Top and left grow out of the top-left corner, right and bottom out of the bottom-right. */}
      <motion.div className={`${LINE} top-4 right-28 left-4 h-0.5 origin-left`} initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={DRAW} />
      <motion.div className={`${LINE} top-4 bottom-28 left-4 w-0.5 origin-top`} initial={{ scaleY: 0 }} animate={{ scaleY: 1 }} transition={DRAW} />
      <motion.div className={`${LINE} top-28 right-4 bottom-4 w-0.5 origin-bottom`} initial={{ scaleY: 0 }} animate={{ scaleY: 1 }} transition={DRAW} />
      <motion.div className={`${LINE} right-4 bottom-4 left-28 h-0.5 origin-right`} initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={DRAW} />

      <motion.svg
        viewBox="0 0 100 100"
        className="absolute top-1 right-1 size-28"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.4, delay: 0.35 }}
      >
        {topRight}
      </motion.svg>
      <motion.svg
        viewBox="0 0 100 100"
        className="absolute bottom-1 left-1 size-28"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.4, delay: 0.35 }}
      >
        {bottomLeft}
      </motion.svg>
    </div>
  );
}
