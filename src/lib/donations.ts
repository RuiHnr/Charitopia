import { z } from "zod";

/** Every donor's wallet starts here (GLOSSARY: Wallet); "Top up" adds the same again. */
export const STARTING_WALLET_EUR = 50;
export const TOP_UP_EUR = 50;

export function walletBalance({ topUpEur, donatedEur }: { topUpEur: number; donatedEur: number }): number {
  return STARTING_WALLET_EUR + topUpEur - donatedEur;
}

// Amounts are sums of €5/€10/€20 coins, so any positive multiple of 5 is a valid item.
const amountEur = z.number().int().positive().multipleOf(5);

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
  | { ok: false; code: "insufficient_balance" | "unknown_target" };

/** Checks a request against the wallet and the DB's projects; `sendDonations` then inserts the result. */
export function planDonations(
  request: DonationRequest,
  context: {
    balanceEur: number;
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

  const total = donations.reduce((s, d) => s + d.amountEur, 0);
  if (total > context.balanceEur) return { ok: false, code: "insufficient_balance" };
  return { ok: true, donations };
}
