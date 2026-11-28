import type { Category, GlobeData, Organization } from "./types.ts";

export type SearchResult =
  | { kind: "project"; id: string; name: string; detail: string; category: Category; lat: number; lng: number }
  | { kind: "organization"; id: string; name: string; detail: string; lat: number; lng: number };

/** Lowercase without accents: donors type "bogota" on a plain keyboard. */
function fold(text: string): string {
  return text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
}

/** Shared by name search and the complete organization list, including qualified routing offices. */
export function organizationSearchResult(o: Organization): SearchResult {
  const basis = o.headquarters.basis?.kind;
  const place = basis === "distributed-office" ? "Global office (distributed headquarters)" : basis === "mailing-address" ? "Mailing address" : "Organization";
  return {
    kind: "organization", id: o.id, name: o.name,
    detail: `${place} · ${o.headquarters.city}, ${o.headquarters.country}`,
    lat: o.headquarters.lat, lng: o.headquarters.lng,
  };
}

/** Organizations and projects whose name contains `query`; organizations fly to their headquarters. */
export function searchGlobe(data: GlobeData, query: string, limit = 8): SearchResult[] {
  const q = fold(query.trim());
  if (!q) return [];
  const organizationNames = new Map(data.organizations.map((o) => [o.id, o.name]));

  const organizations: SearchResult[] = data.organizations
    .filter((o) => fold(o.name).includes(q))
    .map(organizationSearchResult);

  const projects: SearchResult[] = data.projects
    .filter((p) => fold(p.title).includes(q))
    .map((p) => ({
      kind: "project",
      id: p.id,
      name: p.title,
      detail: `${organizationNames.get(p.organizationId)} · ${p.country}`,
      category: p.category,
      lat: p.lat,
      lng: p.lng,
    }));

  // Stable sort: within each group, organizations stay ahead of projects, then data order.
  const startsWithQuery = (r: SearchResult) => (fold(r.name).startsWith(q) ? 0 : 1);
  return [...organizations, ...projects]
    .sort((a, b) => startsWithQuery(a) - startsWithQuery(b))
    .slice(0, limit);
}
