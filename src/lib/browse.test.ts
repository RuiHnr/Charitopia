import { test } from "node:test";
import assert from "node:assert/strict";
import { browse, chooseFilter, filterByCategories, sortGlobeData, type FilterState } from "./browse.ts";
import { MUNICH } from "./flow.ts";
import { toProjectTiles } from "./project-row.ts";
import type { Category, GlobeData, Organization, ProfileBuilding, Project } from "./types.ts";

const organization = (id: string, name: string, adminSharePct: number): Organization => ({
  id,
  name,
  websiteUrl: `https://example.org/${id}`,
  headquarters: { city: "Berlin", country: "Germany", lat: 52.52, lng: 13.405 },
  adminSharePct,
  adminShareSource: `https://example.org/${id}/report`,
});

const project = (id: string, organizationId: string, category: Category, title = id): Project => ({
  id,
  organizationId,
  title,
  country: "Malawi",
  lat: 0,
  lng: 0,
  category,
  impactUnit: { amountEur: 5, label: "meal", source: "https://example.org/meal" },
  source: "https://example.org/project",
});

const hands = (...categories: Category[]): ProfileBuilding[] => categories.map((category, i) => ({ category, placedAt: i }));

// Featured order: health (3 projects), education (2), animals (1).
const data: GlobeData = {
  organizations: [organization("org-school", "Schools", 12), organization("org-clinic", "Clinics", 5), organization("org-zoo", "Animals First", 9)],
  projects: [
    project("school-1", "org-school", "education", "Classrooms"),
    project("clinic-1", "org-clinic", "health", "Vaccines"),
    project("zoo-1", "org-zoo", "animals", "Bear rescue"),
    project("school-2", "org-school", "education", "Desks"),
    project("clinic-2", "org-clinic", "health", "Midwives"),
    project("clinic-3", "org-clinic", "health", "Clean water"),
  ],
};

const ids = (d: GlobeData) => ({ projects: d.projects.map((p) => p.id), organizations: d.organizations.map((o) => o.id) });

test("chosen categories drop other projects and organizations left without one", () => {
  assert.deepEqual(ids(filterByCategories(data, ["animals", "education"])), {
    projects: ["school-1", "zoo-1", "school-2"],
    organizations: ["org-school", "org-zoo"],
  });
});

test("no chosen categories keeps everything", () => {
  assert.equal(filterByCategories(data, []), data);
});

test("recommended sort follows the hands even with the filter off", () => {
  const result = browse(data, hands("animals", "animals", "education"), { recommendationOn: false, categories: [], sort: "recommended", origin: MUNICH });
  assert.deepEqual(ids(result), {
    // Everything stays (filter off), but the hands' categories come first, most hands first.
    projects: ["zoo-1", "school-1", "school-2", "clinic-1", "clinic-2", "clinic-3"],
    organizations: ["org-zoo", "org-school", "org-clinic"],
  });
});

test("recommended sort without hands is the featured order", () => {
  assert.deepEqual(ids(sortGlobeData(data, null, "recommended", MUNICH)).organizations, ["org-clinic", "org-school", "org-zoo"]);
});

test("name sort orders projects by title and organizations by name", () => {
  const result = sortGlobeData(data, null, "name", MUNICH);
  assert.deepEqual(ids(result), {
    projects: ["zoo-1", "school-1", "clinic-3", "school-2", "clinic-2", "clinic-1"],
    organizations: ["org-zoo", "org-clinic", "org-school"],
  });
});

test("admin-share sort puts the lowest share first; projects use their organization's", () => {
  const result = sortGlobeData(data, null, "admin-share", MUNICH);
  assert.deepEqual(ids(result), {
    projects: ["clinic-1", "clinic-2", "clinic-3", "zoo-1", "school-1", "school-2"],
    organizations: ["org-clinic", "org-zoo", "org-school"],
  });
});

test("the recommendation filter, the categories and the sort apply together", () => {
  const result = browse(data, hands("health", "health", "education"), { recommendationOn: true, categories: ["education"], sort: "name", origin: MUNICH });
  assert.deepEqual(ids(result), { projects: ["school-1", "school-2"], organizations: ["org-school"] });
});

test("project tiles carry their organization's name, logo, initials and project share and the funded state", () => {
  const logo = { src: "/logos/clinics.svg", source: "https://example.org/clinics" };
  const tiles = toProjectTiles({ organizations: [{ ...data.organizations[1]!, logo }], projects: data.projects.slice(0, 2) }, new Set(["clinic-1"]));
  assert.deepEqual(tiles, [
    // school-1's organization isn't in the data, so it has no tile.
    { id: "clinic-1", title: "Vaccines", organizationName: "Clinics", logo, initials: "C", country: "Malawi", category: "health", projectSharePct: 95, funded: true },
  ]);
});

