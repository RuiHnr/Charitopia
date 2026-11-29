import { test } from "node:test";
import assert from "node:assert/strict";
import { emptyAllocation, addCoin } from "./allocation.ts";
import { FOLLOW_MAX_ALTITUDE, followView, formatImpact, greatCircle, MUNICH, planFlow, pointAlong, riverAt, riverCourse, riverShape, stepView } from "./flow.ts";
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

function plan(coins: [kind: "project" | "organization", id: string, eur: 5 | 10 | 20][], origin?: { lat: number; lng: number }) {
  let allocation = emptyAllocation();
  for (const [kind, id, eur] of coins) allocation = addCoin(allocation, { kind, id }, eur, 1000).allocation;
  return planFlow(buildReview(allocation, data), data, origin);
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
  for (const leg of toProject) assert.equal(leg.widthPx, toHq[0]?.widthPx, "every river is equally wide");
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

test("the camera follows the middle of the river heads", () => {
  const view = followView([{ lat: 10, lng: 0 }, { lat: 10, lng: 20 }]);
  assert.ok(Math.abs(view.lat - 10) < 1 && Math.abs(view.lng - 10) < 1e-6, `centre ${view.lat},${view.lng}`);
});

test("it zooms out as the heads spread, but never past the cap", () => {
  const close = followView([{ lat: 50, lng: 7 }, { lat: 48, lng: 11 }]);
  const wide = followView([{ lat: 50, lng: 7 }, { lat: -2, lng: 35 }]);
  const world = followView([{ lat: -13.5, lng: -72 }, { lat: -1.7, lng: 113 }, { lat: 50, lng: 7 }]);
  assert.ok(wide.altitude > close.altitude);
  assert.ok(world.altitude <= FOLLOW_MAX_ALTITUDE && wide.altitude <= FOLLOW_MAX_ALTITUDE);
});

test("the camera glides towards its target, the short way round the date line", () => {
  const next = stepView({ lat: 0, lng: 170, altitude: 2 }, { lat: 0, lng: -170, altitude: 2 }, 0.5);
  assert.ok(Math.abs(Math.abs(next.lng) - 180) < 1e-6, `went the long way: ${next.lng}`);
  const done = stepView({ lat: 10, lng: 10, altitude: 1.5 }, { lat: 20, lng: 30, altitude: 2 }, 1);
  assert.deepEqual(done, { lat: 20, lng: 30, altitude: 2 });
});

test("a point part-way along a river course", () => {
  const pts = [{ lat: 0, lng: 0 }, { lat: 0, lng: 1 }, { lat: 0, lng: 2 }];
  assert.deepEqual(pointAlong(pts, 0), { lat: 0, lng: 0 });
  assert.deepEqual(pointAlong(pts, 1), { lat: 0, lng: 2 });
  assert.deepEqual(pointAlong(pts, 0.5), { lat: 0, lng: 1 });
});

/** Angular distance of a point from the great circle through a and b (both on the equator here). */
const offEquator = (p: { lat: number }) => Math.abs(p.lat);

test("a river course starts and ends exactly at its places", () => {
  const from = { lat: 0, lng: 0 };
  const to = { lat: 0, lng: 60 };
  const pts = riverCourse(from, to, "leg-a");
  assert.deepEqual(pts[0], from);
  assert.deepEqual(pts.at(-1), to);
});

test("a river course meanders gently: off the straight path, but never far", () => {
  const pts = riverCourse({ lat: 0, lng: 0 }, { lat: 0, lng: 60 }, "leg-a");
  const max = Math.max(...pts.map(offEquator));
  assert.ok(max > 0.5, `should curve, max offset ${max}°`);
  assert.ok(max <= 60 * 0.08 + 1e-9, `should stay close, max offset ${max}°`);
  // Smooth: neighbouring points never jump sideways.
  for (let i = 1; i < pts.length; i++) assert.ok(Math.abs((pts[i]?.lat ?? 0) - (pts[i - 1]?.lat ?? 0)) < 1.5);
});

test("each river has its own, but repeatable, course", () => {
  const a1 = riverCourse({ lat: 0, lng: 0 }, { lat: 0, lng: 60 }, "leg-a");
  const a2 = riverCourse({ lat: 0, lng: 0 }, { lat: 0, lng: 60 }, "leg-a");
  const b = riverCourse({ lat: 0, lng: 0 }, { lat: 0, lng: 60 }, "leg-b");
  assert.deepEqual(a1, a2);
  assert.notDeepEqual(a1, b);
});

test("planned river legs follow meandering courses", () => {
  const { legs } = plan([["project", "malawi", 20]]);
  for (const leg of legs) {
    assert.deepEqual(leg.points[0], leg.from);
    assert.deepEqual(leg.points.at(-1), leg.to);
  }
});

test("a river course is irregular like nature, not one even wave", () => {
  for (const seed of ["leg-a", "leg-b", "leg-c", "leg-d"]) {
    const off = riverCourse({ lat: 0, lng: 0 }, { lat: 0, lng: 60 }, seed).map((p) => p.lat);
    // Bends = local extrema of the sideways offset.
    const bends: number[] = [];
    for (let i = 1; i < off.length - 1; i++) {
      const [a, b, c] = [off[i - 1] ?? 0, off[i] ?? 0, off[i + 1] ?? 0];
      if ((b > a && b > c) || (b < a && b < c)) bends.push(Math.abs(b));
    }
    // Calm like slow water: a few bends, not a squiggle, but never a single even wave.
    assert.ok(bends.length >= 3, `${seed}: should bend several times, got ${bends.length}`);
    // And they differ in size: big sweeps with small wiggles in between.
    assert.ok(Math.max(...bends) > 3 * Math.min(...bends), `${seed}: bends should vary in size`);
  }
});

/** Turning angle in degrees between consecutive segments, measured in the flat lat/lng plane. */
function maxTurn(pts: { lat: number; lng: number }[]): number {
  let max = 0;
  for (let i = 2; i < pts.length; i++) {
    const [a, b, c] = [pts[i - 2], pts[i - 1], pts[i]];
    if (!a || !b || !c) continue;
    const d1 = Math.atan2(b.lat - a.lat, b.lng - a.lng);
    const d2 = Math.atan2(c.lat - b.lat, c.lng - b.lng);
    let turn = Math.abs(d2 - d1) * (180 / Math.PI);
    if (turn > 180) turn = 360 - turn;
    max = Math.max(max, turn);
  }
  return max;
}

test("a river course is a smooth spline: no hard edges or abrupt turns", () => {
  for (const seed of ["leg-a", "leg-b", "leg-c"]) {
    const pts = riverCourse({ lat: 0, lng: 0 }, { lat: 0, lng: 60 }, seed);
    assert.ok(maxTurn(pts) < 12, `${seed}: sharpest turn ${maxTurn(pts).toFixed(1)}°`);
  }
});

test("a river keeps flowing: its course drifts slowly over time, ends fixed", () => {
  const shape = riverShape({ lat: 0, lng: 0 }, { lat: 0, lng: 60 }, "leg-a");
  const now = riverAt(shape, 0);
  const soon = riverAt(shape, 0.05);
  const later = riverAt(shape, 20);
  const moved = (x: typeof now, y: typeof now) => Math.max(...x.map((p, i) => Math.abs(p.lat - (y[i]?.lat ?? 0))));
  assert.ok(moved(now, later) > 0.1, "it moves over time");
  assert.ok(moved(now, soon) < 0.05, "but calmly: almost nothing within a frame or two");
  for (const pts of [now, later]) {
    assert.deepEqual(pts[0], { lat: 0, lng: 0 });
    assert.deepEqual(pts.at(-1), { lat: 0, lng: 60 });
    assert.ok(Math.max(...pts.map((p) => Math.abs(p.lat))) <= 60 * 0.08 + 1e-9, "never wider than allowed");
    assert.ok(maxTurn(pts) < 12, "and stays smooth while it moves");
  }
});

test("the same river at the same moment is drawn the same way", () => {
  const a = riverShape({ lat: 0, lng: 0 }, { lat: 0, lng: 60 }, "leg-a");
  const b = riverShape({ lat: 0, lng: 0 }, { lat: 0, lng: 60 }, "leg-a");
  assert.deepEqual(riverAt(a, 7.5), riverAt(b, 7.5));
});

// Donor origin (ADR 0006): the first river starts wherever the donor is.
test("without an origin the flight starts in Munich, and the plan says so", () => {
  const flow = plan([["project", "malawi", 20]]);
  assert.deepEqual(flow.origin, MUNICH);
  assert.deepEqual(flow.legs.find((l) => l.stage === "toHeadquarters")?.from, MUNICH);
});

test("with a live origin every first river starts there instead", () => {
  const lisbon = { lat: 38.72, lng: -9.14 };
  const flow = plan([["project", "malawi", 20], ["project", "peru", 10]], lisbon);
  assert.deepEqual(flow.origin, lisbon);
  const toHq = flow.legs.filter((l) => l.stage === "toHeadquarters");
  // From Lisbon, the Munich headquarters is no longer "already there": it gets a river too.
  assert.equal(toHq.length, 2);
  for (const leg of toHq) {
    assert.deepEqual(leg.from, lisbon);
    assert.deepEqual(leg.points[0], lisbon, "the drawn river starts at the origin");
  }
});

test("a headquarters at the live origin has no first river", () => {
  const flow = plan([["project", "malawi", 20]], { lat: 50.7, lng: 7.1 });
  assert.equal(flow.legs.filter((l) => l.stage === "toHeadquarters").length, 0);
  assert.equal(flow.chips.length, 1);
});

test("an organization donation sends an aura from its headquarters over its own projects, nearest first", () => {
  const { auras } = plan([["organization", "bonn", 20]]);
  assert.equal(auras.length, 1);
  assert.deepEqual(auras[0]?.at, { lat: 50.7, lng: 7.1 });
  // Kenya is closer to Bonn than Malawi; Munich's projects never pulse.
  assert.deepEqual(auras[0]?.pins.map((p) => p.projectId), ["kenya", "malawi"]);
});

test("only organization donations send an aura, one per organization", () => {
  assert.deepEqual(plan([["project", "malawi", 20]]).auras, []);
  const { auras } = plan([["organization", "bonn", 10], ["project", "peru", 5], ["organization", "munich", 5], ["organization", "bonn", 5]]);
  assert.deepEqual(auras.map((a) => a.organizationId), ["bonn", "munich"]);
});
