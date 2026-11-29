import { test } from "node:test";
import assert from "node:assert/strict";
import { walletView } from "./wallet-view.ts";

test("building a gift: the gift list, coins drag, the pay button shows", () => {
  assert.deepEqual(walletView("gift", false), { middle: "gift", coinsActive: true, showCheckoutButton: true });
});

test("choosing a payment method or processing: the payment step, coins rest", () => {
  for (const step of ["choose", "processing"] as const) {
    assert.deepEqual(walletView(step, false), { middle: "pay", coinsActive: false, showCheckoutButton: false });
  }
});

test("paid while the money flows: still the payment step (its success message), coins rest", () => {
  assert.deepEqual(walletView("paid", false), { middle: "pay", coinsActive: false, showCheckoutButton: false });
});

test("once the money has landed, the receipt takes the middle, whatever the step", () => {
  for (const step of ["gift", "choose", "processing", "paid"] as const) {
    assert.deepEqual(walletView(step, true), { middle: "receipt", coinsActive: false, showCheckoutButton: false });
  }
});
