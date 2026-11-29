// The Allocation (GLOSSARY): coins dropped but not yet sent. Pure, so the UI keeps it in useState.

/** The standard coins. The donor can also make a custom coin of any whole dollar amount (below). */
export const COIN_AMOUNTS = [5, 10, 20, 50, 100] as const;
/** A coin's value in whole dollars: a standard coin or a custom one. */
export type CoinAmount = number;

/** The coins a coin stack draws, so the wallet stays calm (ADR 0003). */
export const MAX_STACK_HEIGHT = 3;

export const MIN_COIN_EUR = 1;
export const MAX_COIN_EUR = 500;

/** A custom coin from what the donor typed ("25", "$25"): whole dollars from $1 to $500, else null. */
export function parseCoinAmount(text: string): number | null {
  const digits = text.trim().replace(/^\$\s*/, "");
  if (!/^\d+$/.test(digits)) return null;
  const amount = Number(digits);
  return amount >= MIN_COIN_EUR && amount <= MAX_COIN_EUR ? amount : null;
}

/** Where a coin goes: one project (project donation) or a whole organization (organization donation). */
export type DonationTarget = { kind: "project" | "organization"; id: string };

/** One string per target, for Map keys and React keys. */
export const targetKey = (t: DonationTarget) => `${t.kind}:${t.id}`;

export type AllocatedCoin = { id: string; target: DonationTarget; amountEur: CoinAmount };

// `nextId` lives in the value, not a module counter, so ids stay stable across React re-renders.
export type Allocation = { coins: AllocatedCoin[]; nextId: number };

export function emptyAllocation(): Allocation {
  return { coins: [], nextId: 1 };
}

export function allocationTotal(a: Allocation): number {
  return a.coins.reduce((sum, c) => sum + c.amountEur, 0);
}

/** Adds a coin. There's no wallet limit: the donor pays for the whole allocation at send. */
export function addCoin(a: Allocation, target: DonationTarget, amountEur: CoinAmount): Allocation {
  const coin = { id: `coin-${a.nextId}`, target, amountEur };
  return { coins: [...a.coins, coin], nextId: a.nextId + 1 };
}

export function removeCoin(a: Allocation, coinId: string): Allocation {
  return { ...a, coins: a.coins.filter((c) => c.id !== coinId) };
}
