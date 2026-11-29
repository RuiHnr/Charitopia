import { test } from "node:test";
import assert from "node:assert/strict";
import { givenFromKey, givenKey, toppedUp } from "./given.ts";
import { TOP_UP_EUR } from "./donations.ts";
import type { DonorState } from "./types.ts";

const donor = (over: Partial<DonorState> = {}): DonorState => ({
  walletEur: 50,
  givenByProjectEur: { chikwawa: 20, cusco: 10 },
  givenByOrganizationEur: { bonn: 5 },
  ...over,
});

test("a top-up changes the wallet but not the key: the globe isn't rebuilt", () => {
  assert.equal(givenKey(donor({ walletEur: 100 })), givenKey(donor()));
});

test("a donation changes the key: the pins grow", () => {
  assert.notEqual(givenKey(donor({ givenByProjectEur: { chikwawa: 25, cusco: 10 } })), givenKey(donor()));
  assert.notEqual(givenKey(donor({ givenByOrganizationEur: { bonn: 5, primaklima: 5 } })), givenKey(donor()));
});

test("the key doesn't depend on the order the server lists the amounts in", () => {
  assert.equal(
    givenKey(donor({ givenByProjectEur: { cusco: 10, chikwawa: 20 } })),
    givenKey(donor({ givenByProjectEur: { chikwawa: 20, cusco: 10 } })),
  );
});

test("project and organization amounts never mix in the key", () => {
  assert.notEqual(
    givenKey(donor({ givenByProjectEur: { x: 5 }, givenByOrganizationEur: {} })),
    givenKey(donor({ givenByProjectEur: {}, givenByOrganizationEur: { x: 5 } })),
  );
});

test("the amounts come back from the key unchanged", () => {
  const d = donor();
  assert.deepEqual(givenFromKey(givenKey(d)), {
    givenByProjectEur: d.givenByProjectEur,
    givenByOrganizationEur: d.givenByOrganizationEur,
  });
});

test("a broken key gives nothing rather than throwing", () => {
  assert.deepEqual(givenFromKey("not json"), { givenByProjectEur: {}, givenByOrganizationEur: {} });
});

test("the optimistic top-up adds the demo money and nothing else", () => {
  const before = donor();
  const after = toppedUp(before);
  assert.equal(after.walletEur, before.walletEur + TOP_UP_EUR);
  assert.deepEqual(after.givenByProjectEur, before.givenByProjectEur);
  assert.equal(before.walletEur, 50, "the original state is left untouched for a rollback");
});
