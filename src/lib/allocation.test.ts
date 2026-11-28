import { test } from "node:test";
import assert from "node:assert/strict";
import { addCoin, allocationTotal, emptyAllocation, removeCoin, stackHeight, type DonationTarget } from "./allocation.ts";

const project = (id: string): DonationTarget => ({ kind: "project", id });
const organization = (id: string): DonationTarget => ({ kind: "organization", id });

test("dropping coins adds them to the allocation and the total", () => {
  let a = emptyAllocation();
  a = addCoin(a, project("proj-a"), 10, 50).allocation;
  a = addCoin(a, project("proj-b"), 5, 50).allocation;
  a = addCoin(a, project("proj-a"), 20, 50).allocation;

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

test("a coin the wallet can't cover is rejected and the allocation is unchanged", () => {
  let a = emptyAllocation();
  a = addCoin(a, project("proj-a"), 20, 30).allocation;

  const result = addCoin(a, project("proj-b"), 20, 30);

  assert.equal(result.added, false);
  assert.equal(result.allocation, a);
  assert.equal(allocationTotal(result.allocation), 20);
});

test("a coin can be removed before sending", () => {
  let a = emptyAllocation();
  a = addCoin(a, project("proj-a"), 10, 50).allocation;
  a = addCoin(a, project("proj-a"), 5, 50).allocation;
  const [first] = a.coins;

  a = removeCoin(a, first!.id);

  assert.deepEqual(
    a.coins.map((c) => c.amountEur),
    [5],
  );
});

test("each coin gets its own id, so equal coins can be removed one by one", () => {
  let a = emptyAllocation();
  a = addCoin(a, project("proj-a"), 5, 50).allocation;
  a = addCoin(a, project("proj-a"), 5, 50).allocation;

  assert.notEqual(a.coins[0]!.id, a.coins[1]!.id);
  assert.equal(removeCoin(a, a.coins[1]!.id).coins.length, 1);
});

test("a coin can go to a whole organization, next to project coins", () => {
  let a = emptyAllocation();
  a = addCoin(a, project("proj-a"), 10, 50).allocation;
  a = addCoin(a, organization("org-a"), 20, 50).allocation;

  assert.equal(allocationTotal(a), 30);
  assert.deepEqual(
    a.coins.map((c) => c.target),
    [project("proj-a"), organization("org-a")],
  );
});

test("a coin stack shows how many of that coin the wallet covers, at most 3", () => {
  // €50 left: ten €5s, five €10s, two €20s, one €50, no €100.
  assert.deepEqual(
    ([5, 10, 20, 50, 100] as const).map((amount) => stackHeight(amount, 50)),
    [3, 3, 2, 1, 0],
  );
  assert.equal(stackHeight(20, 19), 0);
  assert.equal(stackHeight(100, 100), 1);
});
