import { targetKey, type AllocatedCoin, type Allocation, type DonationTarget } from "./allocation.ts";
import type { GlobeData } from "./types.ts";

export type ReviewRow = {
  key: string;
  target: DonationTarget;
  /** The project's title, or the organization's name for an organization donation. */
  title: string;
  organizationName: string;
  /** 1 for a project donation; for an organization donation, the projects it is spread across. */
  projectCount: number;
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

/** One row per target (project or whole organization), in the order its first coin was dropped. */
export function buildReview(allocation: Allocation, data: GlobeData): Review {
  const projects = new Map(data.projects.map((p) => [p.id, p]));
  const organizations = new Map(data.organizations.map((o) => [o.id, o]));
  const projectCounts = new Map<string, number>();
  for (const p of data.projects) projectCounts.set(p.organizationId, (projectCounts.get(p.organizationId) ?? 0) + 1);

  const byTarget = new Map<string, { target: DonationTarget; amountEur: number; coins: AllocatedCoin[] }>();
  for (const coin of allocation.coins) {
    const key = targetKey(coin.target);
    const entry = byTarget.get(key) ?? { target: coin.target, amountEur: 0, coins: [] };
    entry.amountEur += coin.amountEur;
    entry.coins.push(coin);
    byTarget.set(key, entry);
  }

  const rows: ReviewRow[] = [];
  for (const [key, { target, amountEur, coins }] of byTarget) {
    const project = target.kind === "project" ? projects.get(target.id) : undefined;
    const organization = organizations.get(target.kind === "project" ? (project?.organizationId ?? "") : target.id);
    // A stale coin (data reloaded without that target) can't be sent, so it isn't shown.
    if (!organization || (target.kind === "project" && !project)) continue;
    rows.push({
      key,
      target,
      title: project?.title ?? organization.name,
      organizationName: organization.name,
      projectCount: project ? 1 : (projectCounts.get(organization.id) ?? 0),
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

/** The review rows as the body of POST /api/donations. */
export function toDonationItems(review: Review) {
  return review.rows.map((r) =>
    r.target.kind === "project"
      ? { projectId: r.target.id, amountEur: r.amountEur }
      : { organizationId: r.target.id, amountEur: r.amountEur },
  );
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

/** "2 projects and 1 organization": what the review holds, for the review button. */
export function describeTargets(review: Review): string {
  const projects = review.rows.filter((r) => r.target.kind === "project").length;
  const organizations = review.rows.length - projects;
  return [projects && plural(projects, "project"), organizations && plural(organizations, "organization")]
    .filter(Boolean)
    .join(" and ");
}
