// The spread (GLOSSARY, ADR 0007): markers that would overlap on screen at the current zoom are
// pushed slightly apart, so every pin and headquarters stays visible and can take a coin.
import { targetKey } from "./allocation.ts";
import type { LatLng } from "./flow.ts";
import { headquartersSizePx, pinSizePx } from "./pin-size.ts";
import type { GlobeData, GlobeLayers } from "./types.ts";

export type SpreadMarker = LatLng & {
  /** Unique across pins and headquarters, e.g. a target key. */
  key: string;
  /** The marker's on-screen diameter. */
  sizePx: number;
};

/** Breathing room between two spread markers, so their rings don't touch. */
const GAP_PX = 6;
/** Each pass resolves every overlapping pair; a few passes settle the knock-on pushes in a group. */
const MAX_PASSES = 60;
const RAD = Math.PI / 180;
/** globe.gl's default camera field of view. */
const FOV_DEG = 50;
/**
 * Each zoom step is this much further out than the one before (altitude in globe radii above the
 * surface): fine enough that the spread's camera stays close to the real one at any zoom (near the
 * rim a small difference squeezes markers a lot), coarse enough that markers settle a few times
 * during a zoom rather than on every frame. Further out than the last step, the globe is too small to
 * fit every marker anyway.
 */
const ZOOM_STEP_RATIO = 1.15;
const FURTHEST_STEP_ALTITUDE = 5;
/**
 * The view centre snaps to a grid that scales with the zoom (degrees per globe radius of altitude):
 * turning the globe moves markers only now and then, and close up the snap stays small next to the
 * few degrees in view.
 */
const CENTRE_GRID_PER_ALTITUDE = 2;
const MIN_CENTRE_GRID_DEG = 0.25;
const MAX_CENTRE_GRID_DEG = 10;
/** Keeps the view's "north" defined: the camera never looks straight down a pole for the spread. */
const MAX_CENTRE_LAT = 80;

/**
 * The camera the spread lays markers out for: a snapped view centre, the zoom step's altitude (globe
 * radii above the surface) and the view's height in pixels.
 */
export type SpreadView = LatLng & { altitude: number; heightPx: number };

/**
 * The spread view for this camera, at any zoom: zoomed in, the spread pushes only the neighbours
 * that still overlap, and only a little. Snapped to zoom steps and a grid of view centres, so markers
 * move when the camera crosses a step or turns a good way, not on every frame. Each step uses its
 * furthest altitude, so markers stay apart anywhere inside it. Null only without a view to lay out for.
 */
export function spreadView(pov: LatLng & { altitude: number }, heightPx: number): SpreadView | null {
  if (heightPx <= 0 || !(pov.altitude > 0)) return null;
  const step = Math.ceil(Math.log(pov.altitude) / Math.log(ZOOM_STEP_RATIO));
  const altitude = Math.min(FURTHEST_STEP_ALTITUDE, ZOOM_STEP_RATIO ** step);
  const grid = Math.min(MAX_CENTRE_GRID_DEG, Math.max(MIN_CENTRE_GRID_DEG, altitude * CENTRE_GRID_PER_ALTITUDE));
  const snap = (deg: number) => Math.round(deg / grid) * grid;
  return {
    lat: Math.max(-MAX_CENTRE_LAT, Math.min(MAX_CENTRE_LAT, snap(pov.lat))),
    lng: ((snap(pov.lng) % 360) + 540) % 360 - 180,
    altitude,
    heightPx,
  };
}

type Vec = [number, number, number];
const toVec = ({ lat, lng }: LatLng): Vec => [
  Math.cos(lat * RAD) * Math.cos(lng * RAD),
  Math.cos(lat * RAD) * Math.sin(lng * RAD),
  Math.sin(lat * RAD),
];
const dot = (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/**
 * A pinhole camera like globe.gl's, looking at the view centre: lat/lng to screen pixels from the
 * centre and back. Only the side facing the camera can be projected.
 */
function cameraFor(view: SpreadView) {
  const centre = toVec(view);
  const east: Vec = [-Math.sin(view.lng * RAD), Math.cos(view.lng * RAD), 0];
  const north: Vec = [
    -Math.sin(view.lat * RAD) * Math.cos(view.lng * RAD),
    -Math.sin(view.lat * RAD) * Math.sin(view.lng * RAD),
    Math.cos(view.lat * RAD),
  ];
  const distance = 1 + view.altitude; // camera to globe centre, in globe radii
  const focal = view.heightPx / 2 / Math.tan((FOV_DEG / 2) * RAD);
  return {
    /** In front of the horizon, so the camera can see it (a marker pushed past the rim lands on it). */
    faces: (p: LatLng) => dot(toVec(p), centre) > 1 / distance,
    toScreen(p: LatLng): [number, number] {
      const v = toVec(p);
      const depth = distance - dot(v, centre);
      return [(focal * dot(v, east)) / depth, (focal * dot(v, north)) / depth];
    },
    fromScreen([x, y]: [number, number]): LatLng {
      // Solves r = focal·sinθ / (distance − cosθ) for θ, the angle from the view centre.
      const r = Math.hypot(x, y);
      if (r < 1e-9) return { lat: view.lat, lng: view.lng };
      const hyp = Math.hypot(focal, r);
      const theta = Math.asin(Math.min(1, (r * distance) / hyp)) - Math.atan2(r, focal);
      const [ux, uy] = [x / r, y / r];
      const v = [0, 1, 2].map(
        (i) => Math.cos(theta) * centre[i]! + Math.sin(theta) * (ux * east[i]! + uy * north[i]!),
      ) as Vec;
      return { lat: Math.asin(Math.max(-1, Math.min(1, v[2]))) / RAD, lng: Math.atan2(v[1], v[0]) / RAD };
    },
  };
}

/** A stable direction for two markers on the exact same spot, so the result never depends on luck. */
function angleFor(seed: string): number {
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i++) hash = Math.imul(hash ^ seed.charCodeAt(i), 16777619);
  return ((hash >>> 0) / 2 ** 32) * 2 * Math.PI;
}

