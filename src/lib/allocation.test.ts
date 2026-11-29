import { test } from "node:test";
import assert from "node:assert/strict";
import { addCoin, allocationTotal, emptyAllocation, MAX_COIN_EUR, MIN_COIN_EUR, parseCoinAmount, removeCoin, type DonationTarget } from "./allocation.ts";

const project = (id: string): DonationTarget => ({ kind: "project", id });
const organization = (id: string): DonationTarget => ({ kind: "organization", id });

test("dropping coins adds them to the allocation and the total", () => {
  let a = emptyAllocation();
  a = addCoin(a, project("proj-a"), 10);
  a = addCoin(a, project("proj-b"), 5);
  a = addCoin(a, project("proj-a"), 20);

  assert.equal(allocationTotal(a), 35);
  assert.deepEqual(
    a.coins.map((c) => [c.target.id, c.amountEur]),
    [
      ["proj-a", 10],
      ["proj-b", 5],
      ["proj-a", 20],
    ],
  );
});

test("there is no wallet limit: coins add up to any total (the donor pays at send)", () => {
  let a = emptyAllocation();
  for (let i = 0; i < 12; i++) a = addCoin(a, project("proj-a"), 100);
  assert.equal(allocationTotal(a), 1200);
});

test("a custom coin's amount drops like any other", () => {
  const a = addCoin(emptyAllocation(), project("proj-a"), 37);
  assert.equal(allocationTotal(a), 37);
});

test("a coin can be removed before sending", () => {
  let a = emptyAllocation();
  a = addCoin(a, project("proj-a"), 10);
  a = addCoin(a, project("proj-a"), 5);
  const [first] = a.coins;

  a = removeCoin(a, first!.id);

  assert.deepEqual(
    a.coins.map((c) => c.amountEur),
    [5],
  );
});

test("each coin gets its own id, so equal coins can be removed one by one", () => {
  let a = emptyAllocation();
  a = addCoin(a, project("proj-a"), 5);
  a = addCoin(a, project("proj-a"), 5);

  assert.notEqual(a.coins[0]!.id, a.coins[1]!.id);
  assert.equal(removeCoin(a, a.coins[1]!.id).coins.length, 1);
});

test("a coin can go to a whole organization, next to project coins", () => {
  let a = emptyAllocation();
  a = addCoin(a, project("proj-a"), 10);
  a = addCoin(a, organization("org-a"), 20);

  assert.equal(allocationTotal(a), 30);
  assert.deepEqual(
    a.coins.map((c) => c.target),
    [project("proj-a"), organization("org-a")],
  );
});

test("a custom coin takes whole dollars from $1 to $500", () => {
  assert.equal(MIN_COIN_EUR, 1);
  assert.equal(MAX_COIN_EUR, 500);
  assert.equal(parseCoinAmount("25"), 25);
  assert.equal(parseCoinAmount(" 7 "), 7);
  assert.equal(parseCoinAmount("$12"), 12);
  assert.equal(parseCoinAmount("1"), 1);
  assert.equal(parseCoinAmount("500"), 500);
});

test("anything else is not a coin", () => {
  for (const text of ["", "0", "-5", "501", "2.5", "12,50", "abc", "1e2", "   "]) {
    assert.equal(parseCoinAmount(text), null, `"${text}" should not make a coin`);
  }
});
