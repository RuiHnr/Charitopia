import { test } from "node:test";
import assert from "node:assert/strict";
import { headquartersSizePx, pinSizePx } from "./pin-size.ts";

test("a pin the donor gave nothing to keeps its base size", () => {
  assert.equal(pinSizePx(0), 28);
});

test("every pin the donor gave to has the same, somewhat bigger size, whatever the amount", () => {
  assert.equal(pinSizePx(5), 36);
  assert.equal(pinSizePx(35), 36);
  assert.equal(pinSizePx(1000), 36);
});

test("a headquarters marker is 12px, and 16px once the donor sent anything through it", () => {
  assert.equal(headquartersSizePx(0), 12);
  assert.equal(headquartersSizePx(5), 16);
  assert.equal(headquartersSizePx(1000), 16);
});
