import { test } from "node:test";
import assert from "node:assert/strict";
import { createVisitCache } from "./visit-cache.ts";

test("empty until something is stored", () => {
  const cache = createVisitCache<number>();
  assert.equal(cache.get(), null);
});

test("keeps the last value for later mounts", () => {
  const cache = createVisitCache<string[]>();
  cache.set(["a"]);
  cache.set(["b"]);
  assert.deepEqual(cache.get(), ["b"]);
});

test("clear forgets it, so the next mount loads again", () => {
  const cache = createVisitCache<number>();
  cache.set(1);
  cache.clear();
  assert.equal(cache.get(), null);
});

test("each cache is its own", () => {
  const a = createVisitCache<number>();
  const b = createVisitCache<number>();
  a.set(1);
  assert.equal(b.get(), null);
});
