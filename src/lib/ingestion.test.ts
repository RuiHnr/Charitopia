import { test } from "node:test";
import assert from "node:assert/strict";
import { parseCandidate } from "./ingestion.ts";

test("invalid model output is rejected before review", () => {
  assert.throws(() => parseCandidate('{"organization":{}}'), /Invalid candidate/);
  assert.throws(() => parseCandidate('not json'), /Invalid candidate/);
});

test("review requires explicit approval; failed extraction never reaches the database", async () => {
  const { reviewCandidate } = await import("./ingestion.ts");
  let writes = 0;
  const candidate = validCandidate();
  const ports = {
    extract: async () => JSON.stringify(candidate),
    preview: async () => "new organization",
    approve: async () => false,
    write: async () => { writes++; },
  };
  assert.equal(await reviewCandidate(ports), "cancelled");
  assert.equal(writes, 0);
  assert.equal(await reviewCandidate({ ...ports, approve: async () => true }), "saved");
  assert.equal(writes, 1);
  await assert.rejects(reviewCandidate({ ...ports, extract: async () => "{}" }), /Invalid candidate/);
  await assert.rejects(reviewCandidate({ ...ports, extract: async () => { throw new Error("API unavailable"); } }), /API unavailable/);
  assert.equal(writes, 1);
});

function validCandidate() {
  const source = "https://example.org/report";
  const f = <T>(value: T) => ({ value, source });
  return {
    organization: {
      id: "example", name: f("Example"), websiteUrl: f("https://example.org"),
      headquarters: f({ city: "Munich", country: "Germany", lat: 48, lng: 11 }),
      administrationPct: f(5), fundraisingPct: f(5), programPct: f(90), seal: null, annualReportUrl: f(source),
    },
    projects: [{ id: "school", title: f("School"), location: f({ country: "Germany", lat: 48, lng: 11 }), category: f("education"), goal: null, progressPct: null, status: null, impactUnit: f({ amountEur: 25, label: "desk" }), photos: [] }],
  };
}

test("candidate facts require sources and plausible values", () => {
  assert.equal(parseCandidate(JSON.stringify(validCandidate())).organization.name.value, "Example");
  const bad = validCandidate();
  bad.organization.name.source = "file:///report.pdf";
  assert.throws(() => parseCandidate(JSON.stringify(bad)), /organization.name.source/);
  const percentages = validCandidate();
  percentages.organization.programPct.value = 50;
  assert.throws(() => parseCandidate(JSON.stringify(percentages)), /total 100/);
});

test("approved import persists sourced evidence atomically and protects other organizations", async () => {
  const { createClient } = await import("@libsql/client");
  const { drizzle } = await import("drizzle-orm/libsql");
  const schema = await import("./db/schema.ts");
  const { ingestionStore } = await import("./db/ingestion.ts");
  const { mkdtemp } = await import("node:fs/promises");
  const { tmpdir } = await import("node:os");
  const { join } = await import("node:path");
  const directory = await mkdtemp(join(tmpdir(), "charitopia-ingestion-"));
  const client = createClient({ url: `file:${join(directory, "test.db")}` });
  try {
    await client.executeMultiple(`
      CREATE TABLE organizations (id TEXT PRIMARY KEY, name TEXT NOT NULL, website_url TEXT NOT NULL, hq_city TEXT NOT NULL, hq_country TEXT NOT NULL, hq_lat REAL NOT NULL, hq_lng REAL NOT NULL, admin_share_pct REAL NOT NULL, admin_share_source TEXT NOT NULL);
      CREATE TABLE projects (id TEXT PRIMARY KEY, organization_id TEXT NOT NULL REFERENCES organizations(id), title TEXT NOT NULL, country TEXT NOT NULL, lat REAL NOT NULL, lng REAL NOT NULL, category TEXT NOT NULL, impact_amount_eur REAL NOT NULL, impact_label TEXT NOT NULL, impact_source TEXT NOT NULL, source TEXT NOT NULL);
      CREATE TABLE ingestion_records (id TEXT PRIMARY KEY, organization_id TEXT NOT NULL REFERENCES organizations(id), candidate_json TEXT NOT NULL);
    `);
    const database = drizzle(client, { schema });
    const store = ingestionStore(database);
    const candidate = parseCandidate(JSON.stringify(validCandidate()));
    await assert.rejects(store.write(candidate), /Review/);
    assert.match(await store.preview(candidate), /Proposed records/);
    await store.write(candidate);
    const [organization] = await database.select().from(schema.organizations);
    assert.equal(organization?.adminSharePct, 10);
    assert.equal((await database.select().from(schema.projects))[0]?.impactLabel, "desk");
    assert.equal(JSON.parse((await database.select().from(schema.ingestionRecords))[0]!.candidateJson).organization.name.source, "https://example.org/report");
    const collision = structuredClone(candidate);
    collision.organization.id = "another";
    await store.preview(collision);
    await assert.rejects(store.write(collision), /belongs to another organization/);
    assert.equal((await database.select().from(schema.organizations)).length, 1);
    await store.preview(candidate);
    await database.update(schema.organizations).set({ name: "Changed concurrently" });
    await assert.rejects(store.write(candidate), /changed since review/);
  } finally { client.close(); }
});


test("rounding tolerance cannot allow an admin share above 100", () => {
  const candidate = validCandidate();
  candidate.organization.administrationPct.value = 100;
  candidate.organization.fundraisingPct.value = 1;
  candidate.organization.programPct.value = 0;
  assert.throws(() => parseCandidate(JSON.stringify(candidate)), /Combined admin share/);
});
