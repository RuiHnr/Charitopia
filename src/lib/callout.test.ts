import { test } from "node:test";
import assert from "node:assert/strict";
import { placeCallout, type CalloutInput } from "./callout.ts";

// A 1000×800 area with a 60px header and a 100px wallet/tab strip, so the project card may use
// left 16..684 and top 60..500 when it is 300×200. Expected positions below are worked out by hand.
const base: Omit<CalloutInput, "anchor" | "placements"> = {
  card: { width: 300, height: 200 },
  area: { width: 1000, height: 800 },
  insets: { top: 60, bottom: 100 },
  gap: 12,
  margin: 16,
};

test("the project card takes the first placement that fits next to its pin", () => {
  assert.deepEqual(placeCallout({ ...base, anchor: { x: 500, y: 400 }, placements: ["above", "below"] }), {
    left: 350,
    top: 188,
    placement: "above",
    arrowOffset: 150,
  });
});

test("the project card falls back to the next placement when the first would cover the header", () => {
  // Above would start at 150 - 12 - 200 = -62, under the 60px header.
  assert.deepEqual(placeCallout({ ...base, anchor: { x: 500, y: 150 }, placements: ["above", "below"] }), {
    left: 350,
    top: 162,
    placement: "below",
    arrowOffset: 150,
  });
});

test("when no placement fits, the project card uses the first one clamped below the header", () => {
  // A 400px-tall card may only use top 60..300; above starts at -62, below at 362.
  const card = { width: 300, height: 400 };
  assert.deepEqual(placeCallout({ ...base, card, anchor: { x: 500, y: 350 }, placements: ["above", "below"] }), {
    left: 350,
    top: 60,
    placement: "above",
    arrowOffset: 150,
  });
});

test("when no placement fits, the project card stays above the wallet and inside the side margin", () => {
  const card = { width: 300, height: 400 };
  assert.deepEqual(placeCallout({ ...base, card, anchor: { x: 40, y: 350 }, placements: ["below", "above"] }), {
    left: 16,
    top: 300,
    placement: "below",
    arrowOffset: 24,
  });
});

test("a project card sliding along its edge to stay inside still counts as fitting", () => {
  // Above, centered on x = 900, would end at 1050; it slides left to 684 instead of switching to left.
  assert.deepEqual(placeCallout({ ...base, anchor: { x: 900, y: 400 }, placements: ["above", "left"] }), {
    left: 684,
    top: 188,
    placement: "above",
    arrowOffset: 216,
  });
});

test("the arrow of a side placement points at the pin's height", () => {
  assert.deepEqual(placeCallout({ ...base, anchor: { x: 500, y: 400 }, placements: ["right"] }), {
    left: 512,
    top: 300,
    placement: "right",
    arrowOffset: 100,
  });
});

test("the arrow stays at least 20px inside the project card's corners when the pin is past them", () => {
  // Pin far right: the card stops at 684, the pin is 311px along a 300px edge.
  assert.equal(placeCallout({ ...base, anchor: { x: 995, y: 400 }, placements: ["above"] }).arrowOffset, 280);
  // Pin far left: the card stops at 16, the pin is 11px before the edge starts.
  assert.equal(placeCallout({ ...base, anchor: { x: 5, y: 400 }, placements: ["above"] }).arrowOffset, 20);
  // Pin just under the header: the card is pushed down to 60, the pin is 10px down its side.
  assert.equal(placeCallout({ ...base, anchor: { x: 500, y: 70 }, placements: ["right"] }).arrowOffset, 20);
});

test("placing a project card without any placement throws", () => {
  assert.throws(() => placeCallout({ ...base, anchor: { x: 500, y: 400 }, placements: [] }), /at least one placement/);
});
