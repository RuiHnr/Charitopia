import { CATEGORIES, type Category, type GlobeData, type Organization } from "./types.ts";

/** How many organization tiles the row shows before "All organizations". */
export const ORGANIZATION_ROW_LIMIT = 8;

export type OrganizationTile = {
  id: string;
  name: string;
  logo?: Organization["logo"];
  /** Used when a logo is missing or fails to load. */
  initials: string;
  /** What reaches projects after the admin share (GLOSSARY: Project share). */
  projectSharePct: number;
  /** The category most of its projects belong to, for the tile's category pill. Null without projects. */
  category: Category | null;
};

/** 100 − admin share, rounded to the 2 decimals the published figures have, so 87.03999999999999 reads 87.04. */
export function projectSharePct(adminSharePct: number): number {
  return Number((100 - adminSharePct).toFixed(2));
}

/** "Deutsche Welthungerhilfe e.V." → "DW": first letters of the first two real words. */
export function organizationInitials(name: string): string {
  // Words must start with two letters, which drops legal suffixes like "e.V.".
  const words = name.split(/[\s-]+/).filter((w) => /^\p{L}{2}/u.test(w));
  return words
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");
}

/** Tiles in data order: the caller passes organizations already filtered and ordered (browse.ts). */
export function toOrganizationTiles(data: GlobeData, limit = ORGANIZATION_ROW_LIMIT): OrganizationTile[] {
  return data.organizations.slice(0, limit).map((o) => {
    const projects = data.projects.filter((p) => p.organizationId === o.id);
    const counts = CATEGORIES.map((c) => projects.filter((p) => p.category === c).length);
    const max = Math.max(...counts);
    return {
      id: o.id,
      name: o.name,
      ...(o.logo ? { logo: o.logo } : {}),
      initials: organizationInitials(o.name),
      projectSharePct: projectSharePct(o.adminSharePct),
      // indexOf picks the first category on a tie, so the pill is stable across loads.
      category: max > 0 ? CATEGORIES[counts.indexOf(max)]! : null,
    };
  });
}
