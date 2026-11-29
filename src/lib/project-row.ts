import { projectSharePct } from "./format.ts";
import { organizationInitials } from "./organization-row.ts";
import type { Category, GlobeData, Organization } from "./types.ts";

/** One project in the side panel (GLOSSARY: Project tile). */
export type ProjectTile = {
  id: string;
  title: string;
  organizationName: string;
  /** The tile shows its organization's logo, or these initials when the logo is missing or fails. */
  logo?: Organization["logo"];
  initials: string;
  country: string;
  category: Category;
  /** The organization's project share: every project donation passes its headquarters first. */
  projectSharePct: number;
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
      ...(organization.logo ? { logo: organization.logo } : {}),
      initials: organizationInitials(organization.name),
      country: p.country,
      category: p.category,
      projectSharePct: projectSharePct(organization.adminSharePct),
      funded: fundedProjectIds.has(p.id),
    }];
  });
}
