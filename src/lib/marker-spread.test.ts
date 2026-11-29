import { test } from "node:test";
import assert from "node:assert/strict";
import { placeData, spreadMarkers, spreadView, type SpreadView } from "./marker-spread.ts";
import type { GlobeData } from "./types.ts";

// The real globe's overview from Munich on a 900px-tall laptop view (ADR 0005): centred 18° south.
const OVERVIEW: SpreadView = { lat: 30, lng: 11.6, altitude: 2.5, heightPx: 900 };

/**
 * Where a point lands on screen, in pixels from the view centre: a pinhole camera with globe.gl's
 * 50° field of view, `altitude` globe radii above the surface, looking at the view's centre.
 */
function screenPx(p: { lat: number; lng: number }, view: SpreadView): [number, number] {
  const r = Math.PI / 180;
  const vec = (lat: number, lng: number) => [Math.cos(lat * r) * Math.cos(lng * r), Math.cos(lat * r) * Math.sin(lng * r), Math.sin(lat * r)];
  const dot = (a: number[], b: number[]) => a.reduce((s, x, i) => s + x * (b[i] ?? 0), 0);
  const c = vec(view.lat, view.lng);
  const east = [-Math.sin(view.lng * r), Math.cos(view.lng * r), 0];
  const north = [-Math.sin(view.lat * r) * Math.cos(view.lng * r), -Math.sin(view.lat * r) * Math.sin(view.lng * r), Math.cos(view.lat * r)];
  const v = vec(p.lat, p.lng);
  const focal = view.heightPx / 2 / Math.tan(25 * r);
  const depth = 1 + view.altitude - dot(v, c);
  return [(focal * dot(v, east)) / depth, (focal * dot(v, north)) / depth];
}

function gapPx(a: { lat: number; lng: number }, b: { lat: number; lng: number }, view: SpreadView): number {
  const [ax, ay] = screenPx(a, view);
  const [bx, by] = screenPx(b, view);
  return Math.hypot(ax - bx, ay - by);
}

test("markers far apart keep their true locations", () => {
  const shown = spreadMarkers(
    [
      { key: "project:munich", lat: 48.1, lng: 11.6, sizePx: 28 },
      { key: "project:nairobi", lat: -1.3, lng: 36.8, sizePx: 28 },
    ],
    OVERVIEW,
  );
  assert.deepEqual(shown.get("project:munich"), { lat: 48.1, lng: 11.6 });
  assert.deepEqual(shown.get("project:nairobi"), { lat: -1.3, lng: 36.8 });
});

test("two markers on the same spot are pushed apart until they no longer overlap, each only half the way", () => {
  const home = { lat: 30, lng: 11.6 };
  const shown = spreadMarkers(
    [
      { key: "project:a", ...home, sizePx: 28 },
      { key: "project:b", ...home, sizePx: 28 },
    ],
    OVERVIEW,
  );
  const a = shown.get("project:a")!;
  const b = shown.get("project:b")!;
  assert.ok(gapPx(a, b, OVERVIEW) >= 28 - 0.5, "the discs no longer overlap");
  // 28px of discs plus a small gap, split between the two: no marker drifts further than that.
  assert.ok(gapPx(a, home, OVERVIEW) <= 20);
  assert.ok(gapPx(b, home, OVERVIEW) <= 20);
});

// East Africa from the Munich overview: 40–55° off the view centre, where the globe squeezes the map.
// These are real project spots that overlapped before (Mozambique, Malawi, Kenya, Uganda, Tanzania).
const EAST_AFRICA = [
  { key: "project:mozambique", lat: -18.25, lng: 35, sizePx: 28 },
  { key: "project:malawi", lat: -13.5, lng: 34, sizePx: 46 },
  { key: "project:kenya", lat: 1, lng: 38, sizePx: 28 },
  { key: "project:uganda", lat: 2.83, lng: 34.15, sizePx: 28 },
  { key: "project:tanzania", lat: -6.4, lng: 35.7, sizePx: 28 },
  { key: "organization:o1", lat: 1, lng: 38, sizePx: 12 },
];

test("an off-centre crowd ends with no two markers overlapping on screen, none drifting far", () => {
  const shown = spreadMarkers(EAST_AFRICA, OVERVIEW);
  // About one big pin's width: a pin stays next to its true spot, not across the region.
  for (const m of EAST_AFRICA) assert.ok(gapPx(shown.get(m.key)!, m, OVERVIEW) <= 50, `${m.key} drifted too far`);
  EAST_AFRICA.forEach((a, i) => {
    for (const b of EAST_AFRICA.slice(i + 1)) {
      const gap = gapPx(shown.get(a.key)!, shown.get(b.key)!, OVERVIEW);
      assert.ok(gap >= (a.sizePx + b.sizePx) / 2 - 0.5, `${a.key} and ${b.key} overlap (${gap.toFixed(1)}px apart)`);
    }
  });
});

test("the order the markers come in doesn't change where they are shown", () => {
  const forwards = spreadMarkers(EAST_AFRICA, OVERVIEW);
  const backwards = spreadMarkers([...EAST_AFRICA].reverse(), OVERVIEW);
  assert.deepEqual(backwards, forwards);
});

test("without a spread view (no size to lay out for yet), every marker sits at its true location", () => {
  const shown = spreadMarkers(EAST_AFRICA, null);
  for (const m of EAST_AFRICA) assert.deepEqual(shown.get(m.key), { lat: m.lat, lng: m.lng });
});

