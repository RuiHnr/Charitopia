import { after, test } from "node:test";
import assert from "node:assert/strict";
import type { PlacedHand } from "../types.ts";
import { createTestDatabase, schoolsCandidate, seedCandidates } from "./test-db.ts";

// donor-profile.ts reads DATABASE_URL when it first loads, so point it at a temp DB before importing.
const testDb = await createTestDatabase();
process.env.DATABASE_URL = testDb.url;
const { getDonorProfile, saveDonorProfile } = await import("./donor-profile.ts");
const { getDonorState, sendDonations } = await import("./donors.ts");
await seedCandidates(testDb.db, schoolsCandidate());
after(() => testDb.cleanup());

const educatorHands: PlacedHand[] = [
  { category: "education", placedAt: 1 },
  { category: "education", placedAt: 2 },
  { category: "health", placedAt: 3 },
  { category: "animals", placedAt: 4 },
  { category: "education", placedAt: 5 },
];

// Environment and health tie at two hands; environment's first hand came first.
const guardianHands: PlacedHand[] = [
  { category: "environment", placedAt: 10 },
  { category: "health", placedAt: 11 },
  { category: "environment", placedAt: 12 },
  { category: "health", placedAt: 13 },
  { category: "animals", placedAt: 14 },
];

test("a first-time donor has no profile", async () => {
  assert.equal(await getDonorProfile("first-time-donor"), null);
});

test("a donor who opened the globe but skipped the intro has no profile", async () => {
  await getDonorState("wallet-only-donor");
  assert.equal(await getDonorProfile("wallet-only-donor"), null);
});

test("saving the helping hands derives and stores the archetype", async () => {
  assert.deepEqual(await saveDonorProfile("bookish-donor", educatorHands), { archetype: "educator", hands: educatorHands });
  assert.deepEqual(await getDonorProfile("bookish-donor"), { archetype: "educator", hands: educatorHands });
});

test("retaking the intro overwrites the archetype and hands but keeps what was given", async () => {
  await sendDonations("retaking-donor", { items: [{ projectId: "schools-for-all-chikwawa", amountEur: 10 }] });
  await saveDonorProfile("retaking-donor", educatorHands);
  assert.deepEqual(await saveDonorProfile("retaking-donor", guardianHands), { archetype: "guardian", hands: guardianHands });
  assert.deepEqual(await getDonorProfile("retaking-donor"), { archetype: "guardian", hands: guardianHands });
  assert.equal((await getDonorState("retaking-donor")).givenTotalEur, 10);
});
