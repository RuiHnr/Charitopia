import { eq } from "drizzle-orm";
import { profileFromStored, toProfile } from "../donor-profile.ts";
import type { DonorProfile, PlacedBuilding } from "../types.ts";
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
export async function saveDonorProfile(donorId: string, buildings: PlacedBuilding[]): Promise<DonorProfile> {
  const profile = toProfile(buildings);
  // Same JSON column the helping hands used, so no migration: old rows still read (profileFromStored).
  const columns = { archetype: profile.archetype, handsJson: JSON.stringify(profile.buildings) };
  await db
    .insert(donors)
    .values({ id: donorId, createdAt: new Date(), ...columns })
    .onConflictDoUpdate({ target: donors.id, set: columns });
  return profile;
}
