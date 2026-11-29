import { z } from "zod";
import { formatImpact, type FlowPlan, type ReceiptRow } from "./flow.ts";
import { splitAdminShare } from "./review.ts";
import type { GlobeData } from "./types.ts";

// The receipt history (GLOSSARY: Flow receipt): every past payment, rebuilt from the stored donations.
// A payment is the donations sent together: they share one timestamp (sendDonations).

export const paidDonationSchema = z.object({
  projectId: z.string().nullable(),
  organizationId: z.string(),
  amountEur: z.number(),
  adminSharePct: z.number(),
  paidAt: z.number(),
});
export type PaidDonation = z.infer<typeof paidDonationSchema>;

export type Payment = {
  /** The timestamp as a string: unique per payment, a stable React key. */
  id: string;
  paidAt: number;
  donations: Omit<PaidDonation, "paidAt">[];
};

/** Donations grouped into payments, newest first. */
export function groupPayments(donations: PaidDonation[]): Payment[] {
  const byTime = new Map<number, Payment>();
  for (const { paidAt, ...donation } of donations) {
    const payment = byTime.get(paidAt) ?? { id: String(paidAt), paidAt, donations: [] };
    payment.donations.push(donation);
    byTime.set(paidAt, payment);
  }
  return [...byTime.values()].sort((a, b) => b.paidAt - a.paidAt);
}

const cents = (eur: number) => Math.round(eur * 100);

/**
 * The receipt of a past payment, in the same shape as the one after the flow. Admin shares are the
 * ones stored at sending time, so a later update of an organization's figures doesn't rewrite it.
 */
export function paymentReceipt(payment: Payment, data: GlobeData): FlowPlan["receipt"] {
  const projects = new Map(data.projects.map((p) => [p.id, p]));
  const organizations = new Map(data.organizations.map((o) => [o.id, o]));
  const projectCounts = new Map<string, number>();
  for (const p of data.projects) projectCounts.set(p.organizationId, (projectCounts.get(p.organizationId) ?? 0) + 1);

  const rows: ReceiptRow[] = payment.donations.map((d, i) => {
    const project = d.projectId ? projects.get(d.projectId) : undefined;
    const organizationName = organizations.get(d.organizationId)?.name ?? "An organization";
    const { adminEur, projectEur } = splitAdminShare(d.amountEur, d.adminSharePct);
    const kind = d.projectId ? "project" : "organization";
    return {
      key: `${payment.id}:${i}`,
      kind,
      // A project no longer in the data still shows, by its organization.
      title: project?.title ?? organizationName,
      organizationName,
      projectCount: projectCounts.get(d.organizationId) ?? 0,
      amountEur: d.amountEur,
      adminEur,
      adminSharePct: d.adminSharePct,
      projectEur,
      impact: project ? formatImpact(projectEur, project.impactUnit.amountEur, project.impactUnit.label) : null,
    };
  });

  const sum = (pick: (r: ReceiptRow) => number) => rows.reduce((s, r) => s + cents(pick(r)), 0) / 100;
  return { rows, total: { amountEur: sum((r) => r.amountEur), adminEur: sum((r) => r.adminEur), projectEur: sum((r) => r.projectEur) } };
}

/** "Chikwawa classrooms + 2 more": what the history row says the payment went to. */
export function paymentTargets(payment: Payment, data: GlobeData): string {
  const [first] = paymentReceipt(payment, data).rows;
  const more = payment.donations.length - 1;
  return `${first?.title ?? "A gift"}${more > 0 ? ` + ${more} more` : ""}`;
}

/** "Today, 14:32" or "28 Nov, 21:05". `timeZone` is for tests; the app uses the viewer's. */
export function paidLabel(paidAt: number, now: Date, timeZone?: string): string {
  const day = (d: Date) => new Intl.DateTimeFormat("en-GB", { year: "numeric", month: "2-digit", day: "2-digit", timeZone }).format(d);
  const time = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone }).format(paidAt);
  if (day(new Date(paidAt)) === day(now)) return `Today, ${time}`;
  const date = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone }).format(paidAt);
  return `${date}, ${time}`;
}
