import { test } from "node:test";
import assert from "node:assert/strict";
import { buildingsLeft, nearestProject } from "./utopia-buildings.ts";
import type { Category } from "./types.ts";

const placed = (...categories: Category[]) => categories.map((category) => ({ category }));

test("an empty utopia has 5 of every type left", () => {
  assert.equal(buildingsLeft([], "education"), 5);
});

test("each building takes one off every type", () => {
  assert.equal(buildingsLeft(placed("education"), "education"), 4);
  assert.equal(buildingsLeft(placed("education"), "health"), 4);
});

test("all five can be one type", () => {
  const four = placed("education", "education", "education", "education");
  assert.equal(buildingsLeft(four, "education"), 1);
  assert.equal(buildingsLeft([...four, ...placed("education")], "education"), 0);
});

test("every type stops once 5 buildings stand", () => {
  const five = placed("education", "education", "health", "health", "animals");
  assert.equal(buildingsLeft(five, "community"), 0);
  assert.equal(buildingsLeft(five, "education"), 0);
});

test("4 standing leaves one, even for an untouched type", () => {
  assert.equal(buildingsLeft(placed("education", "education", "health", "health"), "community"), 1);
  assert.equal(buildingsLeft(placed("education", "education", "education", "health"), "education"), 1);
});

const project = (id: string, category: Category, lat: number, lng: number) => ({ id, category, lat, lng });
const projects = [
  project("school-kenya", "education", -1.3, 36.8),
  project("school-peru", "education", -12, -77),
  project("forest-brazil", "environment", -3, -60),
];

test("the twist takes a building to the nearest project of its type", () => {
  assert.equal(nearestProject({ category: "education", lat: 5, lng: 30 }, projects)?.id, "school-kenya");
  assert.equal(nearestProject({ category: "education", lat: 0, lng: -100 }, projects)?.id, "school-peru");
});

test("a project of another type never wins, however close", () => {
  assert.equal(nearestProject({ category: "education", lat: -3, lng: -60 }, projects)?.id, "school-peru");
});

test("nearest goes the short way round the date line", () => {
  const pacific = [project("fiji", "health", -17, 178), project("hawaii", "health", 20, -157)];
  assert.equal(nearestProject({ category: "health", lat: -15, lng: -179 }, pacific)?.id, "fiji");
});

test("a type without projects has no target", () => {
  assert.equal(nearestProject({ category: "animals", lat: 0, lng: 0 }, projects), null);
});
