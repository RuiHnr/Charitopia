import { test } from "node:test";
import assert from "node:assert/strict";
import { profileFromStored, profileRequestSchema, toProfile } from "./donor-profile.ts";

const at = (category: string, placedAt: number, lat = 48.1, lng = 11.6) => ({ category, lat, lng, placedAt });

const valid = [at("education", 1), at("education", 2), at("health", 3, -1.3, 36.8), at("animals", 4, 0, -150), at("environment", 5)];

test("a request with 5 placed buildings is valid, ocean spots included", () => {
  assert.ok(profileRequestSchema.safeParse({ buildings: valid }).success);
});

test("a request needs exactly 5 buildings", () => {
  assert.ok(!profileRequestSchema.safeParse({ buildings: valid.slice(0, 4) }).success, "too few");
  assert.ok(!profileRequestSchema.safeParse({ buildings: [...valid, at("community", 6)] }).success, "too many");
  assert.ok(!profileRequestSchema.safeParse({}).success);
});

test("a request with more than 3 buildings of one type is rejected", () => {
  const four = [at("health", 1), at("health", 2), at("health", 3), at("health", 4), at("animals", 5)];
  assert.ok(!profileRequestSchema.safeParse({ buildings: four }).success);
  const three = [at("health", 1), at("health", 2), at("health", 3), at("animals", 4), at("animals", 5)];
  assert.ok(profileRequestSchema.safeParse({ buildings: three }).success);
});

test("a request needs a known type and a real place for every building", () => {
  const swap = (i: number, b: object) => valid.map((v, j) => (j === i ? b : v));
  assert.ok(!profileRequestSchema.safeParse({ buildings: swap(0, at("forest", 1)) }).success, "unknown category");
  assert.ok(!profileRequestSchema.safeParse({ buildings: swap(0, { category: "education", placedAt: 1 }) }).success, "no place");
  assert.ok(!profileRequestSchema.safeParse({ buildings: swap(0, at("education", 1, 91, 0)) }).success, "lat out of range");
  assert.ok(!profileRequestSchema.safeParse({ buildings: swap(0, at("education", 1, 0, 181)) }).success, "lng out of range");
});

test("the server derives the archetype; the client never sends it", () => {
  const profile = toProfile([
    { category: "health", lat: 0, lng: 0, placedAt: 1 },
    { category: "health", lat: 0, lng: 0, placedAt: 2 },
    { category: "education", lat: 0, lng: 0, placedAt: 3 },
    { category: "animals", lat: 0, lng: 0, placedAt: 4 },
    { category: "community", lat: 0, lng: 0, placedAt: 5 },
  ]);
  assert.equal(profile.archetype, "healer");
  assert.equal(profile.buildings.length, 5);
});

test("stored columns read back as a profile, or null before the intro", () => {
  assert.equal(profileFromStored(null, null), null);
  assert.equal(profileFromStored("educator", null), null);
  assert.equal(profileFromStored("educator", "not json"), null);
  const json = JSON.stringify([{ category: "education", lat: 48.1, lng: 11.6, placedAt: 1 }]);
  assert.deepEqual(profileFromStored("educator", json), {
    archetype: "educator",
    buildings: [{ category: "education", lat: 48.1, lng: 11.6, placedAt: 1 }],
  });
});

test("an old profile of helping hands (no place) still reads back", () => {
  const json = JSON.stringify([
    { category: "animals", placedAt: 1 },
    { category: "animals", placedAt: 2 },
  ]);
  assert.deepEqual(profileFromStored("protector", json), {
    archetype: "protector",
    buildings: [
      { category: "animals", placedAt: 1 },
      { category: "animals", placedAt: 2 },
    ],
  });
});
