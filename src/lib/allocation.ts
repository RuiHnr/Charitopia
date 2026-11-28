// The Allocation (GLOSSARY): coins dropped but not yet sent. Pure, so the UI keeps it in useState.

export const COIN_AMOUNTS = [5, 10, 20] as const;
export type CoinAmount = (typeof COIN_AMOUNTS)[number];

export type AllocatedCoin = { id: string; projectId: string; amountEur: CoinAmount };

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
  projectId: string,
  amountEur: CoinAmount,
  walletEur: number,
): { allocation: Allocation; added: boolean } {
  if (allocationTotal(a) + amountEur > walletEur) return { allocation: a, added: false };
  const coin = { id: `coin-${a.nextId}`, projectId, amountEur };
  return { allocation: { coins: [...a.coins, coin], nextId: a.nextId + 1 }, added: true };
}

export function removeCoin(a: Allocation, coinId: string): Allocation {
  return { ...a, coins: a.coins.filter((c) => c.id !== coinId) };
}
