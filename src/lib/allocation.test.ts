import { test } from "node:test";
import assert from "node:assert/strict";
import { addCoin, allocationTotal, emptyAllocation, removeCoin } from "./allocation.ts";

test("dropping coins adds them to the allocation and the total", () => {
  let a = emptyAllocation();
  a = addCoin(a, "proj-a", 10, 50).allocation;
  a = addCoin(a, "proj-b", 5, 50).allocation;
  a = addCoin(a, "proj-a", 20, 50).allocation;

  assert.equal(allocationTotal(a), 35);
  assert.deepEqual(
    a.coins.map((c) => [c.projectId, c.amountEur]),
    [
      ["proj-a", 10],
      ["proj-b", 5],
      ["proj-a", 20],
    ],
  );
});

test("a coin the wallet can't cover is rejected and the allocation is unchanged", () => {
  let a = emptyAllocation();
  a = addCoin(a, "proj-a", 20, 30).allocation;

  const result = addCoin(a, "proj-b", 20, 30);

  assert.equal(result.added, false);
  assert.equal(result.allocation, a);
  assert.equal(allocationTotal(result.allocation), 20);
});

test("a coin can be removed before sending", () => {
  let a = emptyAllocation();
  a = addCoin(a, "proj-a", 10, 50).allocation;
  a = addCoin(a, "proj-a", 5, 50).allocation;
  const [first] = a.coins;

  a = removeCoin(a, first!.id);

  assert.deepEqual(
    a.coins.map((c) => c.amountEur),
    [5],
  );
});

test("each coin gets its own id, so equal coins can be removed one by one", () => {
  let a = emptyAllocation();
  a = addCoin(a, "proj-a", 5, 50).allocation;
  a = addCoin(a, "proj-a", 5, 50).allocation;

  assert.notEqual(a.coins[0]!.id, a.coins[1]!.id);
  assert.equal(removeCoin(a, a.coins[1]!.id).coins.length, 1);
});
