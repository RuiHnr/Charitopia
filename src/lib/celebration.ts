import type { FlowPlan, ReceiptRow } from "./flow.ts";
import type { Category, GlobeData } from "./types.ts";

/** "≈ 2.8 × tree" → "about 2.8 × tree"; "< 0.01 × x" → "less than 0.01 × x". */
const spoken = (impact: string) => impact.replace(/^≈\s*/, "about ").replace(/^<\s*/, "less than ");

/**
 * The thank-you pop-up's impact sentence, from the receipt's impact units: at most two, then "more".
 * Null when nothing has an impact unit (e.g. only whole-organization donations).
 */
export function impactLine(rows: ReceiptRow[]): string | null {
  const impacts = rows.flatMap((r) => (r.impact ? [spoken(r.impact)] : []));
  if (impacts.length === 0) return null;
  if (impacts.length === 1) return `That's ${impacts[0]}.`;
  if (impacts.length === 2) return `That's ${impacts[0]} and ${impacts[1]}.`;
  return `That's ${impacts[0]}, ${impacts[1]} and more.`;
}

/** The categories a gift reached, each once: the colours of the thank-you's hearts. */
export function landingCategories(plan: Pick<FlowPlan, "landings">, data: GlobeData): Category[] {
  const found = new Set<Category>();
  for (const landing of plan.landings) {
    for (const p of data.projects) {
      if (landing.kind === "project" ? p.id === landing.id : p.organizationId === landing.id) found.add(p.category);
    }
  }
  return [...found];
}
