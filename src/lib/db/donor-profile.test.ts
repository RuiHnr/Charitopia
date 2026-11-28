import { after, test } from "node:test";
import assert from "node:assert/strict";
import type { PlacedHand } from "../types.ts";
import { createTestDatabase } from "./test-db.ts";

// donor-profile.ts reads DATABASE_URL when it first loads, so point it at a temp DB before importing.
const testDb = await createTestDatabase();
process.env.DATABASE_URL = testDb.url;
const { getDonorProfile, saveDonorProfile } = await import("./donor-profile.ts");
const { getDonorState, topUpWallet } = await import("./donors.ts");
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

test("a donor who opened the wallet but skipped the intro has no profile", async () => {
  await getDonorState("wallet-only-donor");
  assert.equal(await getDonorProfile("wallet-only-donor"), null);
});

test("saving the helping hands derives and stores the archetype", async () => {
  assert.deepEqual(await saveDonorProfile("bookish-donor", educatorHands), { archetype: "educator", hands: educatorHands });
  assert.deepEqual(await getDonorProfile("bookish-donor"), { archetype: "educator", hands: educatorHands });
});

test("retaking the intro overwrites the archetype and hands but keeps the wallet", async () => {
  await topUpWallet("retaking-donor");
  await saveDonorProfile("retaking-donor", educatorHands);
  assert.deepEqual(await saveDonorProfile("retaking-donor", guardianHands), { archetype: "guardian", hands: guardianHands });
  assert.deepEqual(await getDonorProfile("retaking-donor"), { archetype: "guardian", hands: guardianHands });
  assert.deepEqual(await getDonorState("retaking-donor"), { walletEur: 100, givenByProjectEur: {}, givenByOrganizationEur: {} });
});
