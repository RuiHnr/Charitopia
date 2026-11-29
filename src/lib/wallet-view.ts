/** Where the wallet's checkout is: building the gift, choosing how to pay, processing, or paid. */
export type Checkout = "gift" | "choose" | "processing" | "paid";

export type WalletView = {
  /** What the wallet's middle area shows. */
  middle: "gift" | "pay" | "receipt";
  /** Coins drag only while the gift is being built. */
  coinsActive: boolean;
  showCheckoutButton: boolean;
};

/**
 * The wallet's one middle area changes with the checkout instead of reserving space: your gift, then
 * paying for it, then (once the money has landed) the flow receipt.
 */
export function walletView(checkout: Checkout, receiptReady: boolean): WalletView {
  if (receiptReady) return { middle: "receipt", coinsActive: false, showCheckoutButton: false };
  if (checkout !== "gift") return { middle: "pay", coinsActive: false, showCheckoutButton: false };
  return { middle: "gift", coinsActive: true, showCheckoutButton: true };
}
