"use client";

import { Plus } from "lucide-react";
import { AnimatePresence, MotionConfig, motion, type PanInfo } from "motion/react";
import { useRef, useState } from "react";
import { COIN_AMOUNTS, stackHeight, type CoinAmount, type DonationTarget } from "@/lib/allocation";
import { TOP_UP_EUR } from "@/lib/donations";
import { formatEur } from "@/lib/format";
import { dropTargetAt } from "@/lib/drop-target";
import { Button } from "./ui/Button";

// Motion reports page coordinates; elementsFromPoint wants viewport ones.
const targetUnder = (info: PanInfo) => dropTargetAt(info.point.x - window.scrollX, info.point.y - window.scrollY);

// Size tells values apart before you read them (ADR 0003). All five fit one row of the 320px wallet.
const COIN_SIZE: Record<CoinAmount, string> = {
  5: "size-11",
  10: "size-11.5",
  20: "size-12",
  50: "size-13",
  100: "size-14",
};
// Each coin in a stack sits this far above the one below it. The stack's mt-2 reserves the offset of
// the tallest stack (MAX_STACK_HEIGHT coins) so every stack shares a baseline.
const STACK_STEP_PX = 4;
const EASE_OUT = [0.22, 1, 0.36, 1] as const;

const coinClass = (amountEur: CoinAmount) =>
  `${COIN_SIZE[amountEur]} relative flex items-center justify-center rounded-full shadow-depth-coin bg-coin-face`;

/** The gold face's contents: an engraved inner ring and the value. */
function CoinFace({ amountEur }: { amountEur: CoinAmount }) {
  return (
    <>
      <span aria-hidden className="absolute inset-1 rounded-full border border-coin-ring" />
      <span aria-hidden className="text-base font-bold text-accent-fg tabular-nums text-shadow-coin">
        {formatEur(amountEur)}
      </span>
    </>
  );
}

/** One coin in a stack. Only the top one drags; the others are the stack's body. */
function StackCoin({
  amountEur,
  slot,
  top,
  disabled,
  onDropped,
}: {
  amountEur: CoinAmount;
  /** 0 is the bottom of the stack. */
  slot: number;
  top: boolean;
  disabled: boolean;
  onDropped: (target: DonationTarget) => void;
}) {
  const [dragging, setDragging] = useState(false);
  // The pin, marker or tile under the coin, marked with data-active so it shows the gold drop ring.
  const hovered = useRef<HTMLElement | null>(null);
  const setHovered = (element: HTMLElement | null) => {
    if (hovered.current === element) return;
    hovered.current?.removeAttribute("data-active");
    element?.setAttribute("data-active", "");
    hovered.current = element;
  };

  return (
    // The outer layer places the coin in the stack: a refill lifts the coins already there one step
    // while the new one fades in at the bottom. The inner layer is what the donor drags.
    <motion.div
      className={`absolute bottom-0 ${dragging ? "z-20" : top ? "z-10" : ""}`}
      initial={{ y: STACK_STEP_PX, opacity: 0 }}
      animate={{ y: -slot * STACK_STEP_PX, opacity: 1 }}
      transition={{ duration: 0.24, ease: EASE_OUT }}
    >
      {top ? (
        <motion.div
          role="img"
          aria-label={
            disabled
              ? `${formatEur(amountEur)} coin, more than is left in your wallet. Top up to use it.`
              : `${formatEur(amountEur)} coin. Drag it onto a project pin or an organization.`
          }
          drag={!disabled}
          // Only a drop away from any target snaps back; a dropped coin unmounts where it landed.
          dragSnapToOrigin
          dragMomentum={false}
          whileDrag={{ scale: 1.15 }}
          onDragStart={() => setDragging(true)}
          onDrag={(_, info) => setHovered(targetUnder(info)?.element ?? null)}
          onDragEnd={(_, info) => {
            setHovered(null);
            setDragging(false);
            const target = targetUnder(info)?.target;
            if (target) onDropped(target);
          }}
          // Sighted donors get the reason too (DESIGN.md §States: disabled needs a tooltip).
          title={disabled ? "Top up to use this coin" : undefined}
          // touch-none: on phones the drag must move the coin, not scroll or rotate the globe.
          className={[
            coinClass(amountEur),
            "touch-none select-none",
            disabled ? "cursor-not-allowed opacity-50" : "cursor-grab active:cursor-grabbing",
          ].join(" ")}
        >
          <CoinFace amountEur={amountEur} />
        </motion.div>
      ) : (
        <div aria-hidden className={coinClass(amountEur)}>
          <CoinFace amountEur={amountEur} />
        </div>
      )}
    </motion.div>
  );
}

