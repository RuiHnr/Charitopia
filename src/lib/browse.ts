// What the globe and the side panel show: the recommendation filter, then the donor's chosen
// categories, then the sort. One function so pins, headquarters, organization tiles and project
// tiles can never disagree. Pure, so it is easy to test.
import { handOrder, orderByCategories, recommend } from "./recommendation.ts";
import type { Category, GlobeData, PlacedHand } from "./types.ts";

/** The side panel's tab; the globe follows it (ADR 0004). */
export type BrowseView = "organizations" | "projects";

export const BROWSE_SORTS = ["recommended", "name", "admin-share"] as const;
export type BrowseSort = (typeof BROWSE_SORTS)[number];

export type BrowseOptions = {
  recommendationOn: boolean;
  /** Empty means every category. */
  categories: readonly Category[];
  sort: BrowseSort;
};

/** Keeps projects in `categories` and the organizations that still have one of them. */
export function filterByCategories(data: GlobeData, categories: readonly Category[]): GlobeData {
  if (categories.length === 0) return data;
  const projects = data.projects.filter((p) => categories.includes(p.category));
  const organizationIds = new Set(projects.map((p) => p.organizationId));
  return { organizations: data.organizations.filter((o) => organizationIds.has(o.id)), projects };
}

/**
 * `recommended`: the donor's hand order, even with the filter off (featured order without hands).
 * `name`: A to Z. `admin-share`: lowest admin share first; a project uses its organization's.
 * Sorts are stable, so the recommended order breaks ties.
 */
export function sortGlobeData(data: GlobeData, hands: readonly PlacedHand[] | null, sort: BrowseSort): GlobeData {
  if (sort === "recommended") return orderByCategories(data, handOrder(data, hands), false);
  if (sort === "name") {
    return {
      organizations: [...data.organizations].sort((a, b) => a.name.localeCompare(b.name)),
      projects: [...data.projects].sort((a, b) => a.title.localeCompare(b.title)),
    };
  }
  const adminShare = new Map(data.organizations.map((o) => [o.id, o.adminSharePct]));
  const share = (organizationId: string) => adminShare.get(organizationId) ?? Infinity;
  return {
    organizations: [...data.organizations].sort((a, b) => a.adminSharePct - b.adminSharePct),
    projects: [...data.projects].sort((a, b) => share(a.organizationId) - share(b.organizationId)),
  };
}

export function browse(data: GlobeData, hands: readonly PlacedHand[] | null, options: BrowseOptions): GlobeData {
  const recommended = recommend(data, hands, options.recommendationOn);
  return sortGlobeData(filterByCategories(recommended, options.categories), hands, options.sort);
}