test("markers on the far side of the globe are left where they are", () => {
  const hidden = [
    { key: "project:fiji-a", lat: -17.8, lng: 178, sizePx: 28 },
    { key: "project:fiji-b", lat: -17.8, lng: 178, sizePx: 28 },
  ];
  const shown = spreadMarkers(hidden, OVERVIEW);
  for (const m of hidden) assert.deepEqual(shown.get(m.key), { lat: m.lat, lng: m.lng });
});

test("markers either side of the 180° meridian are spread when the view faces them", () => {
  const pacific: SpreadView = { lat: -20, lng: 180, altitude: 2.5, heightPx: 900 };
  const shown = spreadMarkers(
    [
      { key: "project:fiji-west", lat: -17.8, lng: 179.9, sizePx: 28 },
      { key: "project:fiji-east", lat: -17.8, lng: -179.9, sizePx: 28 },
    ],
    pacific,
  );
  assert.ok(gapPx(shown.get("project:fiji-west")!, shown.get("project:fiji-east")!, pacific) >= 28 - 0.5);
});

test("no markers and a single marker come back unchanged", () => {
  assert.equal(spreadMarkers([], OVERVIEW).size, 0);
  assert.deepEqual(spreadMarkers([{ key: "project:solo", lat: 1, lng: 2, sizePx: 28 }], OVERVIEW).get("project:solo"), { lat: 1, lng: 2 });
});

// Real spots that stayed stacked at project-focus zoom: 38 km apart in Saxony, and two projects on
// the very same spot at the Baltic coast.
const GERMANY = [
  { key: "project:sos-democracy", lat: 50.88029, lng: 12.08187, sizePx: 28 },
  { key: "project:primaklima-trees", lat: 50.5583269, lng: 12.293307, sizePx: 36 },
  { key: "project:tierschutz-a", lat: 54.647262, lng: 10.0105701, sizePx: 28 },
  { key: "project:tierschutz-b", lat: 54.6472464, lng: 10.0105019, sizePx: 28 },
];

test("zoomed in to a project, close neighbours are still pushed apart, only as far as they must", () => {
  const camera = { lat: 51.5, lng: 11, altitude: 1.2 };
  const view = spreadView(camera, 900);
  assert.ok(view, "the spread stays on when zoomed in");
  const shown = spreadMarkers(GERMANY, view);
  // Measured with the real camera, not the snapped one the spread uses.
  const real: SpreadView = { ...camera, heightPx: 900 };
  for (const [a, b] of [[0, 1], [2, 3]] as const) {
    const ma = GERMANY[a]!;
    const mb = GERMANY[b]!;
    const gap = gapPx(shown.get(ma.key)!, shown.get(mb.key)!, real);
    assert.ok(gap >= (ma.sizePx + mb.sizePx) / 2 - 1, `${ma.key} and ${mb.key} overlap (${gap.toFixed(1)}px apart)`);
    assert.ok(gap <= (ma.sizePx + mb.sizePx) / 2 + 20, `${ma.key} and ${mb.key} pushed much further than needed`);
  }
});

test("zoomed in to a project, markers that don't overlap keep their true locations", () => {
  const shown = spreadMarkers(
    [
      { key: "project:munich", lat: 48.1, lng: 11.6, sizePx: 28 },
      { key: "project:saxony", lat: 50.88, lng: 12.08, sizePx: 28 },
    ],
    spreadView({ lat: 49.5, lng: 11.8, altitude: 1.2 }, 900),
  );
  assert.deepEqual(shown.get("project:munich"), { lat: 48.1, lng: 11.6 });
  assert.deepEqual(shown.get("project:saxony"), { lat: 50.88, lng: 12.08 });
});

test("the spread view only changes when the camera crosses a zoom step or a stretch of rotation", () => {
  const here = spreadView({ lat: 30, lng: 11.6, altitude: 2.2 }, 900);
  assert.deepEqual(spreadView({ lat: 29.5, lng: 12.5, altitude: 2.3 }, 900), here, "a small turn and zoom inside one step");
  assert.notDeepEqual(spreadView({ lat: 30, lng: 11.6, altitude: 3.2 }, 900), here, "zoomed out a step");
  assert.notDeepEqual(spreadView({ lat: 30, lng: 60, altitude: 2.2 }, 900), here, "turned to Asia");
});

test("the flight gets the shown positions of projects and headquarters, the rest stays as it is", () => {
  const data = {
    organizations: [{ id: "o1", name: "Org", headquarters: { city: "Bonn", country: "DE", lat: 50.7, lng: 7.1 } }],
    projects: [
      { id: "p1", title: "Moved", lat: 51.0, lng: 10.0 },
      { id: "p2", title: "Unspread", lat: -1.3, lng: 36.8 },
    ],
  } as unknown as GlobeData;
  const placed = placeData(
    data,
    new Map([
      ["project:p1", { lat: 51.5, lng: 10.5 }],
      ["organization:o1", { lat: 50.2, lng: 6.8 }],
    ]),
  );
  assert.deepEqual(
    placed.projects.map((p) => [p.id, p.title, p.lat, p.lng]),
    [["p1", "Moved", 51.5, 10.5], ["p2", "Unspread", -1.3, 36.8]],
  );
  assert.deepEqual(placed.organizations[0]?.headquarters, { city: "Bonn", country: "DE", lat: 50.2, lng: 6.8 });
});
