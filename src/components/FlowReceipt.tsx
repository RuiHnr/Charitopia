"use client";

import { Coins } from "lucide-react";
import { motion } from "motion/react";
import type { FlowPlan, ReceiptRow } from "@/lib/flow";
import { Button } from "./ui/Button";
import { formatEur, formatEurCents, formatPct, plural } from "@/lib/format";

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
 * After the flow: exactly where every euro went (GLOSSARY: Flow receipt). It lives in the giving
 * panel, in place of the gift list, so it never floats over the globe or the wallet.
 */
export function FlowReceipt({ receipt, onDone }: { receipt: FlowPlan["receipt"]; onDone: () => void }) {
  const { total } = receipt;
  return (
    <motion.section
      aria-labelledby="flow-receipt-title"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
      className="flex min-h-0 flex-1 flex-col"
    >
      <div className="flex items-center gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-accent-soft text-fg">
          <Coins className="size-5" aria-hidden />
        </span>
        <div>
          <h2 id="flow-receipt-title" className="text-lg font-semibold text-fg">
            Where your {formatEur(total.amountEur)} went
          </h2>
          <p className="text-sm text-fg-muted">Thank you! Every euro, traced.</p>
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

      <Button variant="soft" size="lg" ringOffset="surface" onClick={onDone} autoFocus className="mt-4">
        Done
      </Button>
    </motion.section>
  );
}
