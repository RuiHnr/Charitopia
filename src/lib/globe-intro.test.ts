import { test } from "node:test";
import assert from "node:assert/strict";
import { cloudBlobs, viewBasis } from "./globe-intro.ts";

const near = (a: number, b: number) => Math.abs(a - b) < 1e-9;
const dot = (a: number[], b: number[]) => a.reduce((s, v, i) => s + v * (b[i] ?? 0), 0);

test("cloud blobs are the same on every load (seeded), so the intro never looks different", () => {
  assert.deepEqual(cloudBlobs(), cloudBlobs());
  assert.ok(cloudBlobs().length > 20);
});

test("cloud blobs stay away from the poles, where the texture would smear", () => {
  for (const b of cloudBlobs()) {
    assert.ok(b.x >= 0 && b.x < 1, `x ${b.x}`);
    assert.ok(b.y >= 0.2 && b.y <= 0.8, `y ${b.y}`);
    assert.ok(b.r > 0);
  }
});

test("view basis: back points at the camera; up and right are perpendicular unit vectors", () => {
  const { back, up, right } = viewBasis([0, 0, 300]);
  assert.deepEqual(back.map(Math.round), [0, 0, 1]);
  assert.ok(near(up[1] ?? 0, 1), "world up stays screen up when looking straight on");
  assert.ok(near(right[0] ?? 0, 1));
});

test("view basis from an oblique camera is still orthonormal", () => {
  const { back, up, right } = viewBasis([120, 200, 250]);
  for (const v of [back, up, right]) assert.ok(near(dot(v, v), 1));
  assert.ok(near(dot(back, up), 0) && near(dot(back, right), 0) && near(dot(up, right), 0));
  assert.ok((up[1] ?? 0) > 0, "screen up still leans to world up");
});

// Worked example: camera 2 globe radii from the center (altitude 1), 50° vertical field of view.
