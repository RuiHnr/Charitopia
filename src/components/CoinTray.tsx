"use client";

import { AnimatePresence, MotionConfig, motion, type PanInfo } from "motion/react";
import { useId, useRef, useState, type FormEvent } from "react";
import {
  COIN_AMOUNTS,
  MAX_COIN_EUR,
  MAX_STACK_HEIGHT,
  MIN_COIN_EUR,
  parseCoinAmount,
  type CoinAmount,
  type DonationTarget,
} from "@/lib/allocation";
import { formatEur } from "@/lib/format";
import { dropTargetAt } from "@/lib/drop-target";
import { Button } from "./ui/Button";

// Motion reports page coordinates; elementsFromPoint wants viewport ones.
const targetUnder = (info: PanInfo) => dropTargetAt(info.point.x - window.scrollX, info.point.y - window.scrollY);

// Size tells values apart before you read them (ADR 0003). A custom coin is mid-sized.
const COIN_SIZE: Record<number, string> = {
  5: "size-11",
  10: "size-11.5",
  20: "size-12",
  50: "size-13",
  100: "size-14",
};
const coinSize = (amountEur: CoinAmount) => COIN_SIZE[amountEur] ?? "size-12.5";
// Each coin in a stack sits this far above the one below it. The stack's mt-2 reserves the offset of
// the tallest stack (MAX_STACK_HEIGHT coins) so every stack shares a baseline.
const STACK_STEP_PX = 4;
const EASE_OUT = [0.22, 1, 0.36, 1] as const;

const coinClass = (amountEur: CoinAmount) =>
  `${coinSize(amountEur)} relative flex items-center justify-center rounded-full shadow-depth-coin bg-coin-face`;

/** The gold face's contents: an engraved inner ring and the value. */
function CoinFace({ amountEur }: { amountEur: CoinAmount }) {
  return (
    <>
      <span aria-hidden className="absolute inset-1 rounded-full border border-coin-ring" />
      <span aria-hidden className={`font-bold text-accent-fg tabular-nums text-shadow-coin ${amountEur >= 100 ? "text-sm" : "text-base"}`}>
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
  /** While the donor pays or the money flows, coins don't drag. */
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
      className={`absolute bottom-0 ${dragging ? "z-50" : top ? "z-10" : ""}`}
      initial={{ y: STACK_STEP_PX, opacity: 0 }}
      animate={{ y: -slot * STACK_STEP_PX, opacity: 1 }}
      transition={{ duration: 0.24, ease: EASE_OUT }}
    >
      {top ? (
        <motion.div
          role="img"
          aria-label={`${formatEur(amountEur)} coin. Drag it onto a project pin or an organization.`}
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
 * A coin stack (GLOSSARY): the top coin drags, the coins below stay, and a new one refills from the
 * bottom. There's no wallet limit (the donor pays at send), so a stack is always full.
 */
function CoinStack({
  amountEur,
  disabled,
  onDrop,
}: {
  amountEur: CoinAmount;
  disabled: boolean;
  onDrop: (target: DonationTarget, amountEur: CoinAmount) => void;
}) {
  const height = MAX_STACK_HEIGHT;
  // Coins handed out so far. Keys count up from it, top first, so after a drop the dropped coin's key
  // is gone (it vanishes where it landed), the rest keep theirs and slide up a slot, and a new key
  // enters at the bottom when the wallet still covers it.
  const [taken, setTaken] = useState(0);
  const onDropped = (target: DonationTarget) => {
    setTaken((t) => t + 1);
    onDrop(target, amountEur);
  };

  // Drawn bottom first so the top coin paints last.
  const coins = Array.from({ length: height }, (_, i) => ({
    key: String(taken + i),
    slot: height - 1 - i,
    top: i === 0,
  })).reverse();

  return (
    <div className={`relative mt-2 flex justify-center ${coinSize(amountEur)}`}>
      {/* initial={false}: coins there on first paint don't fade in; only refills do. */}
      <AnimatePresence initial={false}>
        {coins.map((coin) => (
          <StackCoin
            key={coin.key}
            amountEur={amountEur}
            slot={coin.slot}
            top={coin.top}
            disabled={disabled}
            onDropped={onDropped}
          />
        ))}
      </AnimatePresence>
    </div>
  );
}

type CoinTrayProps = {
  /** While the donor pays or the money flows, the coins rest. */
  disabled: boolean;
  onDrop: (target: DonationTarget, amountEur: CoinAmount) => void;
};

/**
 * The coins (GLOSSARY: Coin): five standard stacks plus a custom coin the donor makes by typing an
 * amount. Coins are dragged onto pins, headquarters and organization tiles; they cost nothing until
 * the donor pays at send.
 */
export function CoinTray({ disabled, onDrop }: CoinTrayProps) {
  const inputId = useId();
  const [text, setText] = useState("");
  const [custom, setCustom] = useState<number | null>(null);
  const [invalid, setInvalid] = useState(false);

  const makeCoin = (e: FormEvent) => {
    e.preventDefault();
    const amount = parseCoinAmount(text);
    setInvalid(amount === null);
    if (amount !== null) setCustom(amount);
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="flex flex-col gap-3">
        <div className="flex items-end justify-between gap-1">
          {COIN_AMOUNTS.map((amount) => (
            <CoinStack key={amount} amountEur={amount} disabled={disabled} onDrop={onDrop} />
          ))}
        </div>
        <form onSubmit={makeCoin} className="flex items-end gap-3">
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <label htmlFor={inputId} className="text-xs font-medium text-fg-muted">
              Your own amount
            </label>
            <div className="flex gap-2">
              <input
                id={inputId}
                inputMode="numeric"
                placeholder={`$${MIN_COIN_EUR}–${MAX_COIN_EUR}`}
                value={text}
                onChange={(e) => {
                  setText(e.target.value);
                  setInvalid(false);
                }}
                aria-invalid={invalid}
                aria-describedby={invalid ? `${inputId}-error` : undefined}
                disabled={disabled}
                className="h-10 w-full min-w-0 rounded-md bg-surface px-3 text-fg tabular-nums shadow-sm placeholder:text-fg-subtle focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:opacity-50"
              />
              <Button variant="soft" size="md" ringOffset="surface" type="submit" disabled={disabled}>
                Make coin
              </Button>
            </div>
          </div>
          {/* The custom coin drags like the others, as often as wanted, until a new amount replaces it. */}
          {custom !== null && (
            <CoinStack key={custom} amountEur={custom} disabled={disabled} onDrop={onDrop} />
          )}
        </form>
        {invalid && (
          <p id={`${inputId}-error`} className="text-sm text-danger">
            Whole dollars from ${MIN_COIN_EUR} to ${MAX_COIN_EUR}.
          </p>
        )}
      </div>
    </MotionConfig>
  );
}
