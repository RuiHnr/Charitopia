import { test } from "node:test";
import assert from "node:assert/strict";
import { formatEur, plural } from "./format.ts";

test("whole euros drop the cents; anything else shows two decimals", () => {
  assert.equal(formatEur(50), "€50");
  assert.equal(formatEur(1.6), "€1.60");
  assert.equal(formatEur(0.63), "€0.63");
});

test("plural adds an s for anything but one", () => {
  assert.equal(plural(1, "project"), "1 project");
  assert.equal(plural(0, "project"), "0 projects");
  assert.equal(plural(3, "organization"), "3 organizations");
});
