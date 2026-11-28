import { test } from "node:test";
import assert from "node:assert/strict";
import { categoryCentroids } from "./twist.ts";

const near = (a: number, b: number) => Math.abs(a - b) < 1e-6;

test("one project is its own centroid", () => {
  const c = categoryCentroids([{ category: "education", lat: -16.03, lng: 34.8 }]);
  assert.ok(c.education);
  assert.ok(near(c.education.lat, -16.03) && near(c.education.lng, 34.8));
});

test("categories without projects have no centroid", () => {
  const c = categoryCentroids([{ category: "health", lat: 10, lng: 10 }]);
  assert.equal(c.education, undefined);
  assert.ok(c.health);
});

test("centroids are per category", () => {
  const c = categoryCentroids([
    { category: "health", lat: 0, lng: 10 },
    { category: "health", lat: 0, lng: 30 },
    { category: "animals", lat: 45, lng: -90 },
  ]);
  assert.ok(c.health && near(c.health.lat, 0) && near(c.health.lng, 20));
  assert.ok(c.animals && near(c.animals.lat, 45) && near(c.animals.lng, -90));
});

test("projects on both sides of the date line average across it, not through Greenwich", () => {
  const c = categoryCentroids([
    { category: "environment", lat: 0, lng: 170 },
    { category: "environment", lat: 0, lng: -170 },
  ]);
  assert.ok(c.environment);
  assert.ok(near(Math.abs(c.environment.lng), 180), `got ${c.environment.lng}`);
});
