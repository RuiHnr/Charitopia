import { test } from "node:test";
import assert from "node:assert/strict";
import { profileFromStored, profileRequestSchema, toProfile } from "./donor-profile.ts";

const hands = [
  { category: "education", placedAt: 1 },
  { category: "education", placedAt: 2 },
  { category: "health", placedAt: 3 },
  { category: "animals", placedAt: 4 },
  { category: "forest", placedAt: 5 },
];

test("a request needs exactly 5 hands on known buildings", () => {
  const valid = hands.map((h, i) => (i === 4 ? { ...h, category: "environment" } : h));
  assert.ok(profileRequestSchema.safeParse({ hands: valid }).success);
  assert.ok(!profileRequestSchema.safeParse({ hands }).success, "unknown category");
  assert.ok(!profileRequestSchema.safeParse({ hands: valid.slice(0, 4) }).success, "too few");
  assert.ok(!profileRequestSchema.safeParse({ hands: [...valid, valid[0]] }).success, "too many");
  assert.ok(!profileRequestSchema.safeParse({}).success);
});

test("the server derives the archetype; the client never sends it", () => {
  const profile = toProfile([
    { category: "health", placedAt: 1 },
    { category: "health", placedAt: 2 },
    { category: "education", placedAt: 3 },
    { category: "animals", placedAt: 4 },
    { category: "community", placedAt: 5 },
  ]);
  assert.equal(profile.archetype, "healer");
  assert.equal(profile.hands.length, 5);
});

test("stored columns read back as a profile, or null before the intro", () => {
  assert.equal(profileFromStored(null, null), null);
  assert.equal(profileFromStored("educator", null), null);
  assert.equal(profileFromStored("educator", "not json"), null);
  const json = JSON.stringify([{ category: "education", placedAt: 1 }]);
  assert.deepEqual(profileFromStored("educator", json), {
    archetype: "educator",
    hands: [{ category: "education", placedAt: 1 }],
  });
});
