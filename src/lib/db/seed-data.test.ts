import { test } from "node:test";
import assert from "node:assert/strict";
import { globeDataSchema } from "../globe-data.ts";
import { seedData } from "./seed-data.ts";

test("seed data is valid globe data with 2 organizations and 4 projects", () => {
  const parsed = globeDataSchema.parse(seedData);

  assert.equal(parsed.organizations.length, 2);
  assert.equal(parsed.projects.length, 4);
});
