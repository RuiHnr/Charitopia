// The Allocation (GLOSSARY): coins dropped but not yet sent. Pure, so the UI keeps it in useState.

export const COIN_AMOUNTS = [5, 10, 20, 50, 100] as const;
export type CoinAmount = (typeof COIN_AMOUNTS)[number];

/** The most coins a coin stack draws, so the wallet stays calm (ADR 0003). */
export const MAX_STACK_HEIGHT = 3;

/** Coins a coin stack draws: as many as the wallet covers, up to MAX_STACK_HEIGHT. */
export function stackHeight(amountEur: CoinAmount, availableEur: number): number {
  return Math.min(MAX_STACK_HEIGHT, Math.floor(availableEur / amountEur));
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

/** Adds a coin unless the wallet can't cover it; then the same allocation comes back. */
export function addCoin(
  a: Allocation,
  target: DonationTarget,
  amountEur: CoinAmount,
  walletEur: number,
): { allocation: Allocation; added: boolean } {
  if (allocationTotal(a) + amountEur > walletEur) return { allocation: a, added: false };
  const coin = { id: `coin-${a.nextId}`, target, amountEur };
  return { allocation: { coins: [...a.coins, coin], nextId: a.nextId + 1 }, added: true };
}

export function removeCoin(a: Allocation, coinId: string): Allocation {
  return { ...a, coins: a.coins.filter((c) => c.id !== coinId) };
}
