import { test } from "node:test";
import assert from "node:assert/strict";
import { globeDataSchema } from "../globe-data.ts";
import { demoCandidates, seedData } from "./seed-data.ts";
import { CATEGORIES } from "../types.ts";
import { readFileSync } from "node:fs";
import evidence from "../../../data/demo/evidence.json" with { type: "json" };
import expansion from "../../../data/demo/expansion-evidence.json" with { type: "json" };
import logos from "../../../data/demo/logos.json" with { type: "json" };
import { projectImages } from "../project-images.ts";
import { createHash } from "node:crypto";

test("offline candidates supply 12 organizations, 30–40 projects, and every category", () => {
  const parsed = globeDataSchema.parse(seedData);

  assert.equal(parsed.organizations.length, 12);
  assert.ok(parsed.projects.length >= 30 && parsed.projects.length <= 40);
  for (const category of CATEGORIES) {
    assert.ok(parsed.projects.filter((project) => project.category === category).length >= 2, category);
  }
  assert.equal(new Set(parsed.projects.map((project) => project.id)).size, parsed.projects.length);
  assert.equal(new Set(parsed.organizations.map((organization) => organization.id)).size, 12);
  assert.ok(!JSON.stringify(parsed).includes("example.org"));
  const hqCountries = new Set(parsed.organizations.map((o) => o.headquarters.country));
  for (const country of ["Germany", "Tanzania", "Hong Kong", "United States", "South Africa"]) assert.ok(hqCountries.has(country));
});

test("the original 18 project IDs retain their published snapshots and offline photos", () => {
  const projects = demoCandidates.flatMap((candidate) => candidate.projects);
  assert.equal(evidence.projects.length, 18);
  for (const snapshot of evidence.projects) {
    const project = projects.find((p) => p.id === snapshot.projectId);
    assert.ok(project, snapshot.projectId);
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
  const gera = education.find((project) => project.id === "sos-kinderdorf-141768");
  // GeoNames 2921232; the source's Munich headquarters geotag is not the project location.
  assert.equal(gera?.lat, 50.88029);
  assert.equal(gera?.lng, 12.08187);
  assert.equal(education.find((project) => project.id === "welthungerhilfe-148716")?.country, "Burundi");
});

test("new offline candidates retain qualified impact evidence without invented funding progress", () => {
  const projects = demoCandidates.flatMap((candidate) => candidate.projects);
  assert.equal(expansion.projects.length + evidence.projects.length, projects.length);
  for (const snapshot of expansion.projects) {
    const project = projects.find((p) => p.id === snapshot.projectId);
    assert.ok(project, snapshot.projectId);
    assert.equal(project.impactUnit.value.amountEur, snapshot.amountEur);
    assert.equal(project.impactUnit.source, snapshot.unitSource);
    assert.equal(project.progressPct, null);
    assert.equal(project.status, null);
    assert.ok(snapshot.note.length > 0);
    assert.match(project.title.value, /\((?:country|city|district)-level pin\)$/);
  }
  const chengdu = projects.find((p) => p.id === "animals-asia-china-bears");
  assert.equal(chengdu?.location.value.lat, 30.66667);
  assert.equal(chengdu?.location.value.lng, 104.06667);
  const tamDao = projects.find((p) => p.id === "animals-asia-vietnam-bears");
  assert.equal(tamDao?.location.value.lat, 21.4569);
  assert.equal(tamDao?.location.value.lng, 105.5946);
});

test("all organizations ship their sourced logo bytes with the offline candidate", () => {
  assert.equal(logos.logos.length, 12);
  for (const candidate of demoCandidates) {
    const logo = candidate.organization.logo;
    const asset = logos.logos.find((row) => row.organizationId === candidate.organization.id);
    assert.ok(logo && asset, candidate.organization.id);
    assert.equal(logo.value.localPath, asset.localPath);
    assert.equal(logo.value.url, asset.originalAsset);
    const bytes = readFileSync(new URL(`../../../public${asset.localPath}`, import.meta.url));
    assert.equal(bytes.subarray(0, 8).toString("hex"), "89504e470d0a1a0a");
    assert.equal(createHash("sha256").update(bytes).digest("hex"), asset.sha256);
    assert.deepEqual(seedData.organizations.find((o) => o.id === candidate.organization.id)?.logo, { src: asset.localPath, source: asset.sourcePage });
  }
});

test("every project has a locally cached image with a source and credit", () => {
  for (const candidate of demoCandidates) {
    for (const project of candidate.projects) {
      assert.ok(project.photos.length > 0, project.id);
      const photo = project.photos[0]!;
      assert.ok(photo.value.localPath, project.id);
      assert.ok(photo.value.credit.trim().length > 0, project.id);
      assert.match(photo.source, /^https?:\/\//);
      const bytes = readFileSync(new URL(`../../../public${photo.value.localPath}`, import.meta.url));
      assert.ok(bytes.length > 1000, project.id);
      const evidence = projectImages.find((image) => image.projectId === project.id);
      assert.ok(evidence, project.id);
      assert.equal(evidence.localPath, photo.value.localPath);
      assert.equal(evidence.source, photo.source);
      assert.equal(evidence.credit, photo.value.credit);
      assert.equal(createHash("sha256").update(bytes).digest("hex"), evidence.sha256);
    }
  }
});
