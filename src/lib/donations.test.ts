import { test } from "node:test";
import assert from "node:assert/strict";
import { donationRequestSchema, planDonations, walletBalance } from "./donations.ts";

const projects = [
  { id: "proj-a", organizationId: "org-a" },
  { id: "proj-b", organizationId: "org-b" },
];
const organizations = [
  { id: "org-a", adminSharePct: 8 },
  { id: "org-b", adminSharePct: 12.5 },
];

test("the wallet starts at €50, grows with top-ups and shrinks with donations", () => {
  assert.equal(walletBalance({ topUpEur: 0, donatedEur: 0 }), 50);
  assert.equal(walletBalance({ topUpEur: 50, donatedEur: 35 }), 65);
});

test("the request body accepts project donations in whole coin multiples", () => {
  assert.equal(
    donationRequestSchema.safeParse({ items: [{ projectId: "proj-a", amountEur: 15 }] }).success,
    true,
  );
  for (const amountEur of [0, -5, 7, 2.5]) {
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
    { balanceEur: 50, projects, organizations },
  );

  assert.deepEqual(result, {
    ok: true,
    donations: [
      { projectId: "proj-a", organizationId: "org-a", amountEur: 20, adminSharePct: 8 },
      { projectId: "proj-b", organizationId: "org-b", amountEur: 10, adminSharePct: 12.5 },
    ],
  });
});

test("a request over the wallet balance is refused", () => {
  const result = planDonations(
    { items: [{ projectId: "proj-a", amountEur: 40 }, { projectId: "proj-b", amountEur: 20 }] },
    { balanceEur: 50, projects, organizations },
  );

  assert.deepEqual(result, { ok: false, code: "insufficient_balance" });
});

test("a request for an unknown project is refused", () => {
  const result = planDonations(
    { items: [{ projectId: "proj-x", amountEur: 5 }] },
    { balanceEur: 50, projects, organizations },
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
    { balanceEur: 50, projects, organizations },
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
    { balanceEur: 50, projects, organizations },
  );

  assert.deepEqual(result, { ok: false, code: "unknown_target" });
});
