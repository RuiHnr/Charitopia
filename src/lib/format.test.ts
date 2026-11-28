import { test } from "node:test";
import assert from "node:assert/strict";
import { formatEur } from "./format.ts";

test("whole euros drop the cents; anything else shows two decimals", () => {
  assert.equal(formatEur(50), "€50");
  assert.equal(formatEur(1.6), "€1.60");
  assert.equal(formatEur(0.63), "€0.63");
});
