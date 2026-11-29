import { test } from "node:test";
import assert from "node:assert/strict";
import { countHands, rankCategories, recommend } from "./recommendation.ts";
import type { Category, GlobeData, Organization, ProfileBuilding, Project } from "./types.ts";

const organization = (id: string): Organization => ({
  id,
  name: id,
  websiteUrl: `https://example.org/${id}`,
  headquarters: { city: "Berlin", country: "Germany", lat: 52.52, lng: 13.405 },
  adminSharePct: 10,
  adminShareSource: `https://example.org/${id}/report`,
});

const project = (id: string, organizationId: string, category: Category): Project => ({
  id,
  organizationId,
  title: id,
  country: "Malawi",
  lat: 0,
  lng: 0,
  category,
  impactUnit: { amountEur: 5, label: "meal", source: "https://example.org/meal" },
  source: "https://example.org/project",
});

const hands = (...categories: Category[]): ProfileBuilding[] => categories.map((category, i) => ({ category, placedAt: i }));

// Featured order of this dataset: health (3 projects), education (2), animals (1), then the empty ones.
const data: GlobeData = {
  organizations: [organization("org-school"), organization("org-clinic"), organization("org-zoo")],
  projects: [
    project("school-1", "org-school", "education"),
    project("clinic-1", "org-clinic", "health"),
    project("zoo-1", "org-zoo", "animals"),
    project("school-2", "org-school", "education"),
    project("clinic-2", "org-clinic", "health"),
    project("clinic-3", "org-clinic", "health"),
  ],
};

const ids = (d: GlobeData) => ({
  projects: d.projects.map((p) => p.id),
  organizations: d.organizations.map((o) => o.id),
});

test("countHands tallies the tokens per category, zero for untouched buildings", () => {
  assert.deepEqual(countHands(hands("animals", "education", "animals")), {
    education: 1,
    environment: 0,
    animals: 2,
    health: 0,
    community: 0,
    emergency: 0,
  });
});

test("ranking keeps only categories with tokens, most tokens first", () => {
  assert.deepEqual(rankCategories(countHands(hands("education", "animals", "animals", "animals", "education", "community")), data), [
    "animals",
    "education",
    "community",
  ]);
});

test("a token tie is broken by the featured score", () => {
  // animals and health both have 2 tokens; health has more projects, so it is featured higher.
  assert.deepEqual(rankCategories(countHands(hands("animals", "animals", "health", "health", "education")), data), [
    "health",
    "animals",
    "education",
  ]);
});

test("no tokens falls back to every category in featured order", () => {
  assert.deepEqual(rankCategories(countHands([]), data), [
    "health",
    "education",
    "animals",
    "environment",
    "community",
    "emergency",
  ]);
});

test("one token on each of five buildings (World Hugger) falls back to every category", () => {
  assert.deepEqual(rankCategories(countHands(hands("education", "environment", "animals", "health", "community")), data), [
    "health",
    "education",
    "animals",
    "environment",
    "community",
    "emergency",
  ]);
});

test("all tokens on one building is a preference, not a tie", () => {
  assert.deepEqual(rankCategories(countHands(hands("animals", "animals", "animals", "animals", "animals")), data), ["animals"]);
});

test("an equal token count in every category also falls back to featured order", () => {
  const counts = { education: 1, environment: 1, animals: 1, health: 1, community: 1, emergency: 1 };
  assert.deepEqual(rankCategories(counts, data), ["health", "education", "animals", "environment", "community", "emergency"]);
});

test("filter on: pins and organizations outside the token categories disappear", () => {
  const result = recommend(data, hands("education", "education", "education", "animals", "animals"), true);
  assert.deepEqual(ids(result), {
    projects: ["school-1", "school-2", "zoo-1"],
    organizations: ["org-school", "org-zoo"],
  });
});

test("filter on: organizations follow the token order, not the data order", () => {
  const result = recommend(data, hands("animals", "animals", "animals", "health", "health"), true);
  assert.deepEqual(ids(result).organizations, ["org-zoo", "org-clinic"]);
  assert.deepEqual(ids(result).projects, ["zoo-1", "clinic-1", "clinic-2", "clinic-3"]);
});

test("filter on without a profile shows everything in featured order", () => {
  const result = recommend(data, null, true);
  assert.deepEqual(ids(result), {
    projects: ["clinic-1", "clinic-2", "clinic-3", "school-1", "school-2", "zoo-1"],
    organizations: ["org-clinic", "org-school", "org-zoo"],
  });
});

test("filter off shows everything in featured order, whatever the tokens", () => {
  const result = recommend(data, hands("animals", "animals", "animals", "animals", "animals"), false);
  assert.deepEqual(ids(result), {
    projects: ["clinic-1", "clinic-2", "clinic-3", "school-1", "school-2", "zoo-1"],
    organizations: ["org-clinic", "org-school", "org-zoo"],
  });
});

test("an organization spanning categories ranks by its best category and keeps only matching projects", () => {
  const mixed: GlobeData = {
    organizations: [organization("org-a"), organization("org-b")],
    projects: [project("a-health", "org-a", "health"), project("a-animals", "org-a", "animals"), project("b-animals", "org-b", "animals")],
  };
  const result = recommend(mixed, hands("animals", "animals", "animals", "health", "health"), true);
  // Both have an animals project; org-a also has one in health, but animals ranks first, so the tie
  // goes to org-a for having more recommended projects.
  assert.deepEqual(ids(result), {
    projects: ["a-animals", "b-animals", "a-health"],
    organizations: ["org-a", "org-b"],
  });
});

test("organizations without any project are left out of the recommendation", () => {
  const result = recommend({ ...data, organizations: [...data.organizations, organization("org-empty")] }, hands("health"), true);
  assert.deepEqual(ids(result).organizations, ["org-clinic"]);
});

test("tokens only on categories without projects fall back to everything", () => {
  const result = recommend(data, hands("environment", "environment", "emergency"), true);
  assert.equal(result.projects.length, data.projects.length);
  assert.equal(result.organizations.length, data.organizations.length);
});
