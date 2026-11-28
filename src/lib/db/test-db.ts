// Test-only helper: a throwaway libSQL file with the real schema, plus valid Candidate fixtures.
// Never imported by the app.
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import { generateSQLiteDrizzleJson, generateSQLiteMigration } from "drizzle-kit/api";
import type { Candidate } from "../ingestion.ts";
import { ingestionStore } from "./ingestion.ts";
import * as schema from "./schema.ts";

/**
 * A temp-file DB (not `file::memory:`: a libSQL transaction may open a second connection that
 * would see an empty DB). The DDL is generated from schema.ts, so it can't drift from it.
 */
export async function createTestDatabase() {
  const directory = mkdtempSync(join(tmpdir(), "charitopia-test-"));
  const url = `file:${join(directory, "test.db")}`;
  const client = createClient({ url });
  const statements = await generateSQLiteMigration(
    await generateSQLiteDrizzleJson({}),
    await generateSQLiteDrizzleJson(schema),
  );
  for (const statement of statements) await client.execute(statement);
  return {
    url,
    client,
    db: drizzle(client, { schema }),
    cleanup() {
      client.close();
      rmSync(directory, { recursive: true, force: true });
    },
  };
}

/** Seeds organizations, projects and evidence the way the ingestion script does. */
export async function seedCandidates(db: Parameters<typeof ingestionStore>[0], ...candidates: Candidate[]) {
  const store = ingestionStore(db);
  for (const candidate of candidates) {
    await store.preview(candidate);
    await store.write(candidate);
  }
}

const REPORT = "https://example.org/annual-report";

/** A valid ingestion candidate: one organization with one education project in Malawi. */
export function schoolsCandidate(): Candidate {
  return {
    organization: {
      id: "schools-for-all",
      name: { value: "Schools for All", source: "https://schools.example.org" },
      websiteUrl: { value: "https://schools.example.org", source: "https://schools.example.org" },
      headquarters: { value: { city: "Bonn", country: "Germany", lat: 50.7, lng: 7.1 }, source: "https://schools.example.org/contact" },
      administrationPct: { value: 5, source: REPORT },
      fundraisingPct: { value: 3, source: REPORT },
      programPct: { value: 92, source: REPORT },
      seal: null,
      annualReportUrl: { value: REPORT, source: REPORT },
    },
    projects: [
      {
        id: "schools-for-all-chikwawa",
        title: { value: "Classrooms in Chikwawa", source: "https://schools.example.org/chikwawa" },
        location: { value: { country: "Malawi", lat: -16.03, lng: 34.8 }, source: "https://schools.example.org/chikwawa" },
        category: { value: "education", source: "https://schools.example.org/chikwawa" },
        goal: { value: "EUR 1000.00 fundraising target; EUR 400.00 raised on 2026-11-28", source: "https://schools.example.org/chikwawa/funding" },
        progressPct: { value: 40, source: "https://schools.example.org/chikwawa/funding" },
        status: { value: "active", source: "https://schools.example.org/chikwawa" },
        impactUnit: { value: { amountEur: 25, label: "school desk" }, source: "https://schools.example.org/desks" },
        photos: [
          {
            value: { url: "https://schools.example.org/chikwawa.jpg", credit: "Schools for All", localPath: "/demo/chikwawa.jpg" },
            source: "https://schools.example.org/chikwawa",
          },
        ],
      },
    ],
  };
}

/** A second valid candidate: one organization with one environment project in Kenya. */
export function forestsCandidate(): Candidate {
  return {
    organization: {
      id: "forests-now",
      name: { value: "Forests Now", source: "https://forests.example.org" },
      websiteUrl: { value: "https://forests.example.org", source: "https://forests.example.org" },
      logo: {
        value: { url: "https://forests.example.org/logo.png", localPath: "/demo/logos/forests-now.png" },
        source: "https://forests.example.org/press",
      },
      headquarters: { value: { city: "Berlin", country: "Germany", lat: 52.5, lng: 13.4 }, source: "https://forests.example.org/contact" },
      headquartersBasis: { value: "mailing-address", source: "https://forests.example.org/imprint" },
      administrationPct: { value: 10, source: REPORT },
      fundraisingPct: { value: 10, source: REPORT },
      programPct: { value: 80, source: REPORT },
      seal: null,
      annualReportUrl: null,
    },
    projects: [
      {
        id: "forests-now-kenya",
        title: { value: "Mangroves in Kenya", source: "https://forests.example.org/kenya" },
        location: { value: { country: "Kenya", lat: -4.05, lng: 39.67 }, source: "https://forests.example.org/kenya" },
        category: { value: "environment", source: "https://forests.example.org/kenya" },
        goal: null,
        progressPct: null,
        status: null,
        impactUnit: { value: { amountEur: 2, label: "tree" }, source: "https://forests.example.org/trees" },
        photos: [],
      },
    ],
  };
}
