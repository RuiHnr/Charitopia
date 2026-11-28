import type { AllocatedCoin, Allocation } from "./allocation.ts";
import type { GlobeData } from "./types.ts";

export type ReviewRow = {
  projectId: string;
  projectTitle: string;
  organizationName: string;
  amountEur: number;
  adminSharePct: number;
  adminEur: number;
  projectEur: number;
  /** The coins behind this row, so the review can take one back. */
  coins: AllocatedCoin[];
};

export type Review = {
  rows: ReviewRow[];
  total: { amountEur: number; adminEur: number; projectEur: number };
};

const toCents = (eur: number) => Math.round(eur * 100);

/** Splits an amount into the admin share and what reaches the project, in whole cents. */
export function splitAdminShare(amountEur: number, adminSharePct: number) {
  const amountCents = toCents(amountEur);
  const adminCents = Math.round((amountCents * adminSharePct) / 100);
  return { adminEur: adminCents / 100, projectEur: (amountCents - adminCents) / 100 };
}

/** One row per project, in the order its first coin was dropped. */
export function buildReview(allocation: Allocation, data: GlobeData): Review {
  const projects = new Map(data.projects.map((p) => [p.id, p]));
  const organizations = new Map(data.organizations.map((o) => [o.id, o]));
  const byProject = new Map<string, { amountEur: number; coins: AllocatedCoin[] }>();

  for (const coin of allocation.coins) {
    const entry = byProject.get(coin.projectId) ?? { amountEur: 0, coins: [] };
    entry.amountEur += coin.amountEur;
    entry.coins.push(coin);
    byProject.set(coin.projectId, entry);
  }

  const rows: ReviewRow[] = [];
  for (const [projectId, { amountEur, coins }] of byProject) {
    const project = projects.get(projectId);
    const organization = project && organizations.get(project.organizationId);
    // A stale coin (data reloaded without that project) can't be sent, so it isn't shown.
    if (!project || !organization) continue;
    rows.push({
      projectId,
      projectTitle: project.title,
      organizationName: organization.name,
      amountEur,
      adminSharePct: organization.adminSharePct,
      ...splitAdminShare(amountEur, organization.adminSharePct),
      coins,
    });
  }

  // Sum in cents so the total matches the rows exactly.
  const sum = (pick: (r: ReviewRow) => number) => rows.reduce((s, r) => s + toCents(pick(r)), 0) / 100;
  return {
    rows,
    total: { amountEur: sum((r) => r.amountEur), adminEur: sum((r) => r.adminEur), projectEur: sum((r) => r.projectEur) },
  };
}
