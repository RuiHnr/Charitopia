import { asc, desc, eq, sql } from "drizzle-orm";
import type { LibSQLDatabase } from "drizzle-orm/libsql";
import { impactSchema } from "../impact.ts";
import { donations, organizations, projects } from "./schema.ts";

/** Run inside a read transaction so all four charts describe the same donation history. */
export async function getImpact(ex: Pick<LibSQLDatabase, "select">, donorId: string) {
  const scope = eq(donations.donorId, donorId);
  // Match the review's per-donation rounding before summing, so every cent reconciles.
  const gross = sql`round(${donations.amountEur} * 100)`;
  const admin = sql`round(${gross} * ${donations.adminSharePct} / 100)`;
  const net = sql`(${gross} - ${admin})`;
  const amountEur = sql<number>`sum(${gross}) / 100.0`;
  const [totals] = await ex.select({
    givenEur: sql<number>`coalesce(sum(${gross}), 0) / 100.0`,
    projects: sql<number>`count(distinct ${projects.id})`,
    organizations: sql<number>`count(distinct ${donations.organizationId})`,
    countries: sql<number>`count(distinct ${projects.country})`,
    adminEur: sql<number>`coalesce(sum(${admin}), 0) / 100.0`,
    projectEur: sql<number>`coalesce(sum(${net}), 0) / 100.0`,
  }).from(donations).leftJoin(projects, eq(donations.projectId, projects.id)).where(scope);
  const byCategory = await ex.select({ category: projects.category, amountEur })
    .from(donations).leftJoin(projects, eq(donations.projectId, projects.id)).where(scope)
    .groupBy(projects.category).orderBy(asc(projects.category));
  const byOrganization = await ex.select({ name: organizations.name, amountEur })
    .from(donations).innerJoin(organizations, eq(donations.organizationId, organizations.id)).where(scope)
    .groupBy(organizations.id, organizations.name).orderBy(desc(amountEur), asc(organizations.name));
  const date = sql<string>`date(${donations.createdAt} / 1000.0, 'unixepoch')`;
  const overTime = await ex.select({ date, amountEur }).from(donations).where(scope)
    .groupBy(date).orderBy(asc(date));
  const units = await ex.select({
    label: projects.impactLabel,
    quantity: sql<number>`sum(${net} / (100.0 * ${projects.impactAmountEur}))`,
    source: projects.impactSource,
  }).from(donations).innerJoin(projects, eq(donations.projectId, projects.id)).where(scope)
    .groupBy(projects.impactLabel, projects.impactSource).orderBy(asc(projects.impactLabel), asc(projects.impactSource));
  return impactSchema.parse({ totals, byCategory, byOrganization, overTime, units });
}
