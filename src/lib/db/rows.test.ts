import { test } from "node:test";
import assert from "node:assert/strict";
import type { Organization, Project } from "../types.ts";
import { organizationFromRow, organizationToRow, projectFromRow, projectToRow } from "./rows.ts";

const plainOrganization: Organization = {
  id: "schools-for-all",
  name: "Schools for All",
  websiteUrl: "https://schools.example.org",
  headquarters: { city: "Bonn", country: "Germany", lat: 50.7, lng: 7.1 },
  adminSharePct: 8,
  adminShareSource: "https://schools.example.org/report",
};

const fullOrganization: Organization = {
  ...plainOrganization,
  logo: { src: "/demo/logos/schools-for-all.png", source: "https://schools.example.org/press" },
  headquarters: {
    ...plainOrganization.headquarters,
    basis: { kind: "distributed-office", source: "https://schools.example.org/contact" },
  },
};

test("an organization without a logo or headquarters basis is stored with empty columns and reads back unchanged", () => {
  const row = organizationToRow(plainOrganization);
  assert.deepEqual(row, {
    id: "schools-for-all",
    name: "Schools for All",
    websiteUrl: "https://schools.example.org",
    logoPath: null,
    logoSource: null,
    hqCity: "Bonn",
    hqCountry: "Germany",
    hqLat: 50.7,
    hqLng: 7.1,
    hqBasis: null,
    hqBasisSource: null,
    adminSharePct: 8,
    adminShareSource: "https://schools.example.org/report",
  });
  assert.deepEqual(organizationFromRow(row), plainOrganization);
});

test("an organization's logo and headquarters basis survive the round trip with their sources", () => {
  const row = organizationToRow(fullOrganization);
  assert.equal(row.logoPath, "/demo/logos/schools-for-all.png");
  assert.equal(row.logoSource, "https://schools.example.org/press");
  assert.equal(row.hqBasis, "distributed-office");
  assert.equal(row.hqBasisSource, "https://schools.example.org/contact");
  assert.deepEqual(organizationFromRow(row), fullOrganization);
});

test("a logo or headquarters basis without its source is dropped rather than shown unsourced", () => {
  const row = { ...organizationToRow(fullOrganization), logoSource: null, hqBasisSource: null };
  assert.deepEqual(organizationFromRow(row), plainOrganization);
});

test("a project's impact unit is flattened into columns and nested again on read", () => {
  const project: Project = {
    id: "schools-for-all-chikwawa",
    organizationId: "schools-for-all",
    title: "Classrooms in Chikwawa",
    country: "Malawi",
    lat: -16.03,
    lng: 34.8,
    category: "education",
    impactUnit: { amountEur: 25, label: "school desk", source: "https://schools.example.org/desks" },
    source: "https://schools.example.org/chikwawa",
  };
  const row = projectToRow(project);
  assert.deepEqual(row, {
    id: "schools-for-all-chikwawa",
    organizationId: "schools-for-all",
    title: "Classrooms in Chikwawa",
    country: "Malawi",
    lat: -16.03,
    lng: 34.8,
    category: "education",
    impactAmountEur: 25,
    impactLabel: "school desk",
    impactSource: "https://schools.example.org/desks",
    source: "https://schools.example.org/chikwawa",
  });
  assert.deepEqual(projectFromRow(row), project);
});
