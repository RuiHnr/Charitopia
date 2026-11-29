"use client";

import { AnimatePresence } from "motion/react";
import type { RefObject } from "react";
import type { CoinAmount, DonationTarget } from "@/lib/allocation";
import type { FlowPlan } from "@/lib/flow";
import { formatEur } from "@/lib/format";
import type { Review } from "@/lib/review";
import { walletView, type Checkout } from "@/lib/wallet-view";
import { CoinTray } from "./CoinTray";
import { FlowReceipt } from "./FlowReceipt";
import { GiftList } from "./GiftList";
import { PaymentCard } from "./PaymentCard";
import { PaymentStep } from "./PaymentStep";
import { Button } from "./ui/Button";

type GivingPanelProps = {
  panelRef: RefObject<HTMLElement | null>;
  givenTotalEur: number;
  review: Review;
  checkout: Checkout;
  payError: string | null;
  /** After paying: the receipt shows once the money has landed. */
  receipt: FlowPlan["receipt"] | null;
  message: { tone: "success" | "danger"; text: string } | null;
  onDrop: (target: DonationTarget, amountEur: CoinAmount) => void;
  onRemoveCoin: (coinId: string) => void;
  onCheckout: () => void;
  onPay: () => void;
  onBack: () => void;
  onDone: () => void;
};

/**
 * The wallet (GLOSSARY): the left column of the globe screen, opposite the browse panel. Top: the
 * payment card. Middle, one area whose content changes: your gift → paying → the flow receipt, so
 * nothing floats over the globe and no space waits empty. Bottom: the coins. On phones it's a sheet
 * at the bottom.
 */
export function GivingPanel({
  panelRef,
  givenTotalEur,
  review,
  checkout,
  payError,
  receipt,
  message,
  onDrop,
  onRemoveCoin,
  onCheckout,
  onPay,
  onBack,
  onDone,
}: GivingPanelProps) {
  const total = review.total.amountEur;
  const view = walletView(checkout, receipt !== null);

  return (
    <section
      ref={panelRef}
      aria-label="Wallet"
      className="pointer-events-auto absolute inset-x-4 bottom-4 flex max-h-1/2 flex-col gap-4 overflow-hidden rounded-xl bg-surface p-4 shadow-md sm:inset-x-auto sm:top-24 sm:bottom-4 sm:left-4 sm:max-h-none sm:w-90 sm:p-5"
    >
      {/* Phones: the card would eat the sheet, so the gift total shows in the button instead. */}
      <div className="hidden sm:block">
        <PaymentCard giftEur={total} givenTotalEur={givenTotalEur} />
      </div>

      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
        <AnimatePresence mode="wait" initial={false}>
          {view.middle === "receipt" && receipt ? (
            <FlowReceipt key="receipt" receipt={receipt} onDone={onDone} />
          ) : view.middle === "pay" && checkout !== "gift" ? (
            <PaymentStep key="pay" totalEur={total} phase={checkout} error={payError} onPay={onPay} onBack={onBack} />
          ) : (
            <GiftList key="gift" review={review} locked={false} onRemoveCoin={onRemoveCoin} />
          )}
        </AnimatePresence>
      </div>

      {/* Only while building the gift: paying and the receipt get the room (the coins would rest anyway). */}
      {view.coinsActive && (
        <div className="flex flex-col gap-3 border-t border-border pt-4">
          <CoinTray disabled={false} onDrop={onDrop} />
          <p aria-live="polite" className={`min-h-5 text-sm ${message?.tone === "danger" ? "text-danger" : "text-success"}`}>
            {message?.text}
          </p>
          {view.showCheckoutButton && (
            <Button variant="solid" size="lg" ringOffset="surface" onClick={onCheckout} disabled={total === 0}>
              {total > 0 ? `Review & pay ${formatEur(total)}` : "Drop a coin to give"}
            </Button>
          )}
        </div>
      )}
    </section>
  );
}
