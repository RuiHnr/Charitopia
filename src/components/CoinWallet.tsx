"use client";

import { Plus } from "lucide-react";
import { motion, type PanInfo } from "motion/react";
import { useRef } from "react";
import { COIN_AMOUNTS, type CoinAmount } from "@/lib/allocation";
import { TOP_UP_EUR } from "@/lib/donations";
import { formatEur } from "@/lib/format";
import { PIN_DROP_ATTRIBUTE, pinAt } from "@/lib/pin-drop";

// Motion reports page coordinates; elementsFromPoint wants viewport ones.
const pinUnder = (info: PanInfo) => pinAt(info.point.x - window.scrollX, info.point.y - window.scrollY);

function Coin({
  amountEur,
  disabled,
  onDrop,
}: {
  amountEur: CoinAmount;
  disabled: boolean;
  onDrop: (projectId: string, amountEur: CoinAmount) => void;
}) {
  // The pin currently under the coin, marked with data-active so it grows (see Globe pinElement).
  const hovered = useRef<HTMLElement | null>(null);
  const setHovered = (pin: HTMLElement | null) => {
    if (hovered.current === pin) return;
    hovered.current?.removeAttribute("data-active");
    pin?.setAttribute("data-active", "");
    hovered.current = pin;
  };

  return (
    <motion.div
      role="img"
      aria-label={
        disabled
          ? `${formatEur(amountEur)} coin, more than is left in your wallet.`
          : `${formatEur(amountEur)} coin. Drag it onto a project pin.`
      }
      drag={!disabled}
      dragSnapToOrigin
      dragMomentum={false}
      whileDrag={{ scale: 1.15 }}
      onDrag={(_, info) => setHovered(pinUnder(info))}
      onDragEnd={(_, info) => {
        setHovered(null);
        const projectId = pinUnder(info)?.getAttribute(PIN_DROP_ATTRIBUTE);
        if (projectId) onDrop(projectId, amountEur);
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
  projectCount: number;
  message: { tone: "success" | "danger"; text: string } | null;
  toppingUp: boolean;
  onDrop: (projectId: string, amountEur: CoinAmount) => void;
  onTopUp: () => void;
  onReview: () => void;
};

export function CoinWallet({
  availableEur,
  allocatedEur,
  projectCount,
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
      <p className="text-sm text-fg-muted">Drag a coin onto a project pin.</p>

      <p aria-live="polite" className={message?.tone === "danger" ? "text-sm text-danger" : "text-sm text-success"}>
        {message?.text}
      </p>

      {allocatedEur > 0 && (
        <button
          type="button"
          onClick={onReview}
          className="h-12 rounded-md bg-primary px-6 font-medium text-primary-fg transition-colors duration-200 ease-out hover:bg-primary-hover focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
        >
          Review {formatEur(allocatedEur)} for {projectCount} {projectCount === 1 ? "project" : "projects"}
        </button>
      )}
    </section>
  );
}
