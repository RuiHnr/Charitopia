"use client";

import { ArrowLeft, Coins, Download, LoaderCircle } from "lucide-react";
import { motion } from "motion/react";
import { useState } from "react";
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

type FlowReceiptProps = {
  receipt: FlowPlan["receipt"];
  /** When it was paid: the PDF's date and file name. */
  date: Date;
  /** Under the title: "Every dollar, traced." for a fresh one, the payment date for a past one. */
  subtitle: string;
  /** A past receipt opened from the history gets a way back to the list. */
  onBack?: () => void;
  onDone: () => void;
  /** Bumped when the thank-you pop-up closes: the receipt glows once to draw the eye. */
  glowKey: number;
};

/**
 * Exactly where every dollar went (GLOSSARY: Flow receipt). It takes the wallet's middle after a
 * payment, or when a past one is opened from the Receipts tab, with "Download PDF" beside Done.
 */
export function FlowReceipt({ receipt, date, subtitle, onBack, onDone, glowKey }: FlowReceiptProps) {
  const { total } = receipt;
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState(false);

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
    <motion.section
      aria-labelledby="flow-receipt-title"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
      className="relative flex min-h-0 flex-1 flex-col rounded-lg bg-surface p-4 shadow-sm"
    >
      {glowKey > 0 && (
        // A gold ring that pulses twice and fades: "your receipt is here".
        <motion.span
          key={glowKey}
          aria-hidden
          initial={{ opacity: 0 }}
          animate={{ opacity: [0, 1, 0.2, 1, 0] }}
          transition={{ duration: 1.6, ease: "easeInOut" }}
          className="pointer-events-none absolute -inset-2 rounded-xl ring-4 ring-accent"
        />
      )}

      <div className="flex items-center gap-3">
        {onBack ? (
          <Button variant="raised" size="icon" ringOffset="surface" onClick={onBack} aria-label="Back to receipts" className="size-10 shrink-0">
            <ArrowLeft className="size-5" aria-hidden />
          </Button>
        ) : (
          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-accent-soft text-fg">
            <Coins className="size-5" aria-hidden />
          </span>
        )}
        <div className="min-w-0">
          <h2 id="flow-receipt-title" className="text-lg font-semibold text-fg">
            Where your {formatEur(total.amountEur)} went
          </h2>
          <p className="text-sm text-fg-muted">{subtitle}</p>
        </div>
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
          PDF
        </Button>
        <Button variant="solid" size="lg" ringOffset="surface" onClick={onDone} className="flex-1">
          Done
        </Button>
      </div>
    </motion.section>
  );
}