/**
 * Shown location per marker key. Markers facing the camera that would overlap on screen move apart
 * equally (no priority), only as far as they must; everything else keeps its true location, as does
 * every marker when there's no spread view. The same input always gives the same output.
 */
export function spreadMarkers(markers: readonly SpreadMarker[], view: SpreadView | null): Map<string, LatLng> {
  const shown = new Map<string, LatLng>(markers.map((m) => [m.key, { lat: m.lat, lng: m.lng }]));
  if (!view) return shown;
  const camera = cameraFor(view);
  // Sorted, so the input order can't change who gets pushed where.
  const items = markers
    .filter((m) => camera.faces(m))
    .sort((a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0))
    .map((m) => ({ key: m.key, sizePx: m.sizePx, xy: camera.toScreen(m), moved: false }));
  for (let pass = 0; pass < MAX_PASSES; pass++) {
    let moved = false;
    items.forEach((a, i) => {
      for (const b of items.slice(i + 1)) {
        const dx = b.xy[0] - a.xy[0];
        const dy = b.xy[1] - a.xy[1];
        const dist = Math.hypot(dx, dy);
        const need = (a.sizePx + b.sizePx) / 2 + GAP_PX;
        if (dist >= need) continue;
        const angle = angleFor(`${a.key}|${b.key}`);
        const [ux, uy] = dist > 1e-6 ? [dx / dist, dy / dist] : [Math.cos(angle), Math.sin(angle)];
        // Half the overlap each, plus a hair so floating point can't leave them touching.
        const half = (need - dist) / 2 + 1e-3;
        a.xy = [a.xy[0] - ux * half, a.xy[1] - uy * half];
        b.xy = [b.xy[0] + ux * half, b.xy[1] + uy * half];
        a.moved = b.moved = moved = true;
      }
    });
    if (!moved) break;
  }
  for (const item of items) if (item.moved) shown.set(item.key, camera.fromScreen(item.xy));
  return shown;
}

const projectKey = (id: string) => targetKey({ kind: "project", id });
const organizationKey = (id: string) => targetKey({ kind: "organization", id });

/** Every pin and headquarters as a spread marker, keyed by target key, at its current size. */
export function layerMarkers(layers: GlobeLayers): SpreadMarker[] {
  return [
    ...layers.pins.map((p) => ({ key: projectKey(p.id), lat: p.lat, lng: p.lng, sizePx: pinSizePx(p.givenEur) })),
    ...layers.headquarters.map((h) => ({ key: organizationKey(h.id), lat: h.lat, lng: h.lng, sizePx: headquartersSizePx(h.givenEur) })),
  ];
}

/** The layers with every marker moved to its shown location; markers without one stay put. */
export function placeLayers(layers: GlobeLayers, shownAt: ReadonlyMap<string, LatLng>): GlobeLayers {
  return {
    pins: layers.pins.map((p) => ({ ...p, ...shownAt.get(projectKey(p.id)) })),
    headquarters: layers.headquarters.map((h) => ({ ...h, ...shownAt.get(organizationKey(h.id)) })),
  };
}

/** The data with projects and headquarters at their shown locations, so a flight lands on the shown marker. */
export function placeData(data: GlobeData, shownAt: ReadonlyMap<string, LatLng>): GlobeData {
  return {
    organizations: data.organizations.map((o) => {
      const at = shownAt.get(organizationKey(o.id));
      return at ? { ...o, headquarters: { ...o.headquarters, ...at } } : o;
    }),
    projects: data.projects.map((p) => ({ ...p, ...shownAt.get(projectKey(p.id)) })),
  };
}
