// The recommendation filter (GLOSSARY): picks and orders what the globe and the organization row
// show, from the buildings (tokens) the donor placed in the intro; only their categories count, never
// where they stand, so old profiles without a place recommend the same way. Pure, so it is easy to test.
import { CATEGORIES, type Category, type GlobeData, type ProfileBuilding } from "./types.ts";

export type HandCounts = Record<Category, number>;

export function countHands(hands: readonly ProfileBuilding[]): HandCounts {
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
 * ties). With no tokens, or an equal count on every category that has any (five hands on five
 * buildings: the World Hugger), there is no preference to follow, so every category is shown in
 * featured order. A single category with tokens is a clear preference, not a tie.
 */
export function rankCategories(counts: HandCounts, data: GlobeData): Category[] {
  const featured = featuredOrder(data);
  const used = CATEGORIES.map((c) => counts[c]).filter((v) => v > 0);
  const noPreference = used.length === 0 || (used.length > 1 && used.every((v) => v === used[0]));
  if (noPreference) return featured;
  return featured.filter((c) => counts[c] > 0).sort((a, b) => counts[b] - counts[a]);
}

/**
 * The globe data the donor sees. `hands` null means no intro result yet. Filtered categories drop
 * their pins and every organization left without a pin; organizations rank by their best category,
 * then by how many recommended projects they have. Sorts are stable, so data order breaks any tie.
 */
export function recommend(data: GlobeData, hands: readonly ProfileBuilding[] | null, filterOn: boolean): GlobeData {
  let ranked = rankCategories(countHands(filterOn && hands ? hands : []), data);
  // Hands only on categories without projects would leave an empty globe; show everything instead.
  if (!data.projects.some((p) => ranked.includes(p.category))) ranked = featuredOrder(data);
  return orderByCategories(data, ranked, ranked.length < CATEGORIES.length);
}

/**
 * Projects in `ranked` category order (others dropped), organizations by their best category, then
 * by how many of those projects they have. `dropUnmatched` also drops organizations left without a
 * project; otherwise they stay, last. Sorts are stable, so data order breaks any tie.
 */
export function orderByCategories(data: GlobeData, ranked: readonly Category[], dropUnmatched: boolean): GlobeData {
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
    .filter((s) => !dropUnmatched || s.count > 0)
    .sort((a, b) => (a.best === b.best ? b.count - a.count : a.best - b.best))
    .map((s) => s.organization);

  return { organizations, projects };
}

/** Every category, the donor's hand order first (most hands first), then the rest in featured order. */
export function handOrder(data: GlobeData, hands: readonly ProfileBuilding[] | null): Category[] {
  const preferred = rankCategories(countHands(hands ?? []), data);
  return [...preferred, ...rankCategories(countHands([]), data).filter((c) => !preferred.includes(c))];
}
