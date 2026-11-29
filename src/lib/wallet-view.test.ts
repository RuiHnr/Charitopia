import { test } from "node:test";
import assert from "node:assert/strict";
import { walletView } from "./wallet-view.ts";

test("building a gift: the gift list, coins drag, the pay button shows", () => {
  assert.deepEqual(walletView("gift"), { middle: "gift", coinsActive: true, showCheckoutButton: true });
});

test("choosing a payment method or processing: the payment step, coins rest", () => {
  for (const step of ["choose", "processing"] as const) {
    assert.deepEqual(walletView(step), { middle: "pay", coinsActive: false, showCheckoutButton: false });
  }
});

test("paid while the money flows: the payment step's success message, coins rest", () => {
  assert.deepEqual(walletView("paid"), { middle: "pay", coinsActive: false, showCheckoutButton: false });
});

test("once the money has landed: a thank-you with 'View receipt'; coins are ready for the next gift", () => {
  assert.deepEqual(walletView("thanks"), { middle: "thanks", coinsActive: true, showCheckoutButton: false });
});
