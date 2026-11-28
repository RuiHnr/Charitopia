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
      CREATE TABLE organizations (id TEXT PRIMARY KEY, name TEXT NOT NULL, website_url TEXT NOT NULL, hq_city TEXT NOT NULL, hq_country TEXT NOT NULL, hq_lat REAL NOT NULL, hq_lng REAL NOT NULL, admin_share_pct REAL NOT NULL, admin_share_source TEXT NOT NULL, logo_path TEXT, logo_source TEXT, hq_basis TEXT, hq_basis_source TEXT);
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
    const withLogo = { ...candidate, organization: { ...candidate.organization,
      headquartersBasis: { value: "distributed-office" as const, source: "https://example.org/contact" }, logo: {
      value: { url: "https://example.org/logo.png", localPath: "/demo/logos/example.png" },
      source: "https://example.org/media",
    } } };
    await store.preview(withLogo);
    await store.write(withLogo);
    const { organizationFromRow } = await import("./db/rows.ts");
    const { globeDataSchema } = await import("./globe-data.ts");
    const updated = (await database.select().from(schema.organizations))[0]!;
    const payload = globeDataSchema.parse({ organizations: [organizationFromRow(updated)], projects: [] });
    assert.deepEqual(payload.organizations[0]?.logo, { src: "/demo/logos/example.png", source: "https://example.org/media" });
    assert.deepEqual(payload.organizations[0]?.headquarters.basis, { kind: "distributed-office", source: "https://example.org/contact" });
    // Legacy imports update their fields without removing an already reviewed logo.
    await store.preview(candidate);
    await store.write(candidate);
    assert.equal((await database.select().from(schema.organizations))[0]?.logoPath, "/demo/logos/example.png");
    assert.equal((await database.select().from(schema.organizations))[0]?.hqBasis, "distributed-office");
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

test("published other expenses are preserved instead of being called program spending", () => {
  const candidate = { ...validCandidate(), organization: {
    ...validCandidate().organization,
    administrationPct: { value: 6.3, source: "https://example.org/report" },
    fundraisingPct: { value: 19.5, source: "https://example.org/report" },
    programPct: { value: 60.7, source: "https://example.org/report" },
    otherPct: { value: 13.5, source: "https://example.org/report" },
  } };
  assert.equal(parseCandidate(JSON.stringify(candidate)).organization.otherPct?.value, 13.5);
  candidate.organization.otherPct.value = 30;
  assert.throws(() => parseCandidate(JSON.stringify(candidate)), /total 100/);
});

test("cached photos retain their bundled demo asset without accepting arbitrary file paths", () => {
  const candidate = validCandidate();
  const photo = { value: { url: "https://example.org/photo.jpg", credit: "Example publisher", localPath: "/demo/42.jpg" }, source: "https://example.org/project" };
  const project = { ...candidate.projects[0], photos: [photo] };
  const cached = { ...candidate, projects: [project] };
  assert.equal(parseCandidate(JSON.stringify(cached)).projects[0]?.photos[0]?.value.localPath, "/demo/42.jpg");
  photo.value.localPath = "/../../.env.local";
  assert.throws(() => parseCandidate(JSON.stringify(cached)), /localPath/);
});

test("offline import retains sourced local logos and still accepts legacy candidates", () => {
  const legacy = validCandidate();
  assert.equal(parseCandidate(JSON.stringify(legacy)).organization.logo, undefined);
  const candidate = { ...legacy, organization: { ...legacy.organization, logo: {
    value: { url: "https://example.org/logo.png", localPath: "/demo/logos/example.png" },
    source: "https://example.org/media",
  } } };
  assert.equal(parseCandidate(JSON.stringify(candidate)).organization.logo?.value.localPath, "/demo/logos/example.png");
  for (const path of ["https://example.org/logo.png", "/../../.env.local", "/demo/logos/example.html", "/demo/logos/example.png?remote=1"]) {
    candidate.organization.logo.value.localPath = path;
    assert.throws(() => parseCandidate(JSON.stringify(candidate)), /logo/);
  }
});
