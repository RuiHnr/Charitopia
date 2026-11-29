import { HandCoins, X } from "lucide-react";
import { formatEur, formatEurCents, formatPct, plural } from "@/lib/format";
import type { Review } from "@/lib/review";
import { Button } from "./ui/Button";

/** Your gift (GLOSSARY: Allocation): every target with its coins and admin share, before paying. */
export function GiftList({
  review,
  locked,
  onRemoveCoin,
}: {
  review: Review;
  /** While paying, coins can't be taken back. */
  locked: boolean;
  onRemoveCoin: (coinId: string) => void;
}) {
  if (review.rows.length === 0) {
    return (
      // Phones: one line, the sheet is short. Desktop: the icon and a word on how giving works.
      <div className="flex flex-1 flex-col items-center justify-center gap-3 rounded-lg bg-surface px-4 py-3 text-center shadow-sm sm:py-8">
        <span className="hidden size-12 items-center justify-center rounded-full bg-accent-soft text-fg sm:flex">
          <HandCoins className="size-6" aria-hidden />
        </span>
        <p className="font-semibold text-fg">Your gift is empty</p>
        <p className="hidden text-sm text-fg-muted sm:block">
          Drag a coin onto a project pin or an organization. You only pay when you send.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      {/* No heading: the selected tab already says "Your gift". Each row floats like a side-panel tile. */}
      <ul aria-label="Your gift" className="flex flex-col gap-2">
        {review.rows.map((row) => (
          <li key={row.key} className="flex flex-col gap-2 rounded-lg bg-surface p-3 shadow-sm">
            <div className="flex items-baseline justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate font-semibold text-fg" title={row.title}>
                  {row.title}
                </p>
                <p className="truncate text-sm text-fg-muted">
                  {row.target.kind === "project"
                    ? row.organizationName
                    : `Whole organization · across ${plural(row.projectCount, "project")}`}
                </p>
              </div>
              <p className="shrink-0 font-semibold text-fg tabular-nums">{formatEur(row.amountEur)}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-accent-soft px-2.5 py-0.5 text-xs font-medium text-fg tabular-nums">
                {formatEurCents(row.adminEur)} admin ({formatPct(row.adminSharePct)})
              </span>
              {row.coins.map((coin) => (
                <Button
                  key={coin.id}
                  variant="raised"
                  size="sm"
                  ringOffset="surface"
                  onClick={() => onRemoveCoin(coin.id)}
                  disabled={locked}
                  aria-label={`Take back a ${formatEur(coin.amountEur)} coin from ${row.title}`}
                  className="h-7 px-2 text-xs tabular-nums"
                >
                  {formatEur(coin.amountEur)}
                  <X className="size-3.5" aria-hidden />
                </Button>
              ))}
            </div>
          </li>
        ))}
      </ul>
      {/* Pinned to the bottom of the wallet's scrolling middle, so the totals stay in view. */}
      <dl className="sticky bottom-0 grid grid-cols-2 gap-1 rounded-lg bg-surface px-3 py-2 text-sm tabular-nums shadow-sm">
        <dt className="text-fg-muted">Admin share</dt>
        <dd className="text-right">{formatEurCents(review.total.adminEur)}</dd>
        <dt className="text-fg-muted">To projects</dt>
        <dd className="text-right text-success">{formatEur(review.total.projectEur)}</dd>
      </dl>
    </div>
  );
}
