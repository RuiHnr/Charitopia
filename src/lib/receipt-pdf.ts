import type { FlowPlan } from "./flow.ts";
import { formatEur, formatEurCents, formatPct, plural } from "./format.ts";

// The flow receipt as a document: what the PDF download says, separate from how jsPDF draws it.

export type ReceiptEntry = { title: string; subtitle: string; amount: string; lines: string[] };

export type ReceiptDocument = {
  fileName: string;
  dateLabel: string;
  entries: ReceiptEntry[];
  totals: [label: string, value: string][];
  note: string;
};

// The PDF's built-in fonts only know Windows-1252: ASCII, Latin-1 and a few typographic extras.
const EXTRAS = "€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ";
const REPLACE: Record<string, string> = { "≈": "about" };

/** Text the PDF can draw: known symbols spelled out, anything else outside its font becomes "?". */
export function toPdfText(text: string): string {
  return Array.from(text, (ch) => {
    if (REPLACE[ch]) return REPLACE[ch];
    const code = ch.codePointAt(0) ?? 0;
    const drawable = (code >= 0x20 && code <= 0x7e) || (code >= 0xa0 && code <= 0xff) || EXTRAS.includes(ch);
    return drawable ? ch : "?";
  }).join("");
}

const isoDay = (date: Date) => date.toISOString().slice(0, 10);
const dayLabel = (date: Date) =>
  new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(date);

/** Everything the receipt PDF shows, in order. */
export function receiptDocument(receipt: FlowPlan["receipt"], date: Date): ReceiptDocument {
  const entries = receipt.rows.map((row) => ({
    title: row.title,
    subtitle:
      row.kind === "organization"
        ? `Whole organization · distributed across ${plural(row.projectCount, "project")} by ${row.organizationName}`
        : row.organizationName,
    amount: formatEur(row.amountEur),
    lines: [
      `Admin share: ${formatEurCents(row.adminEur)} (${formatPct(row.adminSharePct)})`,
      `${row.kind === "organization" ? "To its projects" : "To the project"}: ${formatEur(row.projectEur)}`,
      ...(row.impact ? [`Impact: ${toPdfText(row.impact)}`] : []),
    ],
  }));
  return {
    fileName: `charitopia-receipt-${isoDay(date)}.pdf`,
    dateLabel: dayLabel(date),
    entries,
    totals: [
      ["Given", formatEur(receipt.total.amountEur)],
      ["Admin share", formatEurCents(receipt.total.adminEur)],
      ["To projects", formatEur(receipt.total.projectEur)],
    ],
    note: "Demo receipt: no real money moved. Amounts and admin shares are from the organizations' published figures.",
  };
}
