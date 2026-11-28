import type { DonorState, GlobeData, GlobeLayers } from "./types.ts";
import { formatPct } from "./format.ts";

type Given = Pick<DonorState, "givenByProjectEur" | "givenByOrganizationEur">;
const NOTHING_GIVEN: Given = { givenByProjectEur: {}, givenByOrganizationEur: {} };

/** `given`: the donor's euros per project and per organization; markers grow with them. */
export function toGlobeLayers(data: GlobeData, given: Given = NOTHING_GIVEN): GlobeLayers {
  const organizationNames = new Map(data.organizations.map((o) => [o.id, o.name]));

  const pins = data.projects.map((p) => {
    const givenEur = given.givenByProjectEur[p.id] ?? 0;
    return {
      id: p.id,
      lat: p.lat,
      lng: p.lng,
      label: `${p.title} · ${organizationNames.get(p.organizationId)}`,
      colorToken: `--cat-${p.category}` as const,
      funded: givenEur > 0,
      givenEur,
    };
  });

  const headquarters = data.organizations.map((o) => ({
    id: o.id,
    lat: o.headquarters.lat,
    lng: o.headquarters.lng,
    label: `${o.name} · ${o.headquarters.basis?.kind === "distributed-office" ? "Global office (distributed headquarters)" : o.headquarters.basis?.kind === "mailing-address" ? "Mailing address (representative city)" : "Headquarters"}, ${o.headquarters.city} · ${formatPct(o.adminSharePct)} admin share`,
    givenEur: given.givenByOrganizationEur[o.id] ?? 0,
  }));

  return { pins, headquarters };
}
