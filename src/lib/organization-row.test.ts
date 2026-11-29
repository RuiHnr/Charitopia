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

test("each tile carries the organization's main category and project share", () => {
  const data: GlobeData = {
    organizations: [organization("org-a", "Schools for Tomorrow", 12.96), organization("org-b", "Forest Friends")],
    projects: [
      project("p1", "org-a", "health"),
      project("p2", "org-a", "education"),
      project("p3", "org-a", "health"),
      project("p4", "org-b", "animals"),
      project("p5", "org-b", "environment"),
    ],
  };

  assert.deepEqual(toOrganizationTiles(data), [
    // 100 − 12.96 is 87.03999999999999 in floating point (APOPO's real figure); the tile must not carry that noise.
    { id: "org-a", name: "Schools for Tomorrow", initials: "SF", projectSharePct: 87.04, category: "health" },
    // A tie goes to the category listed first, so the ring doesn't change between loads.
    { id: "org-b", name: "Forest Friends", initials: "FF", projectSharePct: 90, category: "environment" },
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
});
