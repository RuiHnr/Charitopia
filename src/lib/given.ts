import { z } from "zod";
import { TOP_UP_EUR } from "./donations.ts";
import type { DonorState } from "./types.ts";

/** The part of the donor state the globe draws: euros given per project and per organization. */
export type Given = Pick<DonorState, "givenByProjectEur" | "givenByOrganizationEur">;

const NOTHING: Given = { givenByProjectEur: {}, givenByOrganizationEur: {} };
const amounts = z.record(z.string(), z.number());
const keySchema = z.tuple([amounts, amounts]);

const sorted = (record: Record<string, number>) =>
  Object.fromEntries(Object.entries(record).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)));

/**
 * A key that changes only when the euros given change: a top-up (wallet only) or a background
 * refresh keeps it, so the globe's markers aren't rebuilt. Order-independent, since the server
 * doesn't promise an order.
 */
export function givenKey(donor: Given): string {
  return JSON.stringify([sorted(donor.givenByProjectEur), sorted(donor.givenByOrganizationEur)]);
}

/** The amounts back from a `givenKey`; nothing given if the key is unreadable. */
export function givenFromKey(key: string): Given {
  try {
    const parsed = keySchema.safeParse(JSON.parse(key));
    if (!parsed.success) return NOTHING;
    const [givenByProjectEur, givenByOrganizationEur] = parsed.data;
    return { givenByProjectEur, givenByOrganizationEur };
  } catch {
    return NOTHING;
  }
}

/** The wallet right after "Top up", before the server answers (the optimistic update). */
export function toppedUp(donor: DonorState): DonorState {
  return { ...donor, walletEur: donor.walletEur + TOP_UP_EUR };
}
