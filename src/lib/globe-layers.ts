import type { GlobeData, GlobeLayers } from "./types.ts";

export function toGlobeLayers(data: GlobeData): GlobeLayers {
  const organizationNames = new Map(data.organizations.map((o) => [o.id, o.name]));

  const pins = data.projects.map((p) => ({
    id: p.id,
    lat: p.lat,
    lng: p.lng,
    label: `${p.title} · ${organizationNames.get(p.organizationId)}`,
    colorToken: `--cat-${p.category}` as const,
  }));

  const headquarters = data.organizations.map((o) => ({
    id: o.id,
    lat: o.headquarters.lat,
    lng: o.headquarters.lng,
    label: `${o.name} · Headquarters, ${o.headquarters.city} · ${o.adminSharePct}% admin share`,
  }));

  return { pins, headquarters };
}
