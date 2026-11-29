const whole = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
const cents = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 2, maximumFractionDigits: 2 });
const percentage = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });

/** Admin amounts always include cents, including zero and whole dollars. */
export const formatEurCents = (amountEur: number): string => cents.format(amountEur);

/** Stored percentages can contain floating-point noise from adding published cost shares. */
export const formatPct = (value: number): string => `${percentage.format(value)}%`;

/** Project share (GLOSSARY): 100 − admin share, rounded to the 2 decimals the published figures have, so 87.03999999999999 reads 87.04. */
export function projectSharePct(adminSharePct: number): number {
  return Number((100 - adminSharePct).toFixed(2));
}

/** "1 project", "3 projects". */
export const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

/** "$50" for coin-sized amounts, "$1.60" once an admin share splits off cents. */
export function formatEur(amountEur: number): string {
  return Number.isInteger(amountEur) ? whole.format(amountEur) : cents.format(amountEur);
}
