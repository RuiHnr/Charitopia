import { test } from "node:test";
import assert from "node:assert/strict";
import { impactLine, landingCategories } from "./celebration.ts";
import type { FlowPlan, ReceiptRow } from "./flow.ts";
import type { GlobeData } from "./types.ts";

const row = (impact: string | null): ReceiptRow => ({
  key: impact ?? "org",
  kind: impact ? "project" : "organization",
  title: "T",
  organizationName: "O",
  projectCount: 1,
  amountEur: 10,
  adminEur: 1,
  adminSharePct: 10,
  projectEur: 9,
  impact,
});

test("one impact reads as a plain sentence", () => {
  assert.equal(impactLine([row("≈ 2.8 × tree or shrub seedling")]), "That's about 2.8 × tree or shrub seedling.");
});

test("two impacts are joined with 'and'", () => {
  assert.equal(
    impactLine([row("≈ 2.8 × tree"), row("≈ 0.98 × month of care")]),
    "That's about 2.8 × tree and about 0.98 × month of care.",
  );
});

test("more than two: the first two and 'more'", () => {
  assert.equal(
    impactLine([row("≈ 1 × a"), row("≈ 2 × b"), row("≈ 3 × c")]),
    "That's about 1 × a, about 2 × b and more.",
  );
});

test("whole-organization donations have no impact unit; none at all means no line", () => {
  assert.equal(impactLine([row(null), row("≈ 4 × desk")]), "That's about 4 × desk.");
  assert.equal(impactLine([row(null)]), null);
});

test("a tiny share keeps its '<' wording", () => {
  assert.equal(impactLine([row("< 0.01 × budget")]), "That's less than 0.01 × budget.");
});

const data = {
  organizations: [{ id: "forests" }, { id: "care" }],
  projects: [
    { id: "kenya", organizationId: "forests", category: "environment" },
    { id: "clinic", organizationId: "care", category: "health" },
    { id: "water", organizationId: "care", category: "health" },
    { id: "meals", organizationId: "care", category: "community" },
  ],
} as unknown as GlobeData;
const plan = (landings: FlowPlan["landings"]) => ({ landings }) as FlowPlan;

test("the hearts take the categories of the projects given to, each once", () => {
  assert.deepEqual(landingCategories(plan([{ kind: "project", id: "kenya" }, { kind: "project", id: "clinic" }, { kind: "project", id: "water" }]), data), ["environment", "health"]);
});

test("a whole-organization donation counts the categories of all its projects", () => {
  assert.deepEqual(landingCategories(plan([{ kind: "organization", id: "care" }]), data), ["health", "community"]);
  assert.deepEqual(landingCategories(plan([{ kind: "project", id: "gone" }]), data), []);
});
