"use client";

import { Coins, Download, LoaderCircle, X } from "lucide-react";
import { motion } from "motion/react";
import { useEffect, useState } from "react";
import type { FlowPlan, ReceiptRow } from "@/lib/flow";
import { formatEur, formatEurCents, formatPct, plural } from "@/lib/format";
import { downloadReceiptPdf } from "./download-receipt";
import { Button } from "./ui/Button";

/** One donation: where it went, what the organization kept, what reached the project, and what that buys. */
function Row({ row }: { row: ReceiptRow }) {
  return (
    <li className="flex flex-col gap-1 py-3">
      <div className="flex items-baseline justify-between gap-4">
        <p className="min-w-0 truncate font-semibold text-fg" title={row.title}>
          {row.title}
        </p>
        <p className="shrink-0 font-semibold text-fg tabular-nums">{formatEur(row.amountEur)}</p>
      </div>
      <p className="text-sm text-fg-muted">
        {row.kind === "organization"
          ? `Whole organization · distributed across ${plural(row.projectCount, "project")} by ${row.organizationName}`
          : row.organizationName}
      </p>
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="rounded-full bg-accent-soft px-2.5 py-0.5 text-xs font-medium text-fg tabular-nums">
          {formatEurCents(row.adminEur)} admin ({formatPct(row.adminSharePct)})
        </span>
        <span className="rounded-full bg-success-soft px-2.5 py-0.5 text-xs font-medium text-success tabular-nums">
          {formatEur(row.projectEur)} to {row.kind === "organization" ? "its projects" : "the project"}
        </span>
      </div>
      {row.impact && <p className="text-sm text-fg">{row.impact}</p>}
    </li>
  );
}

/**
 * After the flow: exactly where every euro went (GLOSSARY: Flow receipt). A pop-up in the free strip
 * between the wallet and the browse panel, without darkening the globe, so the lit pins stay in view.
 * Closes with Done, the X or Escape (not by clicking elsewhere: the next coin may be on its way).
 */
export function FlowReceipt({
  receipt,
  date,
  onClose,
}: {
  receipt: FlowPlan["receipt"];
  /** When it was paid: the PDF's date and file name. */
  date: Date;
  onClose: () => void;
}) {
  const { total } = receipt;
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const download = async () => {
    setDownloading(true);
    setDownloadError(false);
    try {
      await downloadReceiptPdf(receipt, date);
    } catch (err) {
      console.error("Creating the receipt PDF failed", err);
      setDownloadError(true);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 16, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 8, scale: 0.98 }}
      transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
      // Phones: centered over the globe and the wallet sheet. Desktop: the strip right of the wallet.
      className="pointer-events-none absolute inset-x-4 top-24 bottom-4 z-30 flex items-center justify-center sm:right-4 sm:left-98"
    >
      <section
        role="dialog"
        aria-labelledby="flow-receipt-title"
        className="pointer-events-auto flex max-h-3/4 w-full max-w-md flex-col rounded-xl bg-surface-raised p-6 shadow-lg sm:max-h-full"
      >
        <div className="flex items-start gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-accent-soft text-fg">
            <Coins className="size-5" aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <h2 id="flow-receipt-title" className="text-lg font-semibold text-fg">
              Where your {formatEur(total.amountEur)} went
            </h2>
            <p className="text-sm text-fg-muted">Thank you! Every euro, traced.</p>
          </div>
          <Button variant="raised" size="icon" ringOffset="surface" onClick={onClose} aria-label="Close the receipt" className="size-9">
            <X className="size-5" aria-hidden />
          </Button>
        </div>

        <ul className="mt-2 min-h-0 flex-1 divide-y divide-border overflow-y-auto">
          {receipt.rows.map((row) => (
            <Row key={row.key} row={row} />
          ))}
        </ul>

        <dl className="mt-2 grid grid-cols-3 gap-2 border-t border-border pt-3 text-center text-sm">
          <div>
            <dt className="text-xs text-fg-muted">Given</dt>
            <dd className="font-semibold text-fg tabular-nums">{formatEur(total.amountEur)}</dd>
          </div>
          <div>
            <dt className="text-xs text-fg-muted">Admin</dt>
            <dd className="font-semibold text-fg tabular-nums">{formatEurCents(total.adminEur)}</dd>
          </div>
          <div>
            <dt className="text-xs text-fg-muted">To projects</dt>
            <dd className="font-semibold text-success tabular-nums">{formatEur(total.projectEur)}</dd>
          </div>
        </dl>

        {downloadError && (
          <p role="alert" className="mt-3 text-sm text-danger">
            The PDF couldn&apos;t be created. Try again.
          </p>
        )}
        <div className="mt-4 flex gap-3">
          <Button
            variant="soft"
            size="lg"
            ringOffset="surface"
            onClick={download}
            disabled={downloading}
            aria-label="Download PDF"
            className="flex-1 whitespace-nowrap"
          >
            {downloading ? <LoaderCircle className="size-5 animate-spin" aria-hidden /> : <Download className="size-5" aria-hidden />}
            {/* Phones: the short label keeps the button on one line. */}
            <span className="sm:hidden">PDF</span>
            <span className="hidden sm:inline">Download PDF</span>
          </Button>
          <Button variant="solid" size="lg" ringOffset="surface" onClick={onClose} autoFocus className="flex-1">
            Done
          </Button>
        </div>
      </section>
    </motion.div>
  );
}
