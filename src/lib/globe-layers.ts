import type { GlobeData, GlobeLayers } from "./types.ts";
import { formatPct } from "./format.ts";

/** `fundedProjectIds`: projects the donor has already sent money to; their pins render bigger and in full colour. */
export function toGlobeLayers(data: GlobeData, fundedProjectIds: ReadonlySet<string> = new Set()): GlobeLayers {
  const organizationNames = new Map(data.organizations.map((o) => [o.id, o.name]));

  const pins = data.projects.map((p) => ({
    id: p.id,
    lat: p.lat,
    lng: p.lng,
    label: `${p.title} · ${organizationNames.get(p.organizationId)}`,
    colorToken: `--cat-${p.category}` as const,
    funded: fundedProjectIds.has(p.id),
  }));

  const headquarters = data.organizations.map((o) => ({
    id: o.id,
    lat: o.headquarters.lat,
    lng: o.headquarters.lng,
    label: `${o.name} · ${o.headquarters.basis?.kind === "distributed-office" ? "Global office (distributed headquarters)" : o.headquarters.basis?.kind === "mailing-address" ? "Mailing address (representative city)" : "Headquarters"}, ${o.headquarters.city} · ${formatPct(o.adminSharePct)} admin share`,
  }));

  return { pins, headquarters };
}
