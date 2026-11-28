import { eq } from "drizzle-orm";
import { profileFromStored, toProfile } from "../donor-profile.ts";
import type { DonorProfile, PlacedHand } from "../types.ts";
import { db } from "./client.ts";
import { donors } from "./schema.ts";

export async function getDonorProfile(donorId: string): Promise<DonorProfile | null> {
  const [row] = await db
    .select({ archetype: donors.archetype, handsJson: donors.handsJson })
    .from(donors)
    .where(eq(donors.id, donorId));
  return row ? profileFromStored(row.archetype, row.handsJson) : null;
}

/** Saves the intro result; creates the donor row if this is the donor's first write. Retaking overwrites. */
export async function saveDonorProfile(donorId: string, hands: PlacedHand[]): Promise<DonorProfile> {
  const profile = toProfile(hands);
  const columns = { archetype: profile.archetype, handsJson: JSON.stringify(profile.hands) };
  await db
    .insert(donors)
    .values({ id: donorId, createdAt: new Date(), ...columns })
    .onConflictDoUpdate({ target: donors.id, set: columns });
  return profile;
}
