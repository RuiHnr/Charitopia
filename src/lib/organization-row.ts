import { CATEGORIES, type Category, type GlobeData, type Organization } from "./types.ts";

/** How many organization tiles the row shows before "All organizations". */
export const ORGANIZATION_ROW_LIMIT = 8;

export type OrganizationTile = {
  id: string;
  name: string;
  logo?: Organization["logo"];
  /** Used when a logo is missing or fails to load. */
  initials: string;
  adminSharePct: number;
  /** The category most of its projects belong to, for the tile's ring. Null without projects. */
  category: Category | null;
};

/** "Deutsche Welthungerhilfe e.V." → "DW": first letters of the first two real words. */
export function organizationInitials(name: string): string {
  // Words must start with two letters, which drops legal suffixes like "e.V.".
  const words = name.split(/[\s-]+/).filter((w) => /^\p{L}{2}/u.test(w));
  return words
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");
}

/** Tiles in data order: the caller passes organizations already picked and ordered (recommendation.ts). */
export function toOrganizationTiles(
  data: GlobeData,
  limit = ORGANIZATION_ROW_LIMIT,
  selectedTypes: Category | readonly Category[] | null = null,
): OrganizationTile[] {
  // Use the caller's recommended projects so the manual choice intersects with recommendations.
  // Match any project category, and filter before limiting so later organizations remain reachable.
  const categories = selectedTypes === null ? null : typeof selectedTypes === "string" ? [selectedTypes] : selectedTypes;
  const matchingIds = categories === null ? null : new Set(
    data.projects.filter((project) => categories.includes(project.category)).map((project) => project.organizationId),
  );
  return data.organizations.filter((organization) => matchingIds === null || matchingIds.has(organization.id)).slice(0, limit).map((o) => {
    const projects = data.projects.filter((p) => p.organizationId === o.id);
    const counts = CATEGORIES.map((c) => projects.filter((p) => p.category === c).length);
    const max = Math.max(...counts);
    return {
      id: o.id,
      name: o.name,
      ...(o.logo ? { logo: o.logo } : {}),
      initials: organizationInitials(o.name),
      adminSharePct: o.adminSharePct,
      // indexOf picks the first category on a tie, so the ring is stable across loads.
      category: max > 0 ? CATEGORIES[counts.indexOf(max)]! : null,
    };
  });
}
