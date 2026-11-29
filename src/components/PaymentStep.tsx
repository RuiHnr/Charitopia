"use client";

import { ArrowLeft, CircleCheck, CreditCard, Landmark, LoaderCircle, Lock, Smartphone, type LucideIcon } from "lucide-react";
import { useState } from "react";
import { formatEur } from "@/lib/format";
import type { Checkout } from "@/lib/wallet-view";
import { Button } from "./ui/Button";

type Method = { id: string; label: string; detail: string; icon: LucideIcon };

// Demo payment methods: they look real, move no money and collect no data.
const METHODS: Method[] = [
  { id: "card", label: "Card", detail: "•••• 2026", icon: CreditCard },
  { id: "mobile", label: "Mobile wallet", detail: "Tap to pay", icon: Smartphone },
  { id: "bank", label: "Bank transfer", detail: "Instant", icon: Landmark },
];

export type PaymentPhase = Exclude<Checkout, "gift">;

/** Paying for the gift (demo): pick a method, pay, a short "Processing…", then the money flows. */
export function PaymentStep({
  totalEur,
  phase,
  error,
  onPay,
  onBack,
}: {
  totalEur: number;
  phase: PaymentPhase;
  error: string | null;
  onPay: () => void;
  onBack: () => void;
}) {
  const [method, setMethod] = useState(METHODS[0]?.id ?? "card");

  if (phase === "paid") {
    return (
      <div role="status" className="flex flex-1 flex-col items-center justify-center gap-3 rounded-lg bg-surface px-4 py-8 text-center shadow-sm">
        <CircleCheck className="size-12 text-success" aria-hidden />
        <p className="text-lg font-semibold text-fg">Payment successful</p>
        <p className="text-sm text-fg-muted">Watch your {formatEur(totalEur)} travel to where it helps.</p>
      </div>
    );
  }

  const processing = phase === "processing";
  return (
    <div className="flex flex-1 flex-col gap-4 rounded-lg bg-surface p-4 shadow-sm">
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="icon" ringOffset="surface" onClick={onBack} disabled={processing} aria-label="Back to your gift" className="size-9">
          <ArrowLeft className="size-5" aria-hidden />
        </Button>
        <h2 className="text-lg font-semibold text-fg">Pay {formatEur(totalEur)}</h2>
      </div>

      <fieldset className="flex flex-col gap-2" disabled={processing}>
        <legend className="mb-2 text-sm font-medium text-fg-muted">Payment method</legend>
        {METHODS.map(({ id, label, detail, icon: Icon }) => {
          const selected = method === id;
          return (
            <label
              key={id}
              className={`flex cursor-pointer items-center gap-3 rounded-lg px-4 py-3 shadow-sm transition-shadow duration-200 ease-out has-focus-visible:ring-2 has-focus-visible:ring-ring ${
                selected ? "bg-primary-soft text-primary" : "bg-surface text-fg hover:shadow-md"
              }`}
            >
              <input type="radio" name="payment-method" value={id} checked={selected} onChange={() => setMethod(id)} className="sr-only" />
              <Icon className="size-5" aria-hidden />
              <span className="flex-1 font-medium">{label}</span>
              <span className={`text-sm ${selected ? "text-primary" : "text-fg-muted"}`}>{detail}</span>
            </label>
          );
        })}
      </fieldset>

      <p className="flex items-center gap-2 text-xs text-fg-muted">
        <Lock className="size-3.5" aria-hidden />
        Demo payment: no real money moves and no card data is collected.
      </p>

      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}

      <Button variant="solid" size="lg" ringOffset="surface" onClick={onPay} disabled={processing} className="mt-auto">
        {processing ? (
          <>
            <LoaderCircle className="size-5 animate-spin" aria-hidden />
            Processing…
          </>
        ) : (
          `Pay ${formatEur(totalEur)}`
        )}
      </Button>
    </div>
  );
}
