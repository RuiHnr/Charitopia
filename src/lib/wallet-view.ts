/**
 * Where the wallet's checkout is: building the gift, choosing how to pay, processing, paid (the money
 * flows), then thanks (it has landed; the receipt is a pop-up of its own).
 */
export type Checkout = "gift" | "choose" | "processing" | "paid" | "thanks";

export type WalletView = {
  /** What the wallet's middle area shows. */
  middle: "gift" | "pay" | "thanks";
  /** Coins drag while a gift can be built: before paying, and again once the last one has landed. */
  coinsActive: boolean;
  showCheckoutButton: boolean;
};

/** The wallet's one middle area changes with the checkout instead of reserving space for each step. */
export function walletView(checkout: Checkout): WalletView {
  if (checkout === "thanks") return { middle: "thanks", coinsActive: true, showCheckoutButton: false };
  if (checkout !== "gift") return { middle: "pay", coinsActive: false, showCheckoutButton: false };
  return { middle: "gift", coinsActive: true, showCheckoutButton: true };
}
