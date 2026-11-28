// The recommendation filter (GLOSSARY): picks and orders what the globe and the organization row
// show, from the helping hands (tokens) the donor placed in the intro. Pure, so it is easy to test.
import { CATEGORIES, type Category, type GlobeData, type PlacedHand } from "./types.ts";

export type HandCounts = Record<Category, number>;

export function countHands(hands: readonly PlacedHand[]): HandCounts {
  const counts = Object.fromEntries(CATEGORIES.map((c) => [c, 0])) as HandCounts;
  for (const { category } of hands) counts[category] += 1;
  return counts;
}

/**
 * Every category, most projects first. There is no editorial "featured" flag in the data yet, so the
 * score is how much the donor could fund there; ties keep the fixed CATEGORIES order.
 */
// TODO(hackathon): featured score = project count per category until the data carries a real one.
function featuredOrder(data: GlobeData): Category[] {
  const projectCount = (c: Category) => data.projects.filter((p) => p.category === c).length;
  return [...CATEGORIES].sort((a, b) => projectCount(b) - projectCount(a));
}

/**
 * The categories to show, in order: those with tokens, most tokens first (featured score breaks
 * ties). With no tokens, or the same count everywhere, there is no preference to follow, so every
 * category is shown in featured order (this replaces the old All-Rounder rule).
 */
export function rankCategories(counts: HandCounts, data: GlobeData): Category[] {
  const featured = featuredOrder(data);
  const values = CATEGORIES.map((c) => counts[c]);
  if (values.every((v) => v === values[0])) return featured;
  return featured.filter((c) => counts[c] > 0).sort((a, b) => counts[b] - counts[a]);
}

/**
 * The globe data the donor sees. `hands` null means no intro result yet. Filtered categories drop
 * their pins and every organization left without a pin; organizations rank by their best category,
 * then by how many recommended projects they have. Sorts are stable, so data order breaks any tie.
 */
export function recommend(data: GlobeData, hands: readonly PlacedHand[] | null, filterOn: boolean): GlobeData {
  let ranked = rankCategories(countHands(filterOn && hands ? hands : []), data);
  // Hands only on categories without projects would leave an empty globe; show everything instead.
  if (!data.projects.some((p) => ranked.includes(p.category))) ranked = featuredOrder(data);
  const filtered = ranked.length < CATEGORIES.length;
  const rank = new Map(ranked.map((c, i) => [c, i]));

  const projects = data.projects
    .filter((p) => rank.has(p.category))
    .sort((a, b) => rank.get(a.category)! - rank.get(b.category)!);

  const scored = data.organizations.map((o) => {
    const own = projects.filter((p) => p.organizationId === o.id);
    const best = own.length > 0 ? Math.min(...own.map((p) => rank.get(p.category)!)) : Infinity;
    return { organization: o, best, count: own.length };
  });
  const organizations = scored
    // Off or in fallback, an organization without projects still shows (last); filtered, it can't match.
    .filter((s) => !filtered || s.count > 0)
    .sort((a, b) => (a.best === b.best ? b.count - a.count : a.best - b.best))
    .map((s) => s.organization);

  return { organizations, projects };
}
