"use client";

import { Plus } from "lucide-react";
import { motion, type PanInfo } from "motion/react";
import { useRef } from "react";
import { COIN_AMOUNTS, type CoinAmount, type DonationTarget } from "@/lib/allocation";
import { TOP_UP_EUR } from "@/lib/donations";
import { formatEur } from "@/lib/format";
import { dropTargetAt } from "@/lib/drop-target";

// Motion reports page coordinates; elementsFromPoint wants viewport ones.
const targetUnder = (info: PanInfo) => dropTargetAt(info.point.x - window.scrollX, info.point.y - window.scrollY);

function Coin({
  amountEur,
  disabled,
  onDrop,
}: {
  amountEur: CoinAmount;
  disabled: boolean;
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
          ? `${formatEur(amountEur)} coin, more than is left in your wallet.`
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
        if (target?.id) onDrop(target, amountEur);
      }}
      // touch-none: on phones the drag must move the coin, not scroll or rotate the globe.
      className={[
        "relative z-10 flex size-14 touch-none select-none items-center justify-center rounded-full border-2 border-surface bg-accent text-base font-semibold text-accent-fg tabular-nums shadow-md",
        disabled ? "cursor-not-allowed opacity-50" : "cursor-grab active:cursor-grabbing",
      ].join(" ")}
    >
      {formatEur(amountEur)}
    </motion.div>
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
        <button
          type="button"
          onClick={onTopUp}
          disabled={toppingUp}
          className="flex h-8 items-center gap-1 rounded-md border border-border bg-surface px-3 text-sm font-medium text-fg transition-colors duration-200 ease-out hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-bg disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Plus className="size-4" aria-hidden />
          Top up {formatEur(TOP_UP_EUR)}
        </button>
      </div>

      <div className="flex gap-3">
        {COIN_AMOUNTS.map((amount) => (
          <Coin key={amount} amountEur={amount} disabled={amount > availableEur} onDrop={onDrop} />
        ))}
      </div>
      <p className="text-sm text-fg-muted">Drag a coin onto a project pin or an organization.</p>

      <p aria-live="polite" className={message?.tone === "danger" ? "text-sm text-danger" : "text-sm text-success"}>
        {message?.text}
      </p>

      {allocatedEur > 0 && (
        <button
          type="button"
          onClick={onReview}
          className="h-12 rounded-md bg-primary px-6 font-medium text-primary-fg transition-colors duration-200 ease-out hover:bg-primary-hover focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
        >
          Review {formatEur(allocatedEur)} for {targetSummary}
        </button>
      )}
    </section>
  );
}
