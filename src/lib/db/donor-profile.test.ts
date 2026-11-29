import { after, test } from "node:test";
import assert from "node:assert/strict";
import type { PlacedBuilding } from "../types.ts";
import { createTestDatabase, schoolsCandidate, seedCandidates } from "./test-db.ts";

// donor-profile.ts reads DATABASE_URL when it first loads, so point it at a temp DB before importing.
const testDb = await createTestDatabase();
process.env.DATABASE_URL = testDb.url;
const { getDonorProfile, saveDonorProfile } = await import("./donor-profile.ts");
const { getDonorState, sendDonations } = await import("./donors.ts");
await seedCandidates(testDb.db, schoolsCandidate());
after(() => testDb.cleanup());

const educatorBuildings: PlacedBuilding[] = [
  { category: "education", lat: 48.1, lng: 11.6, placedAt: 1 },
  { category: "education", lat: 48.1, lng: 11.6, placedAt: 2 },
  { category: "health", lat: 48.1, lng: 11.6, placedAt: 3 },
  { category: "animals", lat: 48.1, lng: 11.6, placedAt: 4 },
  { category: "education", lat: 48.1, lng: 11.6, placedAt: 5 },
];

// Environment and health tie at two buildings; environment's first building came first.
const guardianBuildings: PlacedBuilding[] = [
  { category: "environment", lat: 48.1, lng: 11.6, placedAt: 10 },
  { category: "health", lat: 48.1, lng: 11.6, placedAt: 11 },
  { category: "environment", lat: 48.1, lng: 11.6, placedAt: 12 },
  { category: "health", lat: 48.1, lng: 11.6, placedAt: 13 },
  { category: "animals", lat: 48.1, lng: 11.6, placedAt: 14 },
];

test("a first-time donor has no profile", async () => {
  assert.equal(await getDonorProfile("first-time-donor"), null);
});

test("a donor who opened the globe but skipped the intro has no profile", async () => {
  await getDonorState("wallet-only-donor");
  assert.equal(await getDonorProfile("wallet-only-donor"), null);
});

test("saving the buildings derives and stores the archetype", async () => {
  assert.deepEqual(await saveDonorProfile("bookish-donor", educatorBuildings), { archetype: "educator", buildings: educatorBuildings });
  assert.deepEqual(await getDonorProfile("bookish-donor"), { archetype: "educator", buildings: educatorBuildings });
});

test("retaking the intro overwrites the archetype and buildings but keeps what was given", async () => {
  await sendDonations("retaking-donor", { items: [{ projectId: "schools-for-all-chikwawa", amountEur: 10 }] });
  await saveDonorProfile("retaking-donor", educatorBuildings);
  assert.deepEqual(await saveDonorProfile("retaking-donor", guardianBuildings), { archetype: "guardian", buildings: guardianBuildings });
  assert.deepEqual(await getDonorProfile("retaking-donor"), { archetype: "guardian", buildings: guardianBuildings });
  assert.equal((await getDonorState("retaking-donor")).givenTotalEur, 10);
});
