import { test } from "node:test";
import assert from "node:assert/strict";
import { emptyAllocation, addCoin } from "./allocation.ts";
import { formatImpact, greatCircle, MUNICH, planFlow } from "./flow.ts";
import { buildReview } from "./review.ts";
import type { GlobeData } from "./types.ts";

const org = (id: string, lat: number, lng: number, adminSharePct: number) => ({
  id,
  name: id.toUpperCase(),
  websiteUrl: "https://example.org",
  headquarters: { city: "X", country: "Y", lat, lng },
  adminSharePct,
  adminShareSource: "https://example.org/report",
});
const project = (id: string, organizationId: string, lat: number, lng: number, unit = { amountEur: 25, label: "school desk" }) => ({
  id,
  organizationId,
  title: `Project ${id}`,
  country: "Z",
  lat,
  lng,
  category: "education" as const,
  impactUnit: { ...unit, source: "https://example.org/unit" },
  source: "https://example.org/p",
});

const data: GlobeData = {
  organizations: [org("bonn", 50.7, 7.1, 8), org("munich", 48.14, 11.57, 10)],
  projects: [
    project("malawi", "bonn", -16, 34.8),
    project("kenya", "bonn", -3, 38.5, { amountEur: 10, label: "metre of fence" }),
    project("peru", "munich", -13.5, -72),
    project("borneo", "munich", -1.7, 113.4),
  ],
};

function plan(coins: [kind: "project" | "organization", id: string, eur: 5 | 10 | 20][]) {
  let allocation = emptyAllocation();
  for (const [kind, id, eur] of coins) allocation = addCoin(allocation, { kind, id }, eur, 1000).allocation;
  return planFlow(buildReview(allocation, data), data);
}

test("great circle runs from start to end along the surface", () => {
  const pts = greatCircle({ lat: 0, lng: 0 }, { lat: 0, lng: 90 });
  assert.deepEqual(pts[0], { lat: 0, lng: 0 });
  const last = pts.at(-1);
  assert.ok(last && Math.abs(last.lng - 90) < 1e-9 && Math.abs(last.lat) < 1e-9);
  assert.ok(pts.length >= 8);
  assert.ok(pts.every((p) => Math.abs(p.lat) < 1e-9), "the equator stays on the equator");
});

test("donations through one headquarters share one river from Munich, then branch", () => {
  const { legs } = plan([["project", "malawi", 20], ["project", "kenya", 10]]);
  const toHq = legs.filter((l) => l.stage === "toHeadquarters");
  const toProject = legs.filter((l) => l.stage === "toProject");
  assert.equal(toHq.length, 1);
  assert.equal(toHq[0]?.amountEur, 30);
  assert.deepEqual(toHq[0]?.from, MUNICH);
  assert.equal(toProject.length, 2);
  for (const leg of toProject) assert.ok(leg.widthPx < (toHq[0]?.widthPx ?? 0), "the branch is narrower");
});

test("the branch after the headquarters carries only the project share", () => {
  const { legs } = plan([["project", "malawi", 20]]);
  const branch = legs.find((l) => l.stage === "toProject");
  assert.equal(branch?.amountEur, 18.4); // €20 minus 8% admin
});

test("a headquarters in Munich itself has no first river; its admin chip still shows", () => {
  const { legs, chips } = plan([["project", "peru", 10]]);
  assert.equal(legs.filter((l) => l.stage === "toHeadquarters").length, 0);
  assert.equal(chips.length, 1);
  assert.deepEqual([chips[0]?.adminEur, chips[0]?.adminSharePct], [1, 10]);
});

test("one admin chip per organization with the summed admin share", () => {
  const { chips } = plan([["project", "malawi", 20], ["project", "kenya", 10]]);
  assert.equal(chips.length, 1);
  assert.equal(chips[0]?.adminEur, 2.4); // 1.60 + 0.80
});

test("an organization donation stops at the headquarters and lands there", () => {
  const { legs, landings } = plan([["organization", "bonn", 20]]);
  assert.deepEqual(legs.map((l) => l.stage), ["toHeadquarters"]);
  assert.deepEqual(landings, [{ kind: "organization", id: "bonn" }]);
});

test("project donations land on their pins", () => {
  const { landings } = plan([["project", "malawi", 20], ["project", "kenya", 10]]);
  assert.deepEqual(landings, [
    { kind: "project", id: "malawi" },
    { kind: "project", id: "kenya" },
  ]);
});

test("the receipt has one row per donation with its split and impact units", () => {
  const { receipt } = plan([["project", "malawi", 20], ["organization", "bonn", 10]]);
  assert.equal(receipt.rows.length, 2);
  const [projectRow, orgRow] = receipt.rows;
  assert.equal(projectRow?.organizationName, "BONN");
  assert.deepEqual([projectRow?.adminEur, projectRow?.projectEur], [1.6, 18.4]);
  assert.equal(projectRow?.impact, "≈ 0.74 × school desk");
  assert.equal(orgRow?.impact, null);
  assert.equal(orgRow?.projectCount, 2);
  assert.deepEqual(receipt.total, { amountEur: 30, adminEur: 2.4, projectEur: 27.6 });
});

test("impact units read cleanly at every size", () => {
  assert.equal(formatImpact(36.8, 2, "tree"), "≈ 18 × tree");
  assert.equal(formatImpact(18.4, 10, "metre of fence"), "≈ 1.8 × metre of fence");
  assert.equal(formatImpact(18.4, 25, "school desk"), "≈ 0.74 × school desk");
  assert.equal(formatImpact(4.6, 9999, "budget"), "< 0.01 × budget");
});

test("close destinations are framed in one view", () => {
  const { camera } = plan([["project", "malawi", 20], ["project", "kenya", 10]]);
  assert.equal(camera.kind, "fit");
});

test("destinations on opposite sides of the world make the camera pan", () => {
  const { camera } = plan([["project", "peru", 10], ["project", "borneo", 10]]);
  assert.equal(camera.kind, "pan");
});
