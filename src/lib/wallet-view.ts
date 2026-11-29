/** Where the wallet's checkout is: building the gift, choosing how to pay, processing, or paid. */
export type Checkout = "gift" | "choose" | "processing" | "paid";

export type WalletView = {
  /** What the wallet's middle area shows. */
  middle: "gift" | "pay" | "receipt";
  /** Coins drag only while a gift is being built. */
  coinsActive: boolean;
  showCheckoutButton: boolean;
  /** The "Your gift / Receipts" tabs. */
  showTabs: boolean;
};

/**
 * The wallet's one middle area changes instead of reserving space: your gift (or its receipts tab),
 * paying for it, then a receipt (after a payment, or opened from the history) until Done.
 */
export function walletView(checkout: Checkout, receiptShown: boolean): WalletView {
  if (receiptShown) return { middle: "receipt", coinsActive: false, showCheckoutButton: false, showTabs: false };
  if (checkout !== "gift") return { middle: "pay", coinsActive: false, showCheckoutButton: false, showTabs: false };
  return { middle: "gift", coinsActive: true, showCheckoutButton: true, showTabs: true };
}
