import type { FlowPlan } from "@/lib/flow";
import { receiptDocument, toPdfText } from "@/lib/receipt-pdf";

// Draws the receipt document (src/lib/receipt-pdf.ts) as an A4 PDF and downloads it. jsPDF loads on
// the first click only, so it isn't part of the page's first download. Everything stays in the
// browser: no upload, works offline.

const MARGIN = 20; // mm
const WIDTH = 210 - 2 * MARGIN;
const PAGE_BOTTOM = 297 - MARGIN;
type Rgb = [number, number, number];

/** A design token's color (tokens.css) as RGB for the PDF; jsPDF can't read CSS variables. */
function tokenRgb(name: string, fallback: Rgb): Rgb {
  const hex = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  const match = /^#([0-9a-f]{6})$/i.exec(hex);
  if (!match?.[1]) return fallback;
  const n = parseInt(match[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export async function downloadReceiptPdf(receipt: FlowPlan["receipt"], date = new Date()): Promise<void> {
  const { jsPDF } = await import("jspdf");
  const NAVY = tokenRgb("--fg", [30, 41, 59]);
  const MUTED = tokenRgb("--fg-muted", [91, 107, 128]);
  const GOLD = tokenRgb("--accent", [233, 185, 73]);
  const RULE = tokenRgb("--border", [227, 238, 252]);
  const content = receiptDocument(receipt, date);
  const pdf = new jsPDF({ unit: "mm", format: "a4" });
  let y = MARGIN;

  const text = (value: string, x: number, size: number, color: Rgb, style: "normal" | "bold" = "normal", align: "left" | "right" = "left") => {
    pdf.setFont("helvetica", style);
    pdf.setFontSize(size);
    pdf.setTextColor(...color);
    pdf.text(toPdfText(value), x, y, { align });
  };
  const wrapped = (value: string, size: number, color: Rgb) => {
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(size);
    pdf.setTextColor(...color);
    const lines: string[] = pdf.splitTextToSize(toPdfText(value), WIDTH - 30);
    pdf.text(lines, MARGIN, y);
    y += lines.length * size * 0.42;
  };
  const room = (needed: number) => {
    if (y + needed <= PAGE_BOTTOM) return;
    pdf.addPage();
    y = MARGIN;
  };

  // Header: gold rule, name, title, date.
  pdf.setFillColor(...GOLD);
  pdf.rect(MARGIN, y, WIDTH, 1.5, "F");
  y += 10;
  text("Charitopia", MARGIN, 20, NAVY, "bold");
  text(content.dateLabel, MARGIN + WIDTH, 11, MUTED, "normal", "right");
  y += 8;
  text("Donation receipt: where every dollar went", MARGIN, 12, MUTED);
  y += 12;

  for (const entry of content.entries) {
    room(10 + 5 * entry.lines.length + 12);
    // The amount sits right of the title's first line; long titles wrap beneath it.
    text(entry.amount, MARGIN + WIDTH, 12, NAVY, "bold", "right");
    pdf.setFont("helvetica", "bold");
    const titleLines: string[] = pdf.splitTextToSize(toPdfText(entry.title), WIDTH - 30);
    pdf.text(titleLines, MARGIN, y);
    y += titleLines.length * 5 + 0.5;
    wrapped(entry.subtitle, 10, MUTED);
    for (const line of entry.lines) wrapped(line, 10, NAVY);
    y += 3;
    pdf.setDrawColor(...RULE);
    pdf.line(MARGIN, y, MARGIN + WIDTH, y);
    y += 7;
  }

  room(30);
  for (const [label, value] of content.totals) {
    text(label, MARGIN, 11, MUTED);
    text(value, MARGIN + WIDTH, 11, NAVY, "bold", "right");
    y += 6;
  }
  y += 6;
  wrapped(content.note, 9, MUTED);

  pdf.save(content.fileName);
}
