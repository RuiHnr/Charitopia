import { test } from "node:test";
import assert from "node:assert/strict";
import { scopeLayers, toGlobeLayers } from "./globe-layers.ts";
import type { GlobeData } from "./types.ts";

const data: GlobeData = {
  organizations: [
    {
      id: "schools-for-tomorrow",
      name: "Schools for Tomorrow",
      websiteUrl: "https://example.org/schools",
      headquarters: { city: "Berlin", country: "Germany", lat: 52.52, lng: 13.405 },
      adminSharePct: 8.000000000000002,
      adminShareSource: "https://example.org/schools/report",
    },
  ],
  projects: [
    {
      id: "proj-chikwawa",
      organizationId: "schools-for-tomorrow",
      title: "Chikwawa classrooms",
      country: "Malawi",
      lat: -16.03,
      lng: 34.8,
      category: "education",
      impactUnit: { amountEur: 25, label: "school desk", source: "https://example.org/desk" },
      source: "https://example.org/chikwawa",
    },
  ],
};

test("each project becomes a pin in its category's color", () => {
  const { pins } = toGlobeLayers(data);

  assert.deepEqual(pins, [
    {
      id: "proj-chikwawa",
      lat: -16.03,
      lng: 34.8,
      label: "Chikwawa classrooms · Schools for Tomorrow",
      colorToken: "--cat-education",
      funded: false,
      givenEur: 0,
    },
  ]);
});

test("a pin is funded and carries the euros once the donor has earmarked money for its project", () => {
  const { pins } = toGlobeLayers(data, {
    givenByProjectEur: { "proj-chikwawa": 15 },
    givenByOrganizationEur: { "schools-for-tomorrow": 15 },
  });

  assert.equal(pins[0]!.funded, true);
  assert.equal(pins[0]!.givenEur, 15);
});

test("an organization donation reaches the headquarters marker but leaves its project pins unfunded", () => {
  const { pins, headquarters } = toGlobeLayers(data, {
    givenByProjectEur: {},
    givenByOrganizationEur: { "schools-for-tomorrow": 20 },
  });

  assert.equal(pins[0]!.funded, false);
  assert.equal(pins[0]!.givenEur, 0);
  assert.equal(headquarters[0]!.givenEur, 20);
});

test("each organization's headquarters becomes a marker showing its admin share", () => {
  const { headquarters } = toGlobeLayers(data);

  assert.deepEqual(headquarters, [
    {
      id: "schools-for-tomorrow",
      lat: 52.52,
      lng: 13.405,
      label: "Schools for Tomorrow · Headquarters, Berlin · 8% admin share",
      givenEur: 0,
    },
  ]);
});

test("the globe follows the side panel's tab, keeping open, allocated and funded targets", () => {
  const pin = (id: string, funded = false) => ({ id, lat: 0, lng: 0, label: id, colorToken: "--cat-education" as const, funded, givenEur: funded ? 10 : 0 });
  const hq = (id: string) => ({ id, lat: 0, lng: 0, label: id, givenEur: 0 });
  const layers = { pins: [pin("p-open"), pin("p-coins"), pin("p-funded", true), pin("p-other")], headquarters: [hq("o-open"), hq("o-coins"), hq("o-other")] };
  const allocatedKeys = new Set(["project:p-coins", "organization:o-coins"]);

  const organizations = scopeLayers(layers, "organizations", { selected: { kind: "project", id: "p-open" }, allocatedKeys });
  assert.deepEqual(organizations.pins.map((p) => p.id), ["p-open", "p-coins", "p-funded"]);
  assert.equal(organizations.headquarters.length, 3);

  // Card closed: the temporary pin is gone again (ADR 0004, option A).
  const closed = scopeLayers(layers, "organizations", { selected: null, allocatedKeys });
  assert.deepEqual(closed.pins.map((p) => p.id), ["p-coins", "p-funded"]);

  const projects = scopeLayers(layers, "projects", { selected: { kind: "organization", id: "o-open" }, allocatedKeys });
  assert.equal(projects.pins.length, 4);
  assert.deepEqual(projects.headquarters.map((h) => h.id), ["o-open", "o-coins"]);
});