// The filter popover's state transitions (ADR 0005), followed through browse() so both the Projects
// and the Organizations tab (which read the same browse() result) are checked.
const recommended: FilterState = { recommendationOn: true, categories: [] };
const shownFor = (state: FilterState) => ids(browse(data, hands("animals", "animals", "education"), { ...state, sort: "recommended", origin: MUNICH }));

test("choosing categories replaces the recommendation filter with exactly those categories", () => {
  const state = chooseFilter(chooseFilter(recommended, { kind: "category", category: "health" }), { kind: "category", category: "animals" });
  assert.deepEqual(state, { recommendationOn: false, categories: ["health", "animals"] });
  // Health is outside the hands' recommendation, so it only shows because it was chosen.
  assert.deepEqual(shownFor(state), {
    projects: ["zoo-1", "clinic-1", "clinic-2", "clinic-3"],
    organizations: ["org-zoo", "org-clinic"],
  });
});

test("unchecking the last category goes back to Recommended, not All, on both tabs", () => {
  let state = chooseFilter(recommended, { kind: "category", category: "health" });
  state = chooseFilter(state, { kind: "category", category: "animals" });
  state = chooseFilter(state, { kind: "category", category: "health" });
  state = chooseFilter(state, { kind: "category", category: "animals" });
  assert.deepEqual(state, recommended);
  assert.deepEqual(shownFor(state), shownFor(recommended));
  assert.deepEqual(shownFor(state), { projects: ["zoo-1", "school-1", "school-2"], organizations: ["org-zoo", "org-school"] });
});

test("unchecking the last category after All also goes back to Recommended", () => {
  const all = chooseFilter(recommended, { kind: "all" });
  const state = chooseFilter(chooseFilter(all, { kind: "category", category: "health" }), { kind: "category", category: "health" });
  assert.deepEqual(state, recommended);
});

test("only the All button shows everything, and it clears chosen categories", () => {
  const chosen = chooseFilter(recommended, { kind: "category", category: "health" });
  const state = chooseFilter(chosen, { kind: "all" });
  assert.deepEqual(state, { recommendationOn: false, categories: [] });
  assert.deepEqual(shownFor(state), {
    projects: ["zoo-1", "school-1", "school-2", "clinic-1", "clinic-2", "clinic-3"],
    organizations: ["org-zoo", "org-school", "org-clinic"],
  });
});

test("Recommended clears chosen categories and turns the filter back on", () => {
  const chosen = chooseFilter(recommended, { kind: "category", category: "health" });
  assert.deepEqual(chooseFilter(chosen, { kind: "recommended" }), recommended);
});

// "Your hands first" with a donor origin (ADR 0006): the hands still decide the category order; inside
// a category the nearest project (and the organization with the nearest headquarters) comes first.
const at = (lat: number, lng: number) => ({ lat, lng });
const placed: GlobeData = {
  organizations: [
    { ...organization("org-lima", "Lima Schools", 10), headquarters: { city: "Lima", country: "Peru", ...at(-12.05, -77.04) } },
    { ...organization("org-nairobi", "Nairobi Schools", 10), headquarters: { city: "Nairobi", country: "Kenya", ...at(-1.29, 36.82) } },
    { ...organization("org-paws", "Paws", 10), headquarters: { city: "Lima", country: "Peru", ...at(-12.05, -77.04) } },
  ],
  projects: [
    { ...project("peru-school", "org-lima", "education"), ...at(-13.5, -72) },
    { ...project("kenya-school", "org-nairobi", "education"), ...at(-1, 37) },
    { ...project("peru-shelter", "org-paws", "animals"), ...at(-13.5, -72) },
  ],
};
const sortedFrom = (origin: { lat: number; lng: number }) =>
  ids(browse(placed, hands("education", "education", "animals"), { recommendationOn: true, categories: [], sort: "recommended", origin }));

test("from Munich, the nearer Kenyan school comes before the Peruvian one; hand order still leads", () => {
  assert.deepEqual(sortedFrom(MUNICH), {
    projects: ["kenya-school", "peru-school", "peru-shelter"],
    organizations: ["org-nairobi", "org-lima", "org-paws"],
  });
});

test("from a live location in Bogotá, the Peruvian school comes first, still before the shelter", () => {
  assert.deepEqual(sortedFrom(at(4.71, -74.07)), {
    projects: ["peru-school", "kenya-school", "peru-shelter"],
    organizations: ["org-lima", "org-nairobi", "org-paws"],
  });
});

test("the origin only breaks ties in the recommended sort; name sort ignores it", () => {
  const byName = (origin: { lat: number; lng: number }) => ids(sortGlobeData(placed, null, "name", origin)).projects;
  assert.deepEqual(byName(MUNICH), byName(at(4.71, -74.07)));
});
