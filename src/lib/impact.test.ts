import { test } from "node:test";
import assert from "node:assert/strict";
import { impactSchema, impactSentence } from "./impact.ts";
import type { ImpactData } from "./types.ts";

const unit = (label: string, quantity: number) => ({ label, quantity, source: "https://example.org/units" });

test("without any impact unit, My Impact falls back to a general sentence", () => {
  assert.equal(impactSentence([]), "Your donations support work distributed by the organizations.");
});

test("a tiny impact unit quantity keeps 3 significant digits instead of rounding to 0", () => {
  assert.equal(
    impactSentence([unit("well", 0.0012345)]),
    "Your project share is equivalent to approximately 0.00123 × well.",
  );
});

test("a regular impact unit quantity shows at most 2 decimals with thousands separators", () => {
  assert.equal(
    impactSentence([unit("meal", 1234.5678)]),
    "Your project share is equivalent to approximately 1,234.57 × meal.",
  );
  assert.equal(impactSentence([unit("tree", 0.01)]), "Your project share is equivalent to approximately 0.01 × tree.");
});

test("several impact units are joined with semicolons, keeping their published labels", () => {
  assert.equal(
    impactSentence([unit("school desk", 3), unit("week of vet care", 0.5), unit("tree", 12)]),
    "Your project share is equivalent to approximately 3 × school desk; 0.5 × week of vet care; 12 × tree.",
  );
});

const valid: ImpactData = {
  totals: { givenEur: 50, projects: 2, organizations: 2, countries: 2, adminEur: 4.5, projectEur: 45.5 },
  byCategory: [
    { category: "education", amountEur: 30 },
    { category: null, amountEur: 20 },
  ],
  byOrganization: [{ name: "Schools for Tomorrow", amountEur: 50 }],
  overTime: [{ date: "2026-11-28", amountEur: 50 }],
  units: [unit("school desk", 1.2)],
};

test("the impact schema accepts a My Impact payload, including an organization donation without a category", () => {
  assert.deepEqual(impactSchema.parse(valid), valid);
});

test("the impact schema rejects a negative admin share amount", () => {
  assert.equal(impactSchema.safeParse({ ...valid, totals: { ...valid.totals, adminEur: -1 } }).success, false);
});

test("the impact schema rejects a non-finite amount", () => {
  assert.equal(impactSchema.safeParse({ ...valid, totals: { ...valid.totals, givenEur: Infinity } }).success, false);
  assert.equal(impactSchema.safeParse({ ...valid, overTime: [{ date: "2026-11-28", amountEur: NaN }] }).success, false);
});

test("the impact schema rejects fractional project, organization and country counts", () => {
  for (const key of ["projects", "organizations", "countries"] as const) {
    assert.equal(impactSchema.safeParse({ ...valid, totals: { ...valid.totals, [key]: 1.5 } }).success, false, key);
  }
});

test("the impact schema rejects an unknown category", () => {
  assert.equal(impactSchema.safeParse({ ...valid, byCategory: [{ category: "sports", amountEur: 5 }] }).success, false);
});

test("the impact schema rejects an impact unit whose source is not a URL", () => {
  assert.equal(
    impactSchema.safeParse({ ...valid, units: [{ label: "tree", quantity: 1, source: "annual report" }] }).success,
    false,
  );
});
