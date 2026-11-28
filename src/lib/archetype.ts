import type { ArchetypeId, Category, PlacedHand } from "./types.ts";

export const HANDS_PER_INTRO = 5;

const ARCHETYPE_BY_CATEGORY: Record<Category, ArchetypeId> = {
  education: "educator",
  environment: "guardian",
  animals: "protector",
  health: "healer",
  community: "neighbor",
  emergency: "first-responder",
};

/**
 * The archetype is the building with the most hands (concept.md › Archetype). A tie goes to the
 * building whose earliest *remaining* hand was placed first; hands taken back don't count. If no
 * building has 2 or more hands, the donor spread their help: The All-Rounder.
 */
export function deriveArchetype(hands: PlacedHand[]): ArchetypeId {
  const tally = new Map<Category, { count: number; first: number }>();
  for (const { category, placedAt } of hands) {
    const entry = tally.get(category);
    if (entry) {
      entry.count += 1;
      entry.first = Math.min(entry.first, placedAt);
    } else {
      tally.set(category, { count: 1, first: placedAt });
    }
  }

  let winner: { category: Category; count: number; first: number } | null = null;
  for (const [category, { count, first }] of tally) {
    if (!winner || count > winner.count || (count === winner.count && first < winner.first)) {
      winner = { category, count, first };
    }
  }

  return winner && winner.count >= 2 ? ARCHETYPE_BY_CATEGORY[winner.category] : "all-rounder";
}
