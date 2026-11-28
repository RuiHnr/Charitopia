import { integer, real, sqliteTable, text } from "drizzle-orm/sqlite-core";
import { ARCHETYPES, CATEGORIES } from "../types.ts";

// Every fact carries its Source URL in a `*_source` column next to it (GLOSSARY: Source).

export const organizations = sqliteTable("organizations", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  websiteUrl: text("website_url").notNull(),
  hqCity: text("hq_city").notNull(),
  hqCountry: text("hq_country").notNull(),
  hqLat: real("hq_lat").notNull(),
  hqLng: real("hq_lng").notNull(),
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

// The anonymous donor behind the cookie ID (no auth). Hands are stored as JSON so the recommendation
// filter can order categories by hand count. TODO(hackathon): no route reads or writes this yet;
// the intro uses the localStorage DonorStore mock until /api/donor exists.
export const donors = sqliteTable("donors", {
  id: text("id").primaryKey(),
  archetype: text("archetype", { enum: ARCHETYPES }).notNull(),
  handsJson: text("hands_json").notNull(),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
});

export type DonorRow = typeof donors.$inferSelect;
