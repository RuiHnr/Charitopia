import { test } from "node:test";
import assert from "node:assert/strict";
import { cloudBlobs, screenToLatLng, viewBasis } from "./globe-intro.ts";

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
// The point at 30° from the view axis sits at (0.866, 0.5) on the unit sphere, so the ray to it
// leaves the camera at atan(0.5 / (2 - 0.866)) = 23.79°, which is tan(23.79°) / tan(25°) = 0.9456
// of the half-height away from the screen's center: 472.8px on a 1000px-tall screen.
const screen = { width: 1600, height: 1000 };
const offAxis = 472.78;
const close = (actual: number, expected: number) => assert.ok(Math.abs(actual - expected) < 0.05, `${actual} vs ${expected}`);

test("the screen's center is the spot the camera looks at", () => {
  const at = screenToLatLng({ x: 800, y: 500 }, screen, { lat: 40, lng: 14, altitude: 1.5 });
  assert.ok(at);
  close(at.lat, 40);
  close(at.lng, 14);
});

test("up the screen is north, right of it is east", () => {
  const camera = { lat: 0, lng: 0, altitude: 1 };
  const north = screenToLatLng({ x: 800, y: 500 - offAxis }, screen, camera);
  const east = screenToLatLng({ x: 800 + offAxis, y: 500 }, screen, camera);
  assert.ok(north && east);
  close(north.lat, 30);
  close(north.lng, 0);
  close(east.lat, 0);
  close(east.lng, 30);
});

test("longitudes wrap into -180..180", () => {
  const at = screenToLatLng({ x: 800 + offAxis, y: 500 }, screen, { lat: 0, lng: 170, altitude: 1 });
  assert.ok(at);
  close(at.lng, -160);
});

test("a point beside the globe, in space, is no place", () => {
  assert.equal(screenToLatLng({ x: 5, y: 5 }, screen, { lat: 0, lng: 0, altitude: 1 }), null);
});
