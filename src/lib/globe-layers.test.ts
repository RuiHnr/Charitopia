import { test } from "node:test";
import assert from "node:assert/strict";
import { toGlobeLayers } from "./globe-layers.ts";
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
    },
  ]);
});

test("a pin is filled once the donor has funded its project", () => {
  const { pins } = toGlobeLayers(data, new Set(["proj-chikwawa"]));

  assert.equal(pins[0]!.funded, true);
});

test("each organization's headquarters becomes a marker showing its admin share", () => {
  const { headquarters } = toGlobeLayers(data);

  assert.deepEqual(headquarters, [
    {
      id: "schools-for-tomorrow",
      lat: 52.52,
      lng: 13.405,
      label: "Schools for Tomorrow · Headquarters, Berlin · 8% admin share",
    },
  ]);
});
