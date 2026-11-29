"use client";

import { AnimatePresence } from "motion/react";
import type { RefObject } from "react";
import type { CoinAmount, DonationTarget } from "@/lib/allocation";
import { formatEur } from "@/lib/format";
import type { Review } from "@/lib/review";
import type { Payment } from "@/lib/receipts";
import type { GlobeData } from "@/lib/types";
import { walletView, type Checkout } from "@/lib/wallet-view";
import { CoinTray } from "./CoinTray";
import { GiftList } from "./GiftList";
import { PaymentCard } from "./PaymentCard";
import { PaymentStep } from "./PaymentStep";
import { ReceiptHistory } from "./ReceiptHistory";
import { ThankYou } from "./ThankYou";
import { Button } from "./ui/Button";

type GivingPanelProps = {
  panelRef: RefObject<HTMLElement | null>;
  givenTotalEur: number;
  review: Review;
  checkout: Checkout;
  payError: string | null;
  /** The last gift's total, for the thank-you once it has landed. */
  paidEur: number;
  message: { tone: "success" | "danger"; text: string } | null;
  onDrop: (target: DonationTarget, amountEur: CoinAmount) => void;
  onRemoveCoin: (coinId: string) => void;
  onCheckout: () => void;
  onPay: () => void;
  onBack: () => void;
  /** "Your gift" or the receipt history; switched by the tabs under the card. */
  tab: WalletTab;
  onTabChange: (tab: WalletTab) => void;
  receipts: { status: "loading" | "error" | "ready"; payments: Payment[]; retry: () => void };
  data: GlobeData;
  onOpenReceipt: (payment: Payment) => void;
};

export type WalletTab = "gift" | "receipts";

const TABS: { id: WalletTab; label: string }[] = [
  { id: "gift", label: "Your gift" },
  { id: "receipts", label: "Receipts" },
];

/**
 * The wallet (GLOSSARY): the left column of the globe screen, opposite the browse panel. Top: the
 * payment card. Middle, one area whose content changes: your gift (or, on its tab, the receipt
 * history) → paying → a thank-you while the receipt pop-up is open, so no space waits empty. Bottom: the coins. On phones it's a sheet at
 * the bottom.
 */
export function GivingPanel({
  panelRef,
  givenTotalEur,
  review,
  checkout,
  payError,
  paidEur,
  message,
  onDrop,
  onRemoveCoin,
  onCheckout,
  onPay,
  onBack,
  tab,
  onTabChange,
  receipts,
  data,
  onOpenReceipt,
}: GivingPanelProps) {
  const total = review.total.amountEur;
  const view = walletView(checkout);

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

      {/* Tabs only while building a gift: paying and the thank-you take the whole middle. */}
      {view.middle === "gift" && (
        <div role="tablist" aria-label="Wallet" className="flex shrink-0 rounded-full bg-muted p-1">
          {TABS.map(({ id, label }) => {
            const selected = tab === id;
            const count = id === "receipts" && receipts.status === "ready" ? receipts.payments.length : 0;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => onTabChange(id)}
                className={`flex h-9 flex-1 items-center justify-center gap-1.5 rounded-full text-sm font-medium transition-colors duration-200 ease-out focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none ${
                  selected ? "bg-surface text-primary shadow-sm" : "text-fg-muted hover:text-fg"
                }`}
              >
                {label}
                {count > 0 && (
                  <span className="rounded-full bg-primary-soft px-1.5 text-xs text-primary tabular-nums">{count}</span>
                )}
              </button>
            );
          })}
        </div>
      )}

      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
        <AnimatePresence mode="wait" initial={false}>
          {view.middle === "thanks" ? (
            <ThankYou key="thanks" paidEur={paidEur} />
          ) : view.middle === "pay" && checkout !== "gift" && checkout !== "thanks" ? (
            <PaymentStep key="pay" totalEur={total} phase={checkout} error={payError} onPay={onPay} onBack={onBack} />
          ) : tab === "receipts" ? (
            <ReceiptHistory
              key="receipts"
              status={receipts.status}
              payments={receipts.payments}
              data={data}
              onOpen={onOpenReceipt}
              onRetry={receipts.retry}
            />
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
