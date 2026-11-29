import { test } from "node:test";
import assert from "node:assert/strict";
import { BUILDINGS_PER_INTRO, deriveArchetype } from "./archetype.ts";
import { CATEGORIES, type Category, type PlacedBuilding } from "./types.ts";

/** Buildings placed one after another, in the given order, all on the same spot. */
function buildings(...categories: Category[]): PlacedBuilding[] {
  return categories.map((category, i) => ({ category, lat: 48, lng: 11, placedAt: i }));
}

test("the intro hands out exactly 5 buildings", () => {
  assert.equal(BUILDINGS_PER_INTRO, 5);
});

test("the category built most maps to its archetype", () => {
  const cases: [Category, string][] = [
    ["education", "educator"],
    ["environment", "guardian"],
    ["animals", "protector"],
    ["health", "healer"],
    ["community", "neighbor"],
    ["emergency", "first-responder"],
  ];
  for (const [category, archetype] of cases) {
    // Two buildings of the type, the other three one each of different types.
    const others = CATEGORIES.filter((c) => c !== category).slice(0, 3);
    assert.equal(deriveArchetype(buildings(...others, category, category)), archetype, category);
  }
});

test("a clear majority wins", () => {
  assert.equal(deriveArchetype(buildings("animals", "education", "animals", "animals", "health")), "protector");
  assert.equal(deriveArchetype(buildings("emergency", "emergency", "emergency", "health", "health")), "first-responder");
});

test("five different buildings make the World Hugger", () => {
  assert.equal(deriveArchetype(buildings("education", "environment", "animals", "health", "community")), "all-rounder");
  assert.equal(deriveArchetype([]), "all-rounder");
});

test("a tie goes to the category whose first building was placed earlier", () => {
  assert.equal(deriveArchetype(buildings("health", "education", "education", "health", "animals")), "healer");
  assert.equal(deriveArchetype(buildings("community", "environment", "environment", "community", "emergency")), "neighbor");
});

test("only buildings still placed count for the tie-break", () => {
  // Health's early building (t=0) was removed and placed again at t=10, so education's t=1 is earlier.
  const placed: PlacedBuilding[] = [
    { category: "education", lat: 0, lng: 0, placedAt: 1 },
    { category: "education", lat: 0, lng: 0, placedAt: 2 },
    { category: "health", lat: 0, lng: 0, placedAt: 3 },
    { category: "health", lat: 0, lng: 0, placedAt: 10 },
    { category: "animals", lat: 0, lng: 0, placedAt: 4 },
  ];
  assert.equal(deriveArchetype(placed), "educator");
});

test("where a building stands never changes the archetype", () => {
  const here = buildings("health", "health", "education", "education", "animals");
  const elsewhere = here.map((b, i) => ({ ...b, lat: -60 + i * 30, lng: 170 - i * 80 }));
  assert.equal(deriveArchetype(here), deriveArchetype(elsewhere));
});

test("old profiles without a place still derive an archetype", () => {
  assert.equal(deriveArchetype([{ category: "animals", placedAt: 1 }, { category: "animals", placedAt: 2 }]), "protector");
});
