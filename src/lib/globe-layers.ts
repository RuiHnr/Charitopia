import { targetKey, type DonationTarget } from "./allocation.ts";
import type { BrowseView } from "./browse.ts";
import type { DonorState, GlobeData, GlobeLayers } from "./types.ts";
import { formatPct } from "./format.ts";

type Given = Pick<DonorState, "givenByProjectEur" | "givenByOrganizationEur">;
const NOTHING_GIVEN: Given = { givenByProjectEur: {}, givenByOrganizationEur: {} };

/** `given`: the donor's dollars per project and per organization; markers grow with them. */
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

/**
 * The globe follows the side panel's tab (ADR 0004): Projects shows pins, Organizations shows
 * headquarters. The other kind still shows where it matters: the target whose card is open (a
 * temporary pin, gone again on close), targets with coins in the allocation, and funded projects,
 * so money on the globe always has a visible destination.
 */
export function scopeLayers(
  layers: GlobeLayers,
  view: BrowseView,
  keep: { selected: DonationTarget | null; allocatedKeys: ReadonlySet<string> },
): GlobeLayers {
  const kept = (target: DonationTarget) =>
    (keep.selected?.kind === target.kind && keep.selected.id === target.id) || keep.allocatedKeys.has(targetKey(target));
  return {
    pins: view === "projects" ? layers.pins : layers.pins.filter((p) => p.funded || kept({ kind: "project", id: p.id })),
    headquarters: view === "organizations" ? layers.headquarters : layers.headquarters.filter((h) => kept({ kind: "organization", id: h.id })),
  };
}
