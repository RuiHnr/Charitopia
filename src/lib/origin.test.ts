import { test } from "node:test";
import assert from "node:assert/strict";
import { MUNICH } from "./flow.ts";
import {
  GEOLOCATION_TIMEOUT_MS,
  MUNICH_ORIGIN,
  OVERVIEW_SOUTH_DEG,
  originMarker,
  overviewFor,
  parseStoredOrigin,
  resolveOrigin,
  type GeolocationLike,
} from "./origin.ts";

// Stand-ins for navigator.geolocation: each answers the way a browser would for one permission state.
const granted = (latitude: number, longitude: number): GeolocationLike & { options?: PositionOptions } => {
  const fake: GeolocationLike & { options?: PositionOptions } = {
    getCurrentPosition(success, _error, options) {
      fake.options = options;
      success({ coords: { latitude, longitude, accuracy: 20 }, timestamp: 0 } as GeolocationPosition);
    },
  };
  return fake;
};
const failing = (code: number, message: string): GeolocationLike => ({
  getCurrentPosition(_success, error) {
    error?.({ code, message, PERMISSION_DENIED: 1, POSITION_UNAVAILABLE: 2, TIMEOUT: 3 } as GeolocationPositionError);
  },
});
const throwing: GeolocationLike = {
  getCurrentPosition() {
    throw new Error("geolocation is disabled in this frame");
  },
};

// The failure paths log on purpose; keep the test output readable.
const quietly = async <T>(run: () => Promise<T>): Promise<T> => {
  const original = console.error;
  console.error = () => {};
  try {
    return await run();
  } finally {
    console.error = original;
  }
};

test("granted: the live position becomes the origin, rounded to about 1 km", async () => {
  const geo = granted(52.520008, 13.404954);
  const result = await resolveOrigin(geo);
  assert.deepEqual(result, { origin: { lat: 52.52, lng: 13.4, source: "live" }, outcome: "granted" });
  assert.equal(geo.options?.timeout, GEOLOCATION_TIMEOUT_MS, "the browser lookup has a timeout");
});

test("denied: Munich, without an error", async () => {
  assert.deepEqual(await resolveOrigin(failing(1, "User denied Geolocation")), { origin: MUNICH_ORIGIN, outcome: "denied" });
});

test("unavailable: no geolocation API (headless, old browser) gives Munich at once", async () => {
  assert.deepEqual(await resolveOrigin(undefined), { origin: MUNICH_ORIGIN, outcome: "unavailable" });
});

test("position unavailable or timed out: Munich", async () => {
  for (const code of [2, 3]) {
    assert.deepEqual(await quietly(() => resolveOrigin(failing(code, "nope"))), { origin: MUNICH_ORIGIN, outcome: "failed" });
  }
});

test("a geolocation API that throws, or returns nonsense, still gives Munich", async () => {
  assert.deepEqual(await quietly(() => resolveOrigin(throwing)), { origin: MUNICH_ORIGIN, outcome: "failed" });
  assert.deepEqual(await quietly(() => resolveOrigin(granted(120, 0))), { origin: MUNICH_ORIGIN, outcome: "failed" });
});

test("Munich is the fallback origin", () => {
  assert.deepEqual(MUNICH_ORIGIN, { lat: 48.137, lng: 11.575, source: "munich" });
});

test("the start view sits on the origin's meridian, a little south of it", () => {
  assert.deepEqual(overviewFor(MUNICH), { lat: MUNICH.lat - OVERVIEW_SOUTH_DEG, lng: MUNICH.lng, altitude: 2.3 });
  assert.deepEqual(overviewFor({ lat: 40.71, lng: -74.01 }), { lat: 40.71 - OVERVIEW_SOUTH_DEG, lng: -74.01, altitude: 2.3 });
});

test("the start view never looks over a pole", () => {
  assert.equal(overviewFor({ lat: 89, lng: 0 }).lat, 60);
  assert.equal(overviewFor({ lat: -55, lng: -68 }).lat, -60);
});

test("the origin marker stands on the active origin and says whose it is", () => {
  assert.deepEqual(originMarker(MUNICH_ORIGIN), {
    lat: 48.137,
    lng: 11.575,
    label: "Munich",
    description: "Munich: every donation starts here",
  });
  assert.deepEqual(originMarker({ lat: 52.52, lng: 13.4, source: "live" }), {
    lat: 52.52,
    lng: 13.4,
    label: "You",
    description: "Your location: every donation starts here",
  });
});

test("a stored origin is read back; anything else is ignored", () => {
  assert.deepEqual(parseStoredOrigin(JSON.stringify({ lat: 52.52, lng: 13.4, source: "live" })), { lat: 52.52, lng: 13.4, source: "live" });
  assert.equal(parseStoredOrigin(null), null);
  assert.equal(parseStoredOrigin("{not json"), null);
  assert.equal(parseStoredOrigin(JSON.stringify({ lat: 200, lng: 0, source: "live" })), null);
  assert.equal(parseStoredOrigin(JSON.stringify({ lat: 1, lng: 2, source: "gps" })), null);
});
