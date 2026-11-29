"use client";

import { Gift, HandCoins, ReceiptText } from "lucide-react";
import { AnimatePresence } from "motion/react";
import type { RefObject } from "react";
import { usePanelWidth } from "@/hooks/usePanelWidth";
import type { CoinAmount, DonationTarget } from "@/lib/allocation";
import { formatEur } from "@/lib/format";
import type { FlowPlan } from "@/lib/flow";
import type { Review } from "@/lib/review";
import type { Payment } from "@/lib/receipts";
import type { GlobeData } from "@/lib/types";
import { walletView, type Checkout } from "@/lib/wallet-view";
import { CoinTray } from "./CoinTray";
import { GiftList } from "./GiftList";
import { PanelResizeHandle } from "./PanelResizeHandle";
import { PanelTabs, type PanelTab } from "./PanelTabs";
import { PaymentStep } from "./PaymentStep";
import { ReceiptHistory } from "./ReceiptHistory";
import { FlowReceipt } from "./FlowReceipt";
import { Button } from "./ui/Button";

type GivingPanelProps = {
  panelRef: RefObject<HTMLElement | null>;
  givenTotalEur: number;
  review: Review;
  checkout: Checkout;
  payError: string | null;
  /** The receipt in the wallet's middle: the fresh one after a payment, or one from the history. */
  receipt: ShownReceipt | null;
  onReceiptDone: () => void;
  receiptGlowKey: number;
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

export type ShownReceipt = {
  receipt: FlowPlan["receipt"];
  date: Date;
  subtitle: string;
  /** Opened from the Receipts tab: Back and Done return there. */
  fromHistory: boolean;
};

// sm: only: on phones the wallet is a full-width bottom sheet and doesn't resize. 288–400px; starts at 368.
const PANEL_WIDTHS = ["sm:w-72", "sm:w-76", "sm:w-80", "sm:w-84", "sm:w-88", "sm:w-92", "sm:w-96", "sm:w-100"] as const;
const MIN_WIDTH = 288;
const WIDTH_STEP = 16;

/**
 * The wallet (GLOSSARY): the left column of the globe screen, opposite the side panel, and built
 * like it: a glass panel with white pieces floating on it. Top: what the donor has given so far.
 * Middle, one area whose content changes: your gift (or, on its tab, the receipt history) → paying →
 * the receipt, so no space waits empty. Bottom: the coins and the checkout button. On phones it's a
 * sheet at the bottom.
 */
export function GivingPanel({
  panelRef,
  givenTotalEur,
  review,
  checkout,
  payError,
  receipt,
  onReceiptDone,
  receiptGlowKey,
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
  const view = walletView(checkout, receipt !== null);
  const panelWidth = usePanelWidth({ widths: PANEL_WIDTHS, minPx: MIN_WIDTH, stepPx: WIDTH_STEP, initialIndex: 5 });
  const tabs: PanelTab<WalletTab>[] = [
    { id: "gift", label: "Your gift", icon: Gift },
    {
      id: "receipts",
      label: "Receipts",
      icon: ReceiptText,
      badge: receipts.status === "ready" ? receipts.payments.length : undefined,
    },
  ];

  return (
    <section
      ref={panelRef}
      aria-label="Wallet"
      className={`pointer-events-auto absolute inset-x-4 bottom-4 flex max-h-1/2 flex-col p-2 sm:inset-x-auto sm:top-24 sm:bottom-4 sm:left-4 sm:max-h-none ${panelWidth.widthClass}`}
    >
      {/* The glass sits on its own layer: backdrop-blur on the section would make it a stacking
          context and trap a dragged coin (z-50) under the side panel and the cards. */}
      <div aria-hidden className="absolute inset-0 rounded-xl border border-glass-border bg-glass shadow-md backdrop-blur-xl" />
      <PanelResizeHandle
        edge="right"
        label="Resize wallet"
        index={panelWidth.index}
        maxIndex={panelWidth.maxIndex}
        minPx={MIN_WIDTH}
        stepPx={WIDTH_STEP}
        onResize={panelWidth.resize}
        className="max-sm:hidden"
      />
      <div className="relative flex min-h-0 flex-1 flex-col gap-2">
        {/* The gift about to be paid shows in the button below; this is everything sent before. */}
        <div className="flex shrink-0 items-center gap-3 rounded-lg bg-surface px-4 py-3 shadow-sm">
          <span aria-hidden className="flex size-10 shrink-0 items-center justify-center rounded-full bg-accent-soft text-fg">
            <HandCoins className="size-5" />
          </span>
          <div className="min-w-0">
            <h2 className="text-xs font-medium text-fg-muted">Wallet</h2>
            <p className="flex flex-wrap items-baseline gap-x-1.5">
              <span className="font-display text-3xl leading-tight font-bold text-fg tabular-nums">{formatEur(givenTotalEur)}</span>
              <span className="text-sm text-fg-muted">given so far</span>
            </p>
          </div>
        </div>

        {/* Tabs only while building a gift: paying and the receipt take the whole middle. */}
        {view.showTabs && <PanelTabs tabs={tabs} selected={tab} onSelect={onTabChange} label="Wallet" />}

        {/* -m-1 p-1: room for the floating cards' shadows and focus rings inside the scroll area. */}
        <div className="-m-1 flex min-h-0 flex-1 flex-col overflow-y-auto p-1">
          <AnimatePresence mode="wait" initial={false}>
            {view.middle === "receipt" && receipt ? (
              <FlowReceipt
                key={`receipt-${receipt.date.getTime()}`}
                receipt={receipt.receipt}
                date={receipt.date}
                subtitle={receipt.subtitle}
                onBack={receipt.fromHistory ? onReceiptDone : undefined}
                onDone={onReceiptDone}
                glowKey={receiptGlowKey}
              />
            ) : view.middle === "pay" && checkout !== "gift" ? (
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
          <>
            <div className="flex shrink-0 flex-col gap-3 rounded-lg bg-surface p-3 shadow-sm">
              <CoinTray disabled={false} onDrop={onDrop} />
              <p aria-live="polite" className={`min-h-5 text-sm ${message?.tone === "danger" ? "text-danger" : "text-success"}`}>
                {message?.text}
              </p>
            </div>
            {view.showCheckoutButton && (
              <Button variant="solid" size="lg" ringOffset="bg" onClick={onCheckout} disabled={total === 0} className="shrink-0">
                {total > 0 ? `Review & pay ${formatEur(total)}` : "Drop a coin to give"}
              </Button>
            )}
          </>
        )}
      </div>
    </section>
  );
}
