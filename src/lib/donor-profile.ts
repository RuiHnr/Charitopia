import { z } from "zod";
import { BUILDINGS_PER_INTRO, deriveArchetype, MAX_PER_CATEGORY } from "./archetype.ts";
import { CATEGORIES, type ArchetypeId, type DonorProfile, type ProfileBuilding } from "./types.ts";

const placedBuildingSchema = z.object({
  category: z.enum(CATEGORIES),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  placedAt: z.number().finite(),
});

/** Stored profiles from before buildings had a place (helping hands) have no lat/lng; they still read. */
export const storedBuildingSchema = placedBuildingSchema.partial({ lat: true, lng: true });

/** Body of PUT /api/donor/profile. Only the buildings: the archetype is derived here, not trusted. */
export const profileRequestSchema = z.object({
  buildings: z
    .array(placedBuildingSchema)
    .length(BUILDINGS_PER_INTRO)
    .refine(
      (buildings) => CATEGORIES.every((c) => buildings.filter((b) => b.category === c).length <= MAX_PER_CATEGORY),
      { message: `At most ${MAX_PER_CATEGORY} buildings of one type.` },
    ),
});

export function toProfile(buildings: ProfileBuilding[]): DonorProfile {
  return { archetype: deriveArchetype(buildings), buildings };
}

/** The donor row's intro columns as a profile; null until the intro is done (or if they're corrupt). */
export function profileFromStored(archetype: ArchetypeId | null, buildingsJson: string | null): DonorProfile | null {
  if (!archetype || !buildingsJson) return null;
  try {
    const buildings = z.array(storedBuildingSchema).safeParse(JSON.parse(buildingsJson));
    return buildings.success ? { archetype, buildings: buildings.data } : null;
  } catch {
    return null;
  }
}
