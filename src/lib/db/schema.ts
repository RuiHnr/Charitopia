import { integer, real, sqliteTable, text } from "drizzle-orm/sqlite-core";
import { ARCHETYPES, CATEGORIES } from "../types.ts";

// Every fact carries its Source URL in a `*_source` column next to it (GLOSSARY: Source).

export const organizations = sqliteTable("organizations", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  websiteUrl: text("website_url").notNull(),
  logoPath: text("logo_path"),
  logoSource: text("logo_source"),
  hqCity: text("hq_city").notNull(),
  hqCountry: text("hq_country").notNull(),
  hqLat: real("hq_lat").notNull(),
  hqLng: real("hq_lng").notNull(),
  hqBasis: text("hq_basis", { enum: ["distributed-office", "mailing-address"] }),
  hqBasisSource: text("hq_basis_source"),
  adminSharePct: real("admin_share_pct").notNull(),
  adminShareSource: text("admin_share_source").notNull(),
});

export const projects = sqliteTable("projects", {
  id: text("id").primaryKey(),
  organizationId: text("organization_id")
    .notNull()
    .references(() => organizations.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  country: text("country").notNull(),
  lat: real("lat").notNull(),
  lng: real("lng").notNull(),
  category: text("category", { enum: CATEGORIES }).notNull(),
  impactAmountEur: real("impact_amount_eur").notNull(),
  impactLabel: text("impact_label").notNull(),
  impactSource: text("impact_source").notNull(),
  source: text("source").notNull(),
});

export type OrganizationRow = typeof organizations.$inferSelect;
export type ProjectRow = typeof projects.$inferSelect;

// Full reviewed evidence is retained separately so the globe's compact contract stays stable.
export const ingestionRecords = sqliteTable("ingestion_records", {
  id: text("id").primaryKey(),
  organizationId: text("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  candidateJson: text("candidate_json").notNull(),
});

// A Donor is only an anonymous cookie ID (GLOSSARY: Donor). The row holds the fake top-ups and
// the intro result.
export const donors = sqliteTable("donors", {
  id: text("id").primaryKey(),
  // Unused since the wallet has no balance (#70: the donor pays at send); kept so no migration is needed.
  topUpEur: real("top_up_eur").notNull().default(0),
  // Set by the utopia intro; null until the donor has finished it. The placed buildings are kept (as
  // JSON) so the recommendation filter can order categories by count. The column keeps its old
  // name: rows from before buildings had a place hold helping hands without lat/lng, and still read.
  archetype: text("archetype", { enum: ARCHETYPES }),
  handsJson: text("hands_json"),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
});

export const donations = sqliteTable("donations", {
  id: text("id").primaryKey(),
  donorId: text("donor_id")
    .notNull()
    .references(() => donors.id, { onDelete: "cascade" }),
  // Null later for an organization donation (issue #7); every donation has an organization.
  projectId: text("project_id").references(() => projects.id, { onDelete: "set null" }),
  organizationId: text("organization_id")
    .notNull()
    .references(() => organizations.id, { onDelete: "cascade" }),
  amountEur: real("amount_eur").notNull(),
  // Snapshotted at send time, so later data updates don't rewrite past donations.
  adminSharePct: real("admin_share_pct").notNull(),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
});
