import { test } from "node:test";
import assert from "node:assert/strict";
import { searchGlobe } from "./search.ts";
import type { GlobeData } from "./types.ts";

const data: GlobeData = {
  organizations: [
    {
      id: "unicef",
      name: "UNICEF",
      websiteUrl: "https://unicef.org",
      headquarters: { city: "New York", country: "USA", lat: 40.75, lng: -73.97 },
      adminSharePct: 8,
      adminShareSource: "https://unicef.org/report",
    },
    {
      id: "welthungerhilfe",
      name: "Welthungerhilfe",
      websiteUrl: "https://welthungerhilfe.de",
      headquarters: { city: "Bonn", country: "Germany", lat: 50.73, lng: 7.1 },
      adminSharePct: 9,
      adminShareSource: "https://welthungerhilfe.de/report",
    },
  ],
  projects: [
    {
      id: "school-malawi",
      organizationId: "unicef",
      title: "Classrooms in Chikwawa",
      country: "Malawi",
      lat: -16.03,
      lng: 34.8,
      category: "education",
      impactUnit: { amountEur: 25, label: "school desk", source: "https://unicef.org/desk" },
      source: "https://unicef.org/malawi",
    },
    {
      id: "wells-niger",
      organizationId: "welthungerhilfe",
      title: "Wells for Niamey",
      country: "Niger",
      lat: 13.51,
      lng: 2.12,
      category: "community",
      impactUnit: { amountEur: 30, label: "day of water", source: "https://welthungerhilfe.de/water" },
      source: "https://welthungerhilfe.de/niger",
    },
    {
      id: "cafe-bogota",
      organizationId: "welthungerhilfe",
      title: "Café school in Bogotá",
      country: "Colombia",
      lat: 4.71,
      lng: -74.07,
      category: "education",
      impactUnit: { amountEur: 20, label: "lesson", source: "https://welthungerhilfe.de/cafe" },
      source: "https://welthungerhilfe.de/bogota",
    },
  ],
};

test("a project title match returns the project, its organization, and its location as the camera target", () => {
  assert.deepEqual(searchGlobe(data, "chikwawa"), [
    {
      kind: "project",
      id: "school-malawi",
      name: "Classrooms in Chikwawa",
      detail: "UNICEF · Malawi",
      category: "education",
      lat: -16.03,
      lng: 34.8,
    },
  ]);
});

test("an organization name match flies to its headquarters", () => {
  assert.deepEqual(searchGlobe(data, "unicef")[0], {
    kind: "organization",
    id: "unicef",
    name: "UNICEF",
    detail: "Organization · New York, USA",
    lat: 40.75,
    lng: -73.97,
  });
});

test("matching ignores case and accents, so a plain keyboard finds Bogotá", () => {
  assert.deepEqual(
    searchGlobe(data, "CAFE SCHOOL IN BOGOTA").map((r) => r.id),
    ["cafe-bogota"],
  );
});

test("names starting with the query rank above names that only contain it", () => {
  // "Wells for Niamey" starts with "w"; "Welthungerhilfe" too; "Classrooms in Chikwawa" only contains one.
  assert.deepEqual(
    searchGlobe(data, "w").map((r) => r.id),
    ["welthungerhilfe", "wells-niger", "school-malawi"],
  );
});

test("a blank query returns nothing instead of the whole dataset", () => {
  assert.deepEqual(searchGlobe(data, " "), []);
});

test("results are capped at the given limit", () => {
  // "i" appears in every name: 2 organizations + 3 projects.
  assert.equal(searchGlobe(data, "i").length, 5);
  assert.equal(searchGlobe(data, "i", 2).length, 2);
});
