import { test } from "node:test";
import assert from "node:assert/strict";
import { globeDataSchema } from "../globe-data.ts";
import { demoCandidates, seedData } from "./seed-data.ts";
import { CATEGORIES } from "../types.ts";
import { readFileSync } from "node:fs";
import evidence from "../../../data/demo/evidence.json" with { type: "json" };

test("demo seed has 6–8 real organizations, 18 projects, and every category", () => {
  const parsed = globeDataSchema.parse(seedData);

  assert.ok(parsed.organizations.length >= 6 && parsed.organizations.length <= 8);
  assert.equal(parsed.projects.length, 18);
  for (const category of CATEGORIES) {
    assert.ok(parsed.projects.filter((project) => project.category === category).length >= 2, category);
  }
  assert.equal(new Set(parsed.projects.map((project) => project.id)).size, 18);
  assert.ok(!JSON.stringify(parsed).includes("example.org"));
  // Europe and Africa fit together in the demo's opening hemisphere.
  assert.ok(parsed.projects.every((project) => project.lng >= -20 && project.lng <= 50 && project.lat >= -35 && project.lat <= 60));
});

test("every demo project has published funding totals, an impact source, and an offline photo", () => {
  const projects = demoCandidates.flatMap((candidate) => candidate.projects);
  assert.equal(evidence.projects.length, projects.length);
  for (const project of projects) {
    const snapshot = evidence.projects.find((row) => row.projectId === project.id);
    assert.ok(snapshot, project.id);
    assert.equal(snapshot.closedAt, null, project.id);
    assert.equal(snapshot.donationsProhibited, false, project.id);
    assert.ok(snapshot.goalCents > 0 && snapshot.raisedCents >= 0);
    assert.ok(snapshot.raisedCents <= snapshot.goalCents);
    assert.ok(Math.abs(100 * snapshot.raisedCents / snapshot.goalCents - snapshot.progressPct) < 1);
    assert.ok(project.goal && project.progressPct);
    assert.equal(project.progressPct.value, snapshot.progressPct);
    assert.match(project.impactUnit.source, /\/needs\/\d+\.json$/);
    assert.ok(project.photos.length >= 1);
    assert.ok(project.photos.every((photo) => photo.value.credit.length > 0));
    assert.equal(project.photos[0]?.value.localPath, snapshot.photo.localPath);
    const bytes = readFileSync(new URL(`../../../public${snapshot.photo.localPath}`, import.meta.url));
    assert.ok(bytes.length > 1000, project.id);
  }
  const burundi = seedData.projects.find((project) => project.id === "welthungerhilfe-148716");
  // The project publishes €430 for ten children for a year, rather than the general FAQ's €25 example.
  assert.equal(burundi?.impactUnit.amountEur, 43);
});

test("education pins show the funded work in Kirundo and Gera rather than headquarters", () => {
  const education = seedData.projects.filter((project) => project.category === "education");
  assert.deepEqual(education.map((project) => project.id).sort(), [
    "sos-kinderdorf-141768", "welthungerhilfe-148716",
  ]);
  const gera = education.find((project) => project.id === "sos-kinderdorf-141768");
  // GeoNames 2921232; the source's Munich headquarters geotag is not the project location.
  assert.equal(gera?.lat, 50.88029);
  assert.equal(gera?.lng, 12.08187);
  assert.equal(education.find((project) => project.id === "welthungerhilfe-148716")?.country, "Burundi");
});
