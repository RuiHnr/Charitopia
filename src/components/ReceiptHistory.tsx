import { ChevronRight, ReceiptText } from "lucide-react";
import { formatEur } from "@/lib/format";
import { paidLabel, paymentReceipt, paymentTargets, type Payment } from "@/lib/receipts";
import type { GlobeData } from "@/lib/types";
import { Button } from "./ui/Button";

type ReceiptHistoryProps = {
  status: "loading" | "error" | "ready";
  payments: Payment[];
  data: GlobeData;
  onOpen: (payment: Payment) => void;
  onRetry: () => void;
};

/** The wallet's Receipts tab: every past payment, newest first; a row opens its receipt pop-up. */
export function ReceiptHistory({ status, payments, data, onOpen, onRetry }: ReceiptHistoryProps) {
  if (status === "loading") {
    return (
      <ul className="flex flex-col gap-2" aria-busy="true">
        {[0, 1, 2].map((i) => (
          <li key={i} className="h-14 animate-pulse rounded-lg bg-surface shadow-sm" />
        ))}
        <span className="sr-only">Loading your receipts…</span>
      </ul>
    );
  }
  if (status === "error") {
    return (
      <div className="flex flex-col items-center justify-center gap-3 rounded-lg bg-surface px-4 py-6 text-center shadow-sm">
        <p className="text-sm text-danger">We couldn&apos;t load your receipts.</p>
        <Button variant="soft" size="sm" ringOffset="surface" onClick={onRetry}>
          Try again
        </Button>
      </div>
    );
  }
  if (payments.length === 0) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-3 rounded-lg bg-surface px-4 py-3 text-center shadow-sm sm:py-8">
        <span className="hidden size-12 items-center justify-center rounded-full bg-accent-soft text-fg sm:flex">
          <ReceiptText className="size-6" aria-hidden />
        </span>
        <p className="font-semibold text-fg">No receipts yet</p>
        <p className="text-sm text-fg-muted">They appear here after your first gift.</p>
      </div>
    );
  }

  const now = new Date();
  return (
    <ul className="flex flex-col gap-2" aria-label="Your receipts">
      {payments.map((payment) => (
        <li key={payment.id}>
          <button
            type="button"
            onClick={() => onOpen(payment)}
            className="flex w-full items-center gap-3 rounded-lg bg-surface px-3 py-2.5 text-left shadow-sm transition-shadow duration-200 ease-out hover:shadow-md focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          >
            <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-accent-soft text-fg">
              <ReceiptText className="size-4" aria-hidden />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-semibold text-fg">{paymentTargets(payment, data)}</span>
              <span className="block text-xs text-fg-muted">{paidLabel(payment.paidAt, now)}</span>
            </span>
            <span className="shrink-0 font-semibold text-fg tabular-nums">
              {formatEur(paymentReceipt(payment, data).total.amountEur)}
            </span>
            <ChevronRight className="size-4 shrink-0 text-fg-muted" aria-hidden />
          </button>
        </li>
      ))}
    </ul>
  );
}
