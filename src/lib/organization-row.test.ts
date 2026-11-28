import { test } from "node:test";
import assert from "node:assert/strict";
import { organizationInitials, toOrganizationTiles } from "./organization-row.ts";
import type { GlobeData, Organization, Project } from "./types.ts";

const organization = (id: string, name: string, adminSharePct = 10): Organization => ({
  id,
  name,
  websiteUrl: `https://example.org/${id}`,
  headquarters: { city: "Berlin", country: "Germany", lat: 52.52, lng: 13.405 },
  adminSharePct,
  adminShareSource: `https://example.org/${id}/report`,
});

const project = (id: string, organizationId: string, category: Project["category"]): Project => ({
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

test("initials skip legal suffixes and split on hyphens", () => {
  assert.equal(organizationInitials("Deutsche Welthungerhilfe e.V."), "DW");
  assert.equal(organizationInitials("SOS-Kinderdörfer weltweit"), "SK");
  assert.equal(organizationInitials("PRIMAKLIMA e.V."), "P");
});

test("each tile carries the organization's main category and project count", () => {
  const data: GlobeData = {
    organizations: [organization("org-a", "Schools for Tomorrow", 8), organization("org-b", "Forest Friends")],
    projects: [
      project("p1", "org-a", "health"),
      project("p2", "org-a", "education"),
      project("p3", "org-a", "health"),
      project("p4", "org-b", "animals"),
      project("p5", "org-b", "environment"),
    ],
  };

  assert.deepEqual(toOrganizationTiles(data), [
    { id: "org-a", name: "Schools for Tomorrow", initials: "SF", adminSharePct: 8, category: "health", projectCount: 3 },
    // A tie goes to the category listed first, so the ring doesn't change between loads.
    { id: "org-b", name: "Forest Friends", initials: "FF", adminSharePct: 10, category: "environment", projectCount: 2 },
  ]);
});

test("an organization without projects has no category, and the row stops at 8 tiles", () => {
  const data: GlobeData = {
    organizations: Array.from({ length: 10 }, (_, i) => organization(`org-${i}`, `Org ${i}`)),
    projects: [],
  };

  const tiles = toOrganizationTiles(data);

  assert.equal(tiles.length, 8);
  assert.equal(tiles[0]!.category, null);
  assert.equal(tiles[0]!.projectCount, 0);
});
