import { test } from "node:test";
import assert from "node:assert/strict";
import { headquartersSizePx, pinSizePx } from "./pin-size.ts";

test("a pin the donor gave nothing to keeps its base size", () => {
  assert.equal(pinSizePx(0), 28);
});

test("a pin grows by about 6px each time the amount given doubles", () => {
  assert.equal(pinSizePx(5), 34);
  assert.equal(pinSizePx(15), 40);
  assert.equal(pinSizePx(35), 46);
});

test("a pin stops growing at 56px however much the donor gives", () => {
  assert.equal(pinSizePx(155), 56);
  assert.equal(pinSizePx(1000), 56);
});

test("a headquarters marker grows at half the pin's steps, from 12px up to 24px", () => {
  assert.equal(headquartersSizePx(0), 12);
  assert.equal(headquartersSizePx(5), 15);
  assert.equal(headquartersSizePx(15), 18);
  assert.equal(headquartersSizePx(1000), 24);
});
