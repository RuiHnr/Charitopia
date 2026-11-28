"use client";

import { Plus } from "lucide-react";
import { motion, type PanInfo } from "motion/react";
import { useRef } from "react";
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
  10: "size-[46px]",
  20: "size-12",
  50: "size-13",
  100: "size-14",
};
// How far each coin in a stack sits above the one below it.
const STACK_STEP_PX = 4;

/** The gold face: lit from the top left, a rim, an engraved inner ring and the value. */
function coinFaceClass(amountEur: CoinAmount) {
  return [
    COIN_SIZE[amountEur],
    "rounded-full shadow-depth-coin bg-[radial-gradient(circle_at_35%_28%,var(--color-coin-light),var(--color-accent)_55%,var(--color-coin-rim))]",
  ].join(" ");
}

function DraggableCoin({
  amountEur,
  disabled,
  bottomPx,
  onDrop,
}: {
  amountEur: CoinAmount;
  disabled: boolean;
  bottomPx: number;
  onDrop: (target: DonationTarget, amountEur: CoinAmount) => void;
}) {
  // The pin, marker or tile under the coin, marked with data-active so it shows the gold drop ring.
  const hovered = useRef<HTMLElement | null>(null);
  const setHovered = (element: HTMLElement | null) => {
    if (hovered.current === element) return;
    hovered.current?.removeAttribute("data-active");
    element?.setAttribute("data-active", "");
    hovered.current = element;
  };

  return (
    <motion.div
      role="img"
      aria-label={
        disabled
          ? `${formatEur(amountEur)} coin, more than is left in your wallet. Top up to use it.`
          : `${formatEur(amountEur)} coin. Drag it onto a project pin or an organization.`
      }
      drag={!disabled}
      dragSnapToOrigin
      dragMomentum={false}
      whileDrag={{ scale: 1.15 }}
      onDrag={(_, info) => setHovered(targetUnder(info)?.element ?? null)}
      onDragEnd={(_, info) => {
        setHovered(null);
        const target = targetUnder(info)?.target;
        if (target) onDrop(target, amountEur);
      }}
      style={{ bottom: bottomPx }}
      // touch-none: on phones the drag must move the coin, not scroll or rotate the globe.
      className={[
        coinFaceClass(amountEur),
        "absolute z-10 flex touch-none select-none items-center justify-center",
        disabled ? "cursor-not-allowed opacity-50 saturate-50" : "cursor-grab active:cursor-grabbing",
      ].join(" ")}
    >
      <span aria-hidden className="absolute inset-[4px] rounded-full border border-coin-ring" />
      <span className="text-sm font-bold text-accent-fg tabular-nums [text-shadow:0_1px_0_var(--coin-emboss)]">
        {formatEur(amountEur)}
      </span>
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
  const below = Math.max(0, height - 1);
  return (
    // Reserve the tallest stack's height so every stack sits on the same baseline.
    <div className={`relative flex justify-center ${COIN_SIZE[amountEur]}`} style={{ marginTop: 2 * STACK_STEP_PX }}>
      {Array.from({ length: below }, (_, i) => (
        <div
          key={i}
          aria-hidden
          className={`absolute ${coinFaceClass(amountEur)}`}
          style={{ bottom: i * STACK_STEP_PX }}
        />
      ))}
      <DraggableCoin
        amountEur={amountEur}
        disabled={height === 0}
        bottomPx={below * STACK_STEP_PX}
        onDrop={onDrop}
      />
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

      <div className="flex items-end justify-between">
        {COIN_AMOUNTS.map((amount) => (
          <CoinStack key={amount} amountEur={amount} availableEur={availableEur} onDrop={onDrop} />
        ))}
      </div>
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
