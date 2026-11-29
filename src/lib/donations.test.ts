import { test } from "node:test";
import assert from "node:assert/strict";
import { donationRequestSchema, MAX_ITEM_EUR, planDonations } from "./donations.ts";

const projects = [
  { id: "proj-a", organizationId: "org-a" },
  { id: "proj-b", organizationId: "org-b" },
];
const organizations = [
  { id: "org-a", adminSharePct: 8 },
  { id: "org-b", adminSharePct: 12.5 },
];

test("the request body accepts any whole-euro amount (custom coins), but no zero, negative or cents", () => {
  for (const amountEur of [1, 7, 15, 500, MAX_ITEM_EUR]) {
    assert.equal(
      donationRequestSchema.safeParse({ items: [{ projectId: "proj-a", amountEur }] }).success,
      true,
      `amount ${amountEur} should be accepted`,
    );
  }
  for (const amountEur of [0, -5, 2.5, MAX_ITEM_EUR + 1]) {
    assert.equal(
      donationRequestSchema.safeParse({ items: [{ projectId: "proj-a", amountEur }] }).success,
      false,
      `amount ${amountEur} should be rejected`,
    );
  }
  assert.equal(donationRequestSchema.safeParse({ items: [] }).success, false);
});

test("a valid request becomes one donation per item with the admin share snapshotted", () => {
  const result = planDonations(
    {
      items: [
        { projectId: "proj-a", amountEur: 20 },
        { projectId: "proj-b", amountEur: 10 },
      ],
    },
    { projects, organizations },
  );

  assert.deepEqual(result, {
    ok: true,
    donations: [
      { projectId: "proj-a", organizationId: "org-a", amountEur: 20, adminSharePct: 8 },
      { projectId: "proj-b", organizationId: "org-b", amountEur: 10, adminSharePct: 12.5 },
    ],
  });
});

test("there is no balance: a large request is planned (the donor pays at send)", () => {
  const result = planDonations({ items: [{ projectId: "proj-a", amountEur: 400 }, { projectId: "proj-b", amountEur: 300 }] }, { projects, organizations });
  assert.equal(result.ok, true);
});

test("a request for an unknown project is refused", () => {
  const result = planDonations(
    { items: [{ projectId: "proj-x", amountEur: 5 }] },
    { projects, organizations },
  );

  assert.deepEqual(result, { ok: false, code: "unknown_target" });
});

test("the request body accepts organization donations, but not an item with both or neither target", () => {
  const parse = (item: unknown) => donationRequestSchema.safeParse({ items: [item] }).success;

  assert.equal(parse({ organizationId: "org-a", amountEur: 10 }), true);
  assert.equal(parse({ projectId: "proj-a", organizationId: "org-a", amountEur: 10 }), false);
  assert.equal(parse({ amountEur: 10 }), false);
});

test("an organization donation is stored without a project, with that organization's admin share", () => {
  const result = planDonations(
    { items: [{ organizationId: "org-b", amountEur: 20 }, { projectId: "proj-a", amountEur: 5 }] },
    { projects, organizations },
  );

  assert.deepEqual(result, {
    ok: true,
    donations: [
      { projectId: null, organizationId: "org-b", amountEur: 20, adminSharePct: 12.5 },
      { projectId: "proj-a", organizationId: "org-a", amountEur: 5, adminSharePct: 8 },
    ],
  });
});

test("a request for an unknown organization is refused", () => {
  const result = planDonations(
    { items: [{ organizationId: "org-x", amountEur: 5 }] },
    { projects, organizations },
  );

  assert.deepEqual(result, { ok: false, code: "unknown_target" });
});
