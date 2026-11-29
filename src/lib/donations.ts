import { z } from "zod";

/** The most one row (all coins on one target) can carry: well above any demo gift, a guard against typos. */
export const MAX_ITEM_EUR = 100_000;

// Amounts are sums of coins, standard or custom, so any whole dollar amount is a valid item. There's no
// wallet balance: the donor pays for the gift at send (GLOSSARY: Wallet).
const amountEur = z.number().int().positive().max(MAX_ITEM_EUR);

/** Body of POST /api/donations: one item per review row, each for a project or a whole organization. */
export const donationRequestSchema = z.object({
  items: z
    .array(
      z.union([
        z.object({ projectId: z.string().min(1), amountEur }).strict(),
        z.object({ organizationId: z.string().min(1), amountEur }).strict(),
      ]),
    )
    .min(1)
    .max(100),
});

export type DonationRequest = z.infer<typeof donationRequestSchema>;

export type PlannedDonation = {
  /** Null for an organization donation: the organization decides which project gets it. */
  projectId: string | null;
  organizationId: string;
  amountEur: number;
  /** Snapshotted, so My Impact stays right if the organization's figure is later updated. */
  adminSharePct: number;
};

export type PlanResult =
  | { ok: true; donations: PlannedDonation[] }
  | { ok: false; code: "unknown_target" };

/** Checks a request against the DB's projects and organizations; `sendDonations` then inserts the result. */
export function planDonations(
  request: DonationRequest,
  context: {
    projects: { id: string; organizationId: string }[];
    organizations: { id: string; adminSharePct: number }[];
  },
): PlanResult {
  const projects = new Map(context.projects.map((p) => [p.id, p]));
  const adminShares = new Map(context.organizations.map((o) => [o.id, o.adminSharePct]));

  const donations: PlannedDonation[] = [];
  for (const item of request.items) {
    const project = "projectId" in item ? projects.get(item.projectId) : undefined;
    const organizationId = "projectId" in item ? project?.organizationId : item.organizationId;
    const adminSharePct = organizationId === undefined ? undefined : adminShares.get(organizationId);
    if (organizationId === undefined || adminSharePct === undefined) return { ok: false, code: "unknown_target" };
    donations.push({ projectId: project?.id ?? null, organizationId, amountEur: item.amountEur, adminSharePct });
  }

  return { ok: true, donations };
}
