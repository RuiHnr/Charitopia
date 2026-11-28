import { after, test } from "node:test";
import assert from "node:assert/strict";
import { createTestDatabase, forestsCandidate, schoolsCandidate } from "./test-db.ts";
import { ingestionStore } from "./ingestion.ts";

// The store writes through the DB it is given; the app reads back through queries.ts, which uses
// DATABASE_URL. Both point at the same temp DB, so assertions go through the app's read path.
const testDb = await createTestDatabase();
process.env.DATABASE_URL = testDb.url;
const { getGlobeData, getProjectDetails } = await import("./queries.ts");
after(() => testDb.cleanup());

// The tests share one DB and build on each other, in order.

test("writing a candidate that was never previewed is refused and writes nothing", async () => {
  const store = ingestionStore(testDb.db);
  await assert.rejects(store.write(schoolsCandidate()), /Review the candidate before writing/);
  assert.deepEqual(await getGlobeData(), { organizations: [], projects: [] });
});

test("an approved candidate inserts the organization, its projects and the sourced evidence", async () => {
  const store = ingestionStore(testDb.db);
  assert.match(await store.preview(schoolsCandidate()), /Proposed records/);
  await store.write(schoolsCandidate());

  const globe = await getGlobeData();
  assert.deepEqual(
    globe.organizations.map((o) => [o.id, o.adminSharePct]),
    [["schools-for-all", 8]],
  );
  assert.deepEqual(
    globe.projects.map((p) => [p.id, p.organizationId, p.impactUnit.label]),
    [["schools-for-all-chikwawa", "schools-for-all", "school desk"]],
  );
  assert.deepEqual(await getProjectDetails("schools-for-all-chikwawa"), {
    projectId: "schools-for-all-chikwawa",
    photos: [{ src: "/demo/chikwawa.jpg", credit: "Schools for All", source: "https://schools.example.org/chikwawa" }],
    funding: { progressPct: 40, raisedEur: 400, goalEur: 1000, source: "https://schools.example.org/chikwawa/funding" },
  });
});

test("one preview covers one write; writing again needs a new review", async () => {
  const store = ingestionStore(testDb.db);
  await store.preview(schoolsCandidate());
  await store.write(schoolsCandidate());
  await assert.rejects(store.write(schoolsCandidate()), /Review the candidate before writing/);
});

test("a write is rejected when the records changed between preview and write", async () => {
  const reviewer = ingestionStore(testDb.db);
  await reviewer.preview(schoolsCandidate());

  const renamed = schoolsCandidate();
  renamed.organization.name.value = "Schools for Everyone";
  const concurrent = ingestionStore(testDb.db);
  await concurrent.preview(renamed);
  await concurrent.write(renamed);

  await assert.rejects(reviewer.write(schoolsCandidate()), /Records changed since review/);
  assert.deepEqual((await getGlobeData()).organizations.map((o) => o.name), ["Schools for Everyone"]);
});

test("a project ID owned by another organization is rejected and nothing from the candidate is written", async () => {
  const thief = forestsCandidate();
  thief.projects[0]!.id = "schools-for-all-chikwawa";
  const store = ingestionStore(testDb.db);
  await store.preview(thief);
  await assert.rejects(store.write(thief), /Project ID schools-for-all-chikwawa belongs to another organization/);

  const globe = await getGlobeData();
  assert.deepEqual(globe.organizations.map((o) => o.id), ["schools-for-all"]);
  assert.deepEqual(
    globe.projects.map((p) => [p.id, p.organizationId, p.title]),
    [["schools-for-all-chikwawa", "schools-for-all", "Classrooms in Chikwawa"]],
  );
});

test("a re-ingestion updates only the projects it lists and keeps the others", async () => {
  const lilongwe = schoolsCandidate();
  lilongwe.projects[0]!.id = "schools-for-all-lilongwe";
  lilongwe.projects[0]!.title.value = "Classrooms in Lilongwe";
  const store = ingestionStore(testDb.db);
  await store.preview(lilongwe);
  await store.write(lilongwe);

  assert.deepEqual(
    (await getGlobeData()).projects.map((p) => p.id),
    ["schools-for-all-chikwawa", "schools-for-all-lilongwe"],
  );
});
