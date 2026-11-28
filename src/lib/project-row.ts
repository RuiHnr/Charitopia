import type { Category, GlobeData } from "./types.ts";

/** One project in the side panel (GLOSSARY: Project tile). */
export type ProjectTile = {
  id: string;
  title: string;
  organizationName: string;
  country: string;
  category: Category;
  /** The organization's admin share: every project donation passes its headquarters. */
  adminSharePct: number;
  funded: boolean;
};

/** Tiles in data order: the caller passes projects already filtered and sorted (browse.ts). */
export function toProjectTiles(data: GlobeData, fundedProjectIds: ReadonlySet<string> = new Set()): ProjectTile[] {
  const organizations = new Map(data.organizations.map((o) => [o.id, o]));
  return data.projects.flatMap((p) => {
    const organization = organizations.get(p.organizationId);
    // A project whose organization is filtered out has no headquarters to fly through; skip it.
    if (!organization) return [];
    return [{
      id: p.id,
      title: p.title,
      organizationName: organization.name,
      country: p.country,
      category: p.category,
      adminSharePct: organization.adminSharePct,
      funded: fundedProjectIds.has(p.id),
    }];
  });
}
