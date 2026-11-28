import { after, test } from "node:test";
import assert from "node:assert/strict";
import type { Candidate } from "../ingestion.ts";
import { createTestDatabase, forestsCandidate, schoolsCandidate, seedCandidates } from "./test-db.ts";
import { ingestionRecords } from "./schema.ts";

// queries.ts reads DATABASE_URL when it first loads, so point it at a temp DB before importing.
const testDb = await createTestDatabase();
process.env.DATABASE_URL = testDb.url;
const { getGlobeData, getProjectDetails } = await import("./queries.ts");
after(() => testDb.cleanup());

/** The schools candidate re-ingested with newer funding figures. */
function schoolsWithProgress(progressPct: number, raisedEur: number): Candidate {
  const candidate = schoolsCandidate();
  const project = candidate.projects[0]!;
  project.progressPct = { value: progressPct, source: "https://schools.example.org/chikwawa/funding" };
  project.goal = { value: `EUR 1000.00 fundraising target; EUR ${raisedEur}.00 raised on 2026-11-28`, source: "https://schools.example.org/chikwawa/funding" };
  return candidate;
}

/** Appends an evidence record as if a later ingestion wrote it. */
async function appendEvidence(organizationId: string, candidateJson: string) {
  await testDb.db.insert(ingestionRecords).values({ id: crypto.randomUUID(), organizationId, candidateJson });
}

/** Runs `fn` with console.error silenced: getProjectDetails logs each record it skips. */
async function withoutErrorLogs<T>(fn: () => Promise<T>): Promise<{ result: T; errors: unknown[][] }> {
  const original = console.error;
  const errors: unknown[][] = [];
  console.error = (...args: unknown[]) => { errors.push(args); };
  try {
    return { result: await fn(), errors };
  } finally {
    console.error = original;
  }
}

await seedCandidates(testDb.db, schoolsCandidate(), forestsCandidate());

test("the globe data lists every organization and project with its sources", async () => {
  assert.deepEqual(await getGlobeData(), {
    organizations: [
      {
        id: "schools-for-all",
        name: "Schools for All",
        websiteUrl: "https://schools.example.org",
        headquarters: { city: "Bonn", country: "Germany", lat: 50.7, lng: 7.1 },
        // Administration 5% + fundraising 3%.
        adminSharePct: 8,
        adminShareSource: "https://example.org/annual-report",
      },
      {
        id: "forests-now",
        name: "Forests Now",
        websiteUrl: "https://forests.example.org",
        logo: { src: "/demo/logos/forests-now.png", source: "https://forests.example.org/press" },
        headquarters: {
          city: "Berlin", country: "Germany", lat: 52.5, lng: 13.4,
          basis: { kind: "mailing-address", source: "https://forests.example.org/imprint" },
        },
        adminSharePct: 20,
        adminShareSource: "https://example.org/annual-report",
      },
    ],
    projects: [
      {
        id: "schools-for-all-chikwawa",
        organizationId: "schools-for-all",
        title: "Classrooms in Chikwawa",
        country: "Malawi",
        lat: -16.03,
        lng: 34.8,
        category: "education",
        impactUnit: { amountEur: 25, label: "school desk", source: "https://schools.example.org/desks" },
        source: "https://schools.example.org/chikwawa",
      },
      {
        id: "forests-now-kenya",
        organizationId: "forests-now",
        title: "Mangroves in Kenya",
        country: "Kenya",
        lat: -4.05,
        lng: 39.67,
        category: "environment",
        impactUnit: { amountEur: 2, label: "tree", source: "https://forests.example.org/trees" },
        source: "https://forests.example.org/kenya",
      },
    ],
  });
});

test("an unknown project has no project details", async () => {
  assert.equal(await getProjectDetails("nowhere-1"), null);
});

test("a project's details come from its organization's reviewed evidence", async () => {
  assert.deepEqual(await getProjectDetails("schools-for-all-chikwawa"), {
    projectId: "schools-for-all-chikwawa",
    photos: [{ src: "/demo/chikwawa.jpg", credit: "Schools for All", source: "https://schools.example.org/chikwawa" }],
    funding: { progressPct: 40, raisedEur: 400, goalEur: 1000, source: "https://schools.example.org/chikwawa/funding" },
  });
  assert.deepEqual(await getProjectDetails("forests-now-kenya"), { projectId: "forests-now-kenya", photos: [], funding: null });
});

// The tests below append evidence for Schools for All, so they run after the one above.

test("the newest evidence wins after a re-ingestion", async () => {
  await seedCandidates(testDb.db, schoolsWithProgress(75, 750));
  const details = await getProjectDetails("schools-for-all-chikwawa");
  assert.deepEqual(details?.funding, { progressPct: 75, raisedEur: 750, goalEur: 1000, source: "https://schools.example.org/chikwawa/funding" });
});

test("unreadable evidence is skipped in favor of the newest readable record", async () => {
  await appendEvidence("schools-for-all", "not json");
  await appendEvidence("schools-for-all", JSON.stringify({ organization: { id: "schools-for-all" }, projects: [] }));
  const { result, errors } = await withoutErrorLogs(() => getProjectDetails("schools-for-all-chikwawa"));
  assert.deepEqual(result?.funding, { progressPct: 75, raisedEur: 750, goalEur: 1000, source: "https://schools.example.org/chikwawa/funding" });
  assert.equal(errors.length, 2);
});

test("newer evidence that no longer lists the project falls back to older evidence that does", async () => {
  const withoutChikwawa = schoolsCandidate();
  withoutChikwawa.projects[0]!.id = "schools-for-all-lilongwe";
  await appendEvidence("schools-for-all", JSON.stringify(withoutChikwawa));
  const details = await withoutErrorLogs(() => getProjectDetails("schools-for-all-chikwawa"));
  assert.equal(details.result?.funding?.progressPct, 75);
});

test("a known project whose evidence is all unreadable has no project details", async () => {
  await testDb.db.delete(ingestionRecords);
  await appendEvidence("forests-now", "{}");
  const { result, errors } = await withoutErrorLogs(() => getProjectDetails("forests-now-kenya"));
  assert.equal(result, null);
  assert.equal(errors.length, 1);
});
