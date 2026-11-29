import { test } from "node:test";
import assert from "node:assert/strict";
import { walletView } from "./wallet-view.ts";

test("building a gift: the gift list (or the receipts tab), coins drag, the pay button shows", () => {
  assert.deepEqual(walletView("gift", false), { middle: "gift", coinsActive: true, showCheckoutButton: true, showTabs: true });
});

test("choosing a payment method or processing: the payment step, coins rest, no tabs", () => {
  for (const step of ["choose", "processing"] as const) {
    assert.deepEqual(walletView(step, false), { middle: "pay", coinsActive: false, showCheckoutButton: false, showTabs: false });
  }
});

test("paid while the money flows: the payment step's success message", () => {
  assert.deepEqual(walletView("paid", false), { middle: "pay", coinsActive: false, showCheckoutButton: false, showTabs: false });
});

test("a receipt (fresh or from the history) takes the whole wallet middle; the coins make room", () => {
  for (const step of ["gift", "paid"] as const) {
    assert.deepEqual(walletView(step, true), { middle: "receipt", coinsActive: false, showCheckoutButton: false, showTabs: false });
  }
});
