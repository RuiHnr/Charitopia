// What the globe and the side panel show: the recommendation filter, then the donor's chosen
// categories, then the sort. One function so pins, headquarters, organization tiles and project
// tiles can never disagree. Pure, so it is easy to test.
import { angleBetween, type LatLng } from "./flow.ts";
import { handOrder, orderByCategories, recommend } from "./recommendation.ts";
import type { Category, GlobeData, ProfileBuilding } from "./types.ts";

/** The side panel's tab; the globe follows it (ADR 0004). */
export type BrowseView = "organizations" | "projects";

export const BROWSE_SORTS = ["recommended", "name", "admin-share"] as const;
export type BrowseSort = (typeof BROWSE_SORTS)[number];

export type BrowseOptions = {
  recommendationOn: boolean;
  /** Empty means every category. */
  categories: readonly Category[];
  sort: BrowseSort;
  /** The donor origin: in the recommended sort, nearer projects and organizations break ties. */
  origin: LatLng;
};

/** What the donor picked in the filter popover. */
export type FilterChoice = { kind: "all" } | { kind: "recommended" } | { kind: "category"; category: Category };
export type FilterState = { recommendationOn: boolean; categories: Category[] };

/**
 * The filter after a choice (ADR 0005). Chosen categories replace the recommendation filter while any
 * is chosen; unchecking the last one goes back to Recommended. Only the All button shows everything,
 * because the twist promises "your utopia" and an empty selection is no request to leave it.
 */
export function chooseFilter(state: Readonly<FilterState>, choice: FilterChoice): FilterState {
  if (choice.kind === "all") return { recommendationOn: false, categories: [] };
  if (choice.kind === "recommended") return { recommendationOn: true, categories: [] };
  // With Recommended on no category is checked, so a click starts a fresh selection.
  const current = state.recommendationOn ? [] : state.categories;
  const categories = current.includes(choice.category)
    ? current.filter((c) => c !== choice.category)
    : [...current, choice.category];
  return categories.length ? { recommendationOn: false, categories } : { recommendationOn: true, categories: [] };
}

/** Keeps projects in `categories` and the organizations that still have one of them. */
export function filterByCategories(data: GlobeData, categories: readonly Category[]): GlobeData {
  if (categories.length === 0) return data;
  const projects = data.projects.filter((p) => categories.includes(p.category));
  const organizationIds = new Set(projects.map((p) => p.organizationId));
  return { organizations: data.organizations.filter((o) => organizationIds.has(o.id)), projects };
}

/**
 * `recommended`: the donor's hand order, even with the filter off (featured order without hands);
 * within a category the nearest to the donor origin come first (organizations by headquarters).
 * `name`: A to Z. `admin-share`: lowest admin share first; a project uses its organization's.
 * Sorts are stable, so the recommended order breaks ties.
 */
export function sortGlobeData(data: GlobeData, hands: readonly ProfileBuilding[] | null, sort: BrowseSort, origin: LatLng): GlobeData {
  if (sort === "recommended") return orderByCategories(nearestFirst(data, origin), handOrder(data, hands), false);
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

/** Nearest to `origin` first. orderByCategories sorts stably, so this order breaks its ties. */
function nearestFirst(data: GlobeData, origin: LatLng): GlobeData {
  const away = (at: LatLng) => angleBetween(origin, at);
  return {
    organizations: [...data.organizations].sort((a, b) => away(a.headquarters) - away(b.headquarters)),
    projects: [...data.projects].sort((a, b) => away(a) - away(b)),
  };
}

export function browse(data: GlobeData, hands: readonly ProfileBuilding[] | null, options: BrowseOptions): GlobeData {
  const recommended = recommend(data, hands, options.recommendationOn);
  return sortGlobeData(filterByCategories(recommended, options.categories), hands, options.sort, options.origin);
}
