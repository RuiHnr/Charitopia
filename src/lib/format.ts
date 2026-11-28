const whole = new Intl.NumberFormat("en-IE", { style: "currency", currency: "EUR", maximumFractionDigits: 0 });
const cents = new Intl.NumberFormat("en-IE", { style: "currency", currency: "EUR", minimumFractionDigits: 2 });

/** "1 project", "3 projects". */
export const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

/** "€50" for coin-sized amounts, "€1.60" once an admin share splits off cents. */
export function formatEur(amountEur: number): string {
  return Number.isInteger(amountEur) ? whole.format(amountEur) : cents.format(amountEur);
}
