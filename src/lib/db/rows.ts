import type { Organization, Project } from "../types.ts";
import type { OrganizationRow, ProjectRow } from "./schema.ts";

// Domain objects are nested; table rows are flat. These two pairs are the only place that knows both shapes.

export function organizationFromRow(r: OrganizationRow): Organization {
  return {
    id: r.id,
    name: r.name,
    websiteUrl: r.websiteUrl,
    ...(r.logoPath && r.logoSource ? { logo: { src: r.logoPath, source: r.logoSource } } : {}),
    headquarters: {
      city: r.hqCity, country: r.hqCountry, lat: r.hqLat, lng: r.hqLng,
      ...(r.hqBasis && r.hqBasisSource ? { basis: { kind: r.hqBasis, source: r.hqBasisSource } } : {}),
    },
    adminSharePct: r.adminSharePct,
    adminShareSource: r.adminShareSource,
  };
}

export function organizationToRow(o: Organization): OrganizationRow {
  return {
    id: o.id,
    name: o.name,
    websiteUrl: o.websiteUrl,
    logoPath: o.logo?.src ?? null,
    logoSource: o.logo?.source ?? null,
    hqCity: o.headquarters.city,
    hqCountry: o.headquarters.country,
    hqLat: o.headquarters.lat,
    hqLng: o.headquarters.lng,
    hqBasis: o.headquarters.basis?.kind ?? null,
    hqBasisSource: o.headquarters.basis?.source ?? null,
    adminSharePct: o.adminSharePct,
    adminShareSource: o.adminShareSource,
  };
}

export function projectFromRow(r: ProjectRow): Project {
  return {
    id: r.id,
    organizationId: r.organizationId,
    title: r.title,
    country: r.country,
    lat: r.lat,
    lng: r.lng,
    category: r.category,
    impactUnit: { amountEur: r.impactAmountEur, label: r.impactLabel, source: r.impactSource },
    source: r.source,
  };
}

export function projectToRow(p: Project): ProjectRow {
  return {
    id: p.id,
    organizationId: p.organizationId,
    title: p.title,
    country: p.country,
    lat: p.lat,
    lng: p.lng,
    category: p.category,
    impactAmountEur: p.impactUnit.amountEur,
    impactLabel: p.impactUnit.label,
    impactSource: p.impactUnit.source,
    source: p.source,
  };
}
