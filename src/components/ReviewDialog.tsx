"use client";

import { LoaderCircle, X } from "lucide-react";
import { useEffect, useRef } from "react";
import { formatEur, formatEurCents, formatPct, plural } from "@/lib/format";
import type { Review } from "@/lib/review";

type ReviewDialogProps = {
  open: boolean;
  review: Review;
  sending: boolean;
  error: string | null;
  onRemoveCoin: (coinId: string) => void;
  onSend: () => void;
  onClose: () => void;
};

/** The Review (GLOSSARY): every target with its admin share and the total, before sending. */
export function ReviewDialog({ open, review, sending, error, onRemoveCoin, onSend, onClose }: ReviewDialogProps) {
  // Native <dialog>: showModal gives the focus trap, Escape and the backdrop for free.
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      aria-labelledby="review-title"
      className="m-auto w-full max-w-xl rounded-lg border border-border bg-surface-raised p-0 text-fg shadow-lg backdrop:bg-fg/40"
    >
      <div className="flex flex-col gap-6 p-6">
        <h2 id="review-title" className="font-display text-2xl font-semibold">
          Review your donation
        </h2>

        <ul className="flex flex-col divide-y divide-border">
          {review.rows.map((row) => (
            <li key={row.key} className="flex flex-col gap-2 py-4 first:pt-0">
              <div className="flex items-baseline justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-lg font-semibold">{row.title}</p>
                  <p className="text-sm text-fg-muted">
                    {row.target.kind === "project" ? (
                      row.organizationName
                    ) : (
                      <span className="rounded-full bg-primary-soft px-2.5 py-0.5 text-xs font-medium text-primary">
                        Whole organization
                      </span>
                    )}
                  </p>
                </div>
                <p className="text-lg font-semibold tabular-nums">{formatEur(row.amountEur)}</p>
              </div>
              <p className="text-sm text-fg-muted tabular-nums">
                <span className="rounded-sm bg-accent px-2 py-0.5 text-xs font-medium text-accent-fg">
                  Admin share {formatEurCents(row.adminEur)} ({formatPct(row.adminSharePct)})
                </span>{" "}
                {row.target.kind === "project"
                  ? `${formatEur(row.projectEur)} reaches the project`
                  : row.projectCount > 0
                    ? `${formatEur(row.projectEur)} is distributed across ${plural(row.projectCount, "project")} by the organization`
                    : `${formatEur(row.projectEur)} goes to the organization's work`}
              </p>
              <div className="flex flex-wrap gap-2">
                {row.coins.map((coin) => (
                  <button
                    key={coin.id}
                    type="button"
                    onClick={() => onRemoveCoin(coin.id)}
                    disabled={sending}
                    aria-label={`Remove a ${formatEur(coin.amountEur)} coin from ${row.title}`}
                    className="flex h-8 items-center gap-1 rounded-full border border-border bg-surface px-3 text-sm font-medium tabular-nums text-fg transition-colors duration-200 ease-out hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-bg disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {formatEur(coin.amountEur)}
                    <X className="size-4" aria-hidden />
                  </button>
                ))}
              </div>
            </li>
          ))}
        </ul>

        <dl className="grid grid-cols-2 gap-2 border-t border-border pt-4 tabular-nums">
          <dt className="text-fg-muted">Admin share</dt>
          <dd className="text-right">{formatEurCents(review.total.adminEur)}</dd>
          <dt className="text-fg-muted">To projects</dt>
          <dd className="text-right">{formatEur(review.total.projectEur)}</dd>
          <dt className="text-lg font-semibold">Total</dt>
          <dd className="text-right text-lg font-semibold">{formatEur(review.total.amountEur)}</dd>
        </dl>

        {error && (
          <p role="alert" className="text-danger">
            {error}
          </p>
        )}

        <div className="flex justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={sending}
            className="h-12 rounded-md px-6 font-medium text-fg-muted transition-colors duration-200 ease-out hover:bg-muted hover:text-fg focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-bg disabled:cursor-not-allowed disabled:opacity-50"
          >
            Keep editing
          </button>
          <button
            type="button"
            onClick={onSend}
            disabled={sending || review.rows.length === 0}
            className="flex h-12 min-w-32 items-center justify-center gap-2 rounded-md bg-primary px-6 font-medium text-primary-fg transition-colors duration-200 ease-out hover:bg-primary-hover focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-bg disabled:cursor-not-allowed disabled:opacity-50"
          >
            {sending ? <LoaderCircle className="size-5 animate-spin" aria-label="Sending" /> : error ? "Try again" : "Send"}
          </button>
        </div>
      </div>
    </dialog>
  );
}
