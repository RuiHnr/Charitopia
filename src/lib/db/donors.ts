import { asc, eq, sql } from "drizzle-orm";
import { planDonations, type DonationRequest, type PlanResult } from "../donations.ts";
import type { PaidDonation } from "../receipts.ts";
import type { DonorState } from "../types.ts";
import { db } from "./client.ts";
import { donations, donors, organizations, projects } from "./schema.ts";

type Executor = Pick<typeof db, "select" | "insert" | "update" | "delete" | "run">;

/** Creates the donor row on first use, so every query below can assume it exists. */
async function ensureDonor(ex: Executor, donorId: string) {
  // Keep wallet loading compatible with databases created before profile columns were added.
  // Drizzle's typed insert includes every schema column, even when the omitted values are null.
  await ex.run(
    sql`insert into donors (id, top_up_eur, created_at) values (${donorId}, 0, ${Date.now()}) on conflict do nothing`,
  );
}

async function readDonorState(ex: Executor, donorId: string): Promise<DonorState> {
  const rows = await ex
    .select({ projectId: donations.projectId, organizationId: donations.organizationId, amountEur: donations.amountEur })
    .from(donations)
    .where(eq(donations.donorId, donorId));
  const donatedEur = rows.reduce((s, r) => s + r.amountEur, 0);
  // A project only counts its own earmarked money; an organization counts everything that passed its
  // headquarters, project donations included.
  const givenByProjectEur: Record<string, number> = {};
  const givenByOrganizationEur: Record<string, number> = {};
  for (const r of rows) {
    if (r.projectId) givenByProjectEur[r.projectId] = (givenByProjectEur[r.projectId] ?? 0) + r.amountEur;
    givenByOrganizationEur[r.organizationId] = (givenByOrganizationEur[r.organizationId] ?? 0) + r.amountEur;
  }
  return {
    givenTotalEur: donatedEur,
    givenByProjectEur,
    givenByOrganizationEur,
  };
}

export async function getDonorState(donorId: string): Promise<DonorState> {
  await ensureDonor(db, donorId);
  return readDonorState(db, donorId);
}

/** Checks the targets and inserts in one transaction, so a half-valid gift is never half sent. */
export async function sendDonations(
  donorId: string,
  request: DonationRequest,
): Promise<{ ok: true; state: DonorState } | Extract<PlanResult, { ok: false }>> {
  return db.transaction(async (tx) => {
    await ensureDonor(tx, donorId);
    // Sequential: a libSQL transaction is one connection, so parallel statements gain nothing.
    const projectRows = await tx.select({ id: projects.id, organizationId: projects.organizationId }).from(projects);
    const organizationRows = await tx
      .select({ id: organizations.id, adminSharePct: organizations.adminSharePct })
      .from(organizations);
    const plan = planDonations(request, {
      projects: projectRows,
      organizations: organizationRows,
    });
    if (!plan.ok) return plan;

    const createdAt = new Date();
    await tx
      .insert(donations)
      .values(plan.donations.map((d) => ({ ...d, id: crypto.randomUUID(), donorId, createdAt })));
    return { ok: true as const, state: await readDonorState(tx, donorId) };
  });
}

/** Every donation the donor paid, oldest first, for the receipt history (grouped by `paidAt`). */
export async function getPaidDonations(donorId: string): Promise<PaidDonation[]> {
  const rows = await db
    .select({
      projectId: donations.projectId,
      organizationId: donations.organizationId,
      amountEur: donations.amountEur,
      adminSharePct: donations.adminSharePct,
      createdAt: donations.createdAt,
    })
    .from(donations)
    .where(eq(donations.donorId, donorId))
    .orderBy(asc(donations.createdAt));
  return rows.map(({ createdAt, ...d }) => ({ ...d, paidAt: createdAt.getTime() }));
}

/** The hidden demo reset: forget everything this donor did. */
export async function resetDonor(donorId: string): Promise<DonorState> {
  await db.transaction(async (tx) => {
    await tx.delete(donations).where(eq(donations.donorId, donorId));
    await tx.delete(donors).where(eq(donors.id, donorId));
  });
  return getDonorState(donorId);
}