/**
 * A coin stack (GLOSSARY): the top coin drags, the coins below stay, and the height shows how many
 * of this coin the wallet still covers. None covered: one dimmed coin that doesn't drag.
 */
function CoinStack({
  amountEur,
  availableEur,
  onDrop,
}: {
  amountEur: CoinAmount;
  availableEur: number;
  onDrop: (target: DonationTarget, amountEur: CoinAmount) => void;
}) {
  const height = stackHeight(amountEur, availableEur);
  // Coins handed out so far. Keys count up from it, top first, so after a drop the dropped coin's key
  // is gone (it vanishes where it landed), the rest keep theirs and slide up a slot, and a new key
  // enters at the bottom when the wallet still covers it.
  const [taken, setTaken] = useState(0);
  const onDropped = (target: DonationTarget) => {
    setTaken((t) => t + 1);
    onDrop(target, amountEur);
  };

  // Drawn bottom first so the top coin paints last.
  const coins =
    height === 0
      ? [{ key: "empty", slot: 0, top: true }]
      : Array.from({ length: height }, (_, i) => ({
          key: String(taken + i),
          slot: height - 1 - i,
          top: i === 0,
        })).reverse();

  return (
    <div className={`relative mt-2 flex justify-center ${COIN_SIZE[amountEur]}`}>
      {/* initial={false}: coins there on first paint don't fade in; only refills do. */}
      <AnimatePresence initial={false}>
        {coins.map((coin) => (
          <StackCoin
            key={coin.key}
            amountEur={amountEur}
            slot={coin.slot}
            top={coin.top}
            disabled={height === 0}
            onDropped={onDropped}
          />
        ))}
      </AnimatePresence>
    </div>
  );
}

type CoinWalletProps = {
  /** Wallet balance minus what is already allocated: what the coins can still cover. */
  availableEur: number;
  allocatedEur: number;
  /** What the review holds, e.g. "2 projects and 1 organization". */
  targetSummary: string;
  message: { tone: "success" | "danger"; text: string } | null;
  toppingUp: boolean;
  onDrop: (target: DonationTarget, amountEur: CoinAmount) => void;
  onTopUp: () => void;
  onReview: () => void;
};

export function CoinWallet({
  availableEur,
  allocatedEur,
  targetSummary,
  message,
  toppingUp,
  onDrop,
  onTopUp,
  onReview,
}: CoinWalletProps) {
  return (
    <section
      aria-label="Wallet"
      className="flex w-80 max-w-full flex-col gap-4 rounded-lg border border-border bg-surface p-6 shadow-md"
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm text-fg-muted">Demo wallet</p>
          <p className="text-3xl font-bold tabular-nums">{formatEur(availableEur)}</p>
        </div>
        <Button variant="raised" size="sm" ringOffset="surface" onClick={onTopUp} disabled={toppingUp}>
          <Plus className="size-4" aria-hidden />
          Top up {formatEur(TOP_UP_EUR)}
        </Button>
      </div>

      <MotionConfig reducedMotion="user">
        <div className="flex items-end justify-between">
          {COIN_AMOUNTS.map((amount) => (
            <CoinStack key={amount} amountEur={amount} availableEur={availableEur} onDrop={onDrop} />
          ))}
        </div>
      </MotionConfig>
      <p className="text-sm text-fg-muted">Drag a coin onto a project pin or an organization.</p>

      <p aria-live="polite" className={message?.tone === "danger" ? "text-sm text-danger" : "text-sm text-success"}>
        {message?.text}
      </p>

      {allocatedEur > 0 && (
        <Button variant="solid" size="lg" ringOffset="surface" onClick={onReview}>
          Review {formatEur(allocatedEur)} for {targetSummary}
        </Button>
      )}
    </section>
  );
}
