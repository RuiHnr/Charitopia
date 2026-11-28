import { test } from "node:test";
import assert from "node:assert/strict";
import { addCoin, emptyAllocation, type DonationTarget } from "./allocation.ts";
import { buildReview, describeTargets, splitAdminShare, toDonationItems } from "./review.ts";
import type { GlobeData } from "./types.ts";

const project = (id: string): DonationTarget => ({ kind: "project", id });
const organization = (id: string): DonationTarget => ({ kind: "organization", id });

const data: GlobeData = {
  organizations: [
    {
      id: "org-schools",
      name: "Schools for Tomorrow",
      websiteUrl: "https://example.org/schools",
      headquarters: { city: "Berlin", country: "Germany", lat: 52.52, lng: 13.405 },
      adminSharePct: 8,
      adminShareSource: "https://example.org/schools/report",
    },
    {
      id: "org-forest",
      name: "Forest Friends",
      websiteUrl: "https://example.org/forest",
      headquarters: { city: "Bonn", country: "Germany", lat: 50.73, lng: 7.1 },
      adminSharePct: 12.5,
      adminShareSource: "https://example.org/forest/report",
    },
  ],
  projects: [
    {
      id: "proj-chikwawa",
      organizationId: "org-schools",
      title: "Chikwawa classrooms",
      country: "Malawi",
      lat: -16.03,
      lng: 34.8,
      category: "education",
      impactUnit: { amountEur: 25, label: "school desk", source: "https://example.org/desk" },
      source: "https://example.org/chikwawa",
    },
    {
      id: "proj-amazon",
      organizationId: "org-forest",
      title: "Amazon replanting",
      country: "Brazil",
      lat: -3.4,
      lng: -62.2,
      category: "environment",
      impactUnit: { amountEur: 2, label: "tree", source: "https://example.org/tree" },
      source: "https://example.org/amazon",
    },
  ],
};

test("the admin share is split off in euros, rounded to cents", () => {
  assert.deepEqual(splitAdminShare(20, 8), { adminEur: 1.6, projectEur: 18.4 });
  assert.deepEqual(splitAdminShare(5, 12.5), { adminEur: 0.63, projectEur: 4.37 });
});

test("the review has one row per project with its admin share, in drop order", () => {
  let a = emptyAllocation();
  a = addCoin(a, project("proj-amazon"), 5, 50).allocation;
  a = addCoin(a, project("proj-chikwawa"), 10, 50).allocation;
  a = addCoin(a, project("proj-amazon"), 20, 50).allocation;

  const review = buildReview(a, data);

  assert.deepEqual(
    review.rows.map((row) => ({ ...row, coins: row.coins.map((c) => c.amountEur) })),
    [
      {
        key: "project:proj-amazon",
        target: project("proj-amazon"),
        title: "Amazon replanting",
        organizationName: "Forest Friends",
        projectCount: 1,
        amountEur: 25,
        adminSharePct: 12.5,
        adminEur: 3.13,
        projectEur: 21.87,
        coins: [5, 20],
      },
      {
        key: "project:proj-chikwawa",
        target: project("proj-chikwawa"),
        title: "Chikwawa classrooms",
        organizationName: "Schools for Tomorrow",
        projectCount: 1,
        amountEur: 10,
        adminSharePct: 8,
        adminEur: 0.8,
        projectEur: 9.2,
        coins: [10],
      },
    ],
  );
  assert.deepEqual(review.total, { amountEur: 35, adminEur: 3.93, projectEur: 31.07 });
});

test("coins for a project that is no longer on the globe are left out", () => {
  const a = addCoin(emptyAllocation(), project("proj-gone"), 5, 50).allocation;

  const review = buildReview(a, data);

  assert.deepEqual(review.rows, []);
  assert.deepEqual(review.total, { amountEur: 0, adminEur: 0, projectEur: 0 });
});

test("an organization donation gets its own row, apart from that organization's project rows", () => {
  let a = emptyAllocation();
  a = addCoin(a, project("proj-chikwawa"), 10, 50).allocation;
  a = addCoin(a, organization("org-schools"), 20, 50).allocation;
  a = addCoin(a, organization("org-schools"), 5, 50).allocation;

  const review = buildReview(a, data);

  assert.deepEqual(
    review.rows.map(({ key, title, organizationName, amountEur, adminEur, projectEur, projectCount }) => ({
      key,
      title,
      organizationName,
      amountEur,
      adminEur,
      projectEur,
      projectCount,
    })),
    [
      {
        key: "project:proj-chikwawa",
        title: "Chikwawa classrooms",
        organizationName: "Schools for Tomorrow",
        amountEur: 10,
        adminEur: 0.8,
        projectEur: 9.2,
        projectCount: 1,
      },
      {
        key: "organization:org-schools",
        title: "Schools for Tomorrow",
        organizationName: "Schools for Tomorrow",
        amountEur: 25,
        adminEur: 2,
        projectEur: 23,
        projectCount: 1,
      },
    ],
  );
  assert.deepEqual(review.total, { amountEur: 35, adminEur: 2.8, projectEur: 32.2 });
});

test("coins for an organization that is no longer on the globe are left out", () => {
  const a = addCoin(emptyAllocation(), organization("org-gone"), 5, 50).allocation;

  assert.deepEqual(buildReview(a, data).rows, []);
});

test("the targets are summed up in words, projects first", () => {
  let a = emptyAllocation();
  a = addCoin(a, organization("org-schools"), 5, 50).allocation;
  assert.equal(describeTargets(buildReview(a, data)), "1 organization");
  a = addCoin(a, project("proj-chikwawa"), 5, 50).allocation;
  a = addCoin(a, project("proj-amazon"), 5, 50).allocation;
  assert.equal(describeTargets(buildReview(a, data)), "2 projects and 1 organization");
});

test("the review becomes one request item per row, keyed by its kind of target", () => {
  let a = emptyAllocation();
  a = addCoin(a, project("proj-chikwawa"), 10, 50).allocation;
  a = addCoin(a, organization("org-forest"), 20, 50).allocation;

  assert.deepEqual(toDonationItems(buildReview(a, data)), [
    { projectId: "proj-chikwawa", amountEur: 10 },
    { organizationId: "org-forest", amountEur: 20 },
  ]);
});
