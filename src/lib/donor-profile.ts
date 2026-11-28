import { z } from "zod";
import { deriveArchetype, HANDS_PER_INTRO } from "./archetype.ts";
import { CATEGORIES, type ArchetypeId, type DonorProfile, type PlacedHand } from "./types.ts";

const handSchema = z.object({ category: z.enum(CATEGORIES), placedAt: z.number().finite() });

/** Body of PUT /api/donor/profile. Only the hands: the archetype is derived here, not trusted. */
export const profileRequestSchema = z.object({
  hands: z.array(handSchema).length(HANDS_PER_INTRO),
});

export function toProfile(hands: PlacedHand[]): DonorProfile {
  return { archetype: deriveArchetype(hands), hands };
}

/** The donor row's intro columns as a profile; null until the intro is done (or if they're corrupt). */
export function profileFromStored(archetype: ArchetypeId | null, handsJson: string | null): DonorProfile | null {
  if (!archetype || !handsJson) return null;
  try {
    const hands = z.array(handSchema).safeParse(JSON.parse(handsJson));
    return hands.success ? { archetype, hands: hands.data } : null;
  } catch {
    return null;
  }
}
