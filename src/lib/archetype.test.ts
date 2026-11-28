import { test } from "node:test";
import assert from "node:assert/strict";
import { deriveArchetype, HANDS_PER_INTRO } from "./archetype.ts";
import { CATEGORIES, type Category, type PlacedHand } from "./types.ts";

/** Hands placed one after another, in the given order. */
function hands(...categories: Category[]): PlacedHand[] {
  return categories.map((category, i) => ({ category, placedAt: i }));
}

test("the intro hands out exactly 5 helping hands", () => {
  assert.equal(HANDS_PER_INTRO, 5);
});

test("each building with the most hands maps to its archetype", () => {
  const cases: [Category, string][] = [
    ["education", "educator"],
    ["environment", "guardian"],
    ["animals", "protector"],
    ["health", "healer"],
    ["community", "neighbor"],
    ["emergency", "first-responder"],
  ];
  for (const [category, archetype] of cases) {
    // Two hands on the building, the other three spread one each over different buildings.
    const others = CATEGORIES.filter((c) => c !== category).slice(0, 3);
    assert.equal(deriveArchetype(hands(...others, category, category)), archetype, category);
  }
});

test("a clear majority wins", () => {
  assert.equal(deriveArchetype(hands("animals", "education", "animals", "animals", "health")), "protector");
  assert.equal(deriveArchetype(hands("emergency", "emergency", "emergency", "emergency", "emergency")), "first-responder");
});

test("no building with 2 or more hands means The All-Rounder", () => {
  assert.equal(deriveArchetype(hands("education", "environment", "animals", "health", "community")), "all-rounder");
  assert.equal(deriveArchetype([]), "all-rounder");
});

test("a tie goes to the building that got its first hand earlier", () => {
  assert.equal(deriveArchetype(hands("health", "education", "education", "health", "animals")), "healer");
  assert.equal(deriveArchetype(hands("community", "environment", "environment", "community", "emergency")), "neighbor");
});

test("only hands still placed count for the tie-break, not their original order", () => {
  // Health's early hand (t=0) was taken back and re-placed at t=10, so education's t=1 is earlier.
  const placed: PlacedHand[] = [
    { category: "education", placedAt: 1 },
    { category: "education", placedAt: 2 },
    { category: "health", placedAt: 3 },
    { category: "health", placedAt: 10 },
    { category: "animals", placedAt: 4 },
  ];
  assert.equal(deriveArchetype(placed), "educator");
});

test("input order doesn't matter, only placedAt", () => {
  const placed: PlacedHand[] = [
    { category: "health", placedAt: 5 },
    { category: "education", placedAt: 2 },
    { category: "health", placedAt: 1 },
    { category: "education", placedAt: 3 },
  ];
  assert.equal(deriveArchetype(placed), "healer");
});
