import { test } from "node:test";
import assert from "node:assert/strict";
import { ARCHETYPE_COPY, BUILDINGS, INTRO_CENTER, introAltitude, OVERVIEW, placementAnnouncement } from "./utopia-content.ts";
import { MUNICH } from "../lib/flow.ts";
import { ARCHETYPES, CATEGORIES } from "../lib/types.ts";

const near = (a: number, b: number, eps = 1e-9) => Math.abs(a - b) < eps;

test("utopia camera: a 1000×1000 screen fits the globe between header and building tray (worked example)", () => {
  // By hand: radius = max(80, min(1000/2 - 128, 1000 * 0.6)) = 372px, so the edge sits at
  // 372/500 of the half-height. With tan 25° ≈ 0.4663077, tan θ = 0.744 * 0.4663077 ≈ 0.3469329.
  // sin θ = 1/(1+alt) ⇔ alt = 1/sin θ - 1 = √(1 + 1/tan²θ) - 1 ≈ √9.30830 - 1 ≈ 2.0509408.
  assert.ok(near(introAltitude(1000, 1000), 2.0509408, 1e-6), `got ${introAltitude(1000, 1000)}`);
});

test("utopia camera: on a narrow phone the globe is sized by the width, not the height", () => {
  // 400×900: min(450 - 128, 400 * 0.6) = 240px; tan θ = 240/450 * tan 25°.
  const tanTheta = (240 / 450) * 0.4663076581549986;
  const expected = Math.sqrt(1 + 1 / (tanTheta * tanTheta)) - 1;
  assert.ok(near(introAltitude(400, 900), expected), `got ${introAltitude(400, 900)}`);
});

test("utopia camera: a taller screen at the same width uses a lower altitude, so the globe looks bigger", () => {
  const heights = [600, 700, 800, 900, 1080];
  const altitudes = heights.map((h) => introAltitude(2000, h));
  for (let i = 1; i < altitudes.length; i++) {
    assert.ok(altitudes[i]! < altitudes[i - 1]!, `h=${heights[i]}: ${altitudes[i]} vs ${altitudes[i - 1]}`);
  }
});

test("utopia camera: tiny screens clamp the globe radius to 80px instead of shrinking it away", () => {
  // 100×200: min(100 - 128, 60) is negative, so the radius is clamped to 80px: tan θ = 80/100 * tan 25°.
  const tanTheta = (80 / 100) * 0.4663076581549986;
  const expected = Math.sqrt(1 + 1 / (tanTheta * tanTheta)) - 1;
  assert.ok(near(introAltitude(100, 200), expected), `got ${introAltitude(100, 200)}`);
  // A too-narrow screen hits the same floor through the width term (100 * 0.6 = 60px < 80px).
  const tanNarrow = (80 / 1000) * 0.4663076581549986;
  assert.ok(near(introAltitude(100, 2000), Math.sqrt(1 + 1 / (tanNarrow * tanNarrow)) - 1));
});

test("utopia camera: the altitude is positive and finite for every realistic screen size", () => {
  for (const w of [240, 320, 375, 768, 1280, 1920, 3840]) {
    for (const h of [200, 480, 667, 900, 1080, 2160]) {
      const alt = introAltitude(w, h);
      assert.ok(Number.isFinite(alt) && alt > 0, `${w}×${h}: ${alt}`);
    }
  }
});

test("utopia has exactly one building per category", () => {
  assert.equal(BUILDINGS.length, CATEGORIES.length);
  assert.deepEqual([...BUILDINGS.map((b) => b.category)].sort(), [...CATEGORIES].sort());
});

test("every archetype has a result card with copy", () => {
  assert.deepEqual(Object.keys(ARCHETYPE_COPY).sort(), [...ARCHETYPES].sort());
  for (const id of ARCHETYPES) {
    assert.ok(ARCHETYPE_COPY[id].name.trim().length > 0, `${id} has no name`);
    assert.ok(ARCHETYPE_COPY[id].description.trim().length > 0, `${id} has no description`);
  }
});

test("archetype names are unique, so no two results read the same", () => {
  const names = ARCHETYPES.map((id) => ARCHETYPE_COPY[id].name);
  assert.equal(new Set(names).size, names.length);
});

// Great-circle angle in degrees, so "near Munich" means the same everywhere on the globe.
const angleDeg = (a: { lat: number; lng: number }, b: { lat: number; lng: number }) => {
  const r = Math.PI / 180;
  const cos = Math.sin(a.lat * r) * Math.sin(b.lat * r) + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.cos((a.lng - b.lng) * r);
  return Math.acos(Math.min(1, cos)) / r;
};

test("the real globe starts on Munich's meridian with Munich just above the center (ADR 0005)", () => {
  assert.equal(OVERVIEW.lng, MUNICH.lng);
  assert.ok(OVERVIEW.lat < MUNICH.lat, "pulled south so Africa stays in view");
  assert.ok(angleDeg(OVERVIEW, MUNICH) <= 20, "Munich stays well inside the screen");
});

test("the intro camera looks at Europe near Munich", () => {
  assert.ok(angleDeg(INTRO_CENTER, MUNICH) <= 10);
});

test("Munich is the flight origin at 48.137° N, 11.575° E", () => {
  assert.deepEqual(MUNICH, { lat: 48.137, lng: 11.575 });
});

test("placement announcement: names the building and counts the places still to build", () => {
  assert.equal(placementAnnouncement("School", 1), "School placed. 4 of 5 left.");
  assert.equal(placementAnnouncement("Forest", 4), "Forest placed. 1 of 5 left.");
});

test("placement announcement: after the fifth, it points to the archetype instead of a count", () => {
  assert.equal(placementAnnouncement("Hospital", 5), "Hospital placed. All 5 placed: see who you are.");
});
