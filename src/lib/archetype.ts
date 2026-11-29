import type { ArchetypeId, Category, ProfileBuilding } from "./types.ts";

export const BUILDINGS_PER_INTRO = 5;
/** No more than this many buildings of one type, so a single type can't take all five. */
export const MAX_PER_CATEGORY = 3;

const ARCHETYPE_BY_CATEGORY: Record<Category, ArchetypeId> = {
  education: "educator",
  environment: "guardian",
  animals: "protector",
  health: "healer",
  community: "neighbor",
  emergency: "first-responder",
};

/**
 * The archetype is the category the donor built most (concept.md › Archetype). A tie goes to the
 * category whose earliest *remaining* building was placed first; removed buildings don't count. If no
 * category has 2 or more buildings, the donor spread their help: the World Hugger. Where the buildings
 * stand never matters, so old profiles without a place derive the same way.
 */
export function deriveArchetype(buildings: readonly ProfileBuilding[]): ArchetypeId {
  const tally = new Map<Category, { count: number; first: number }>();
  for (const { category, placedAt } of buildings) {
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
