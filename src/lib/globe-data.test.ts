import { test } from "node:test";
import assert from "node:assert/strict";
import { globeDataSchema } from "./globe-data.ts";

const organization = {
  id: "schools-for-tomorrow",
  name: "Schools for Tomorrow",
  websiteUrl: "https://example.org/schools",
  headquarters: { city: "Berlin", country: "Germany", lat: 52.52, lng: 13.405 },
  adminSharePct: 8,
  adminShareSource: "https://example.org/schools/report",
};

const project = {
  id: "proj-chikwawa",
  organizationId: "schools-for-tomorrow",
  title: "Chikwawa classrooms",
  country: "Malawi",
  lat: -16.03,
  lng: 34.8,
  category: "education",
  impactUnit: { amountEur: 25, label: "school desk", source: "https://example.org/desk" },
  source: "https://example.org/chikwawa",
};

test("accepts organizations with their projects", () => {
  const result = globeDataSchema.safeParse({ organizations: [organization], projects: [project] });

  assert.equal(result.success, true);
});

test("rejects a project in an unknown category", () => {
  const result = globeDataSchema.safeParse({
    organizations: [organization],
    projects: [{ ...project, category: "sports" }],
  });

  assert.equal(result.success, false);
});

test("rejects a project whose organization is missing", () => {
  const result = globeDataSchema.safeParse({
    organizations: [organization],
    projects: [{ ...project, organizationId: "unknown-organization" }],
  });

  assert.equal(result.success, false);
});
