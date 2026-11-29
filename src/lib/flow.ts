import type { Review, ReviewRow } from "./review.ts";
import type { GlobeData } from "./types.ts";

// The money flow after "Send" (GLOSSARY: Flight): golden rivers from the donor origin to each headquarters,
// where the admin share drops off, then on to the projects. Pure data, so it is tested in node.

export type LatLng = { lat: number; lng: number };
export type View = LatLng & { altitude: number };

/** The default donor origin: flights start here unless the browser shares a live location (ADR 0006). */
export const MUNICH: LatLng = { lat: 48.137, lng: 11.575 };
/** Milliseconds for each step of the flow, in order: brisk, about four seconds once it flows. */
export const FLOW_TIMING = {
  /** Only if the origin isn't clearly on screen: the camera first brings the source into view. */
  approachMs: 900,
  toHeadquartersMs: 1000,
  /** At the headquarters: the admin share drops off. */
  pauseMs: 500,
  toProjectMs: 2500,
} as const;

/** The camera never zooms out past this while it follows the rivers: the globe stays large. */
export const FOLLOW_MAX_ALTITUDE = 2.2;
const FOLLOW_MIN_ALTITUDE = 1.3;

export type RiverLeg = {
  id: string;
  stage: "toHeadquarters" | "toProject";
  from: LatLng;
  to: LatLng;
  amountEur: number;
  widthPx: number;
  /** The course and its slow drift; draw it at a moment with `riverAt`. */
  shape: RiverShape;
  /** The course at rest. */
  points: LatLng[];
};

/** The admin share taken at one organization's headquarters, summed over its donations. */
export type AdminChip = { organizationId: string; at: LatLng; adminEur: number; adminSharePct: number };

export type Landing = { kind: "project" | "organization"; id: string };

export type ReceiptRow = {
  key: string;
  kind: "project" | "organization";
  title: string;
  organizationName: string;
  /** For an organization donation: the projects the organization spreads it across. */
  projectCount: number;
  amountEur: number;
  adminEur: number;
  adminSharePct: number;
  projectEur: number;
  /** "≈ 0.74 × school desk"; null for an organization donation (the organization decides). */
  impact: string | null;
};

/** One of the organization's projects the aura passes, `angleDeg` from the headquarters. */
export type AuraPin = { projectId: string; at: LatLng; angleDeg: number };

/**
 * After an organization donation lands at the headquarters, a wave spreads from it across the globe
 * and each of the organization's projects pulses as the front passes (nearest first).
 */
export type Aura = { organizationId: string; at: LatLng; pins: AuraPin[] };

export type FlowPlan = {
  /** Where the money starts: the donor origin when Send was pressed. */
  origin: LatLng;
  legs: RiverLeg[];
  chips: AdminChip[];
  landings: Landing[];
  auras: Aura[];
  receipt: { rows: ReceiptRow[]; total: Review["total"] };
};

const RAD = Math.PI / 180;
type Vec = [number, number, number];

const toVec = ({ lat, lng }: LatLng): Vec => [
  Math.cos(lat * RAD) * Math.cos(lng * RAD),
  Math.cos(lat * RAD) * Math.sin(lng * RAD),
  Math.sin(lat * RAD),
];
const toLatLng = ([x, y, z]: Vec): LatLng => ({ lat: Math.atan2(z, Math.hypot(x, y)) / RAD, lng: Math.atan2(y, x) / RAD });
const dot = (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/** Angle between two places, in degrees. */
/** Great-circle angle between two places, in degrees. */
export const angleBetween = (a: LatLng, b: LatLng) => Math.acos(Math.min(1, Math.max(-1, dot(toVec(a), toVec(b))))) / RAD;

/** Points along the shortest path on the globe, about every 2°, so the river hugs the surface. */
export function greatCircle(from: LatLng, to: LatLng, minSteps = 8): LatLng[] {
  const a = toVec(from);
  const b = toVec(to);
  const omega = Math.acos(Math.min(1, Math.max(-1, dot(a, b))));
  const steps = Math.max(minSteps, Math.ceil(omega / RAD / 2));
  if (omega < 1e-9) return [from, to];
  const points: LatLng[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const ka = Math.sin((1 - t) * omega) / Math.sin(omega);
    const kb = Math.sin(t * omega) / Math.sin(omega);
    points.push(i === 0 ? from : i === steps ? to : toLatLng([a[0] * ka + b[0] * kb, a[1] * ka + b[1] * kb, a[2] * ka + b[2] * kb]));
  }
  return points;
}

/** Small seeded PRNG (mulberry32) from a text seed, so a river is drawn the same way every time. */
function randomFrom(text: string): () => number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  let a = h >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** At most this share of a river's length sideways: a natural meander, never a squiggle. */
const MEANDER_SHARE = 0.08;
const MEANDER_MAX_DEG = 5;

/**
 * Layers of waves, big and slow ones carrying most of the swing and smaller, quicker ones adding
 * wiggles, each with its own random frequency and phase (a simple fractal noise). Nature isn't one
 * even wave. Short rivers keep only the big layers.
 */
const OCTAVES = [
  { minWaves: 0.6, maxWaves: 1.4, weight: 1 },
  { minWaves: 1.6, maxWaves: 2.8, weight: 0.55 },
  { minWaves: 3.4, maxWaves: 5.2, weight: 0.3 },
  { minWaves: 6, maxWaves: 8.5, weight: 0.1 },
] as const;

/** Gentle, never-repeating drift: periods of ~9 s to ~31 s, with no whole-number ratio between them. */
const DRIFT_RAD_PER_S = [0.2, 0.317, 0.523, 0.701] as const;
/** How far a river sways around its course while it flows, as a share of its allowed swing. */
const DRIFT_SHARE = 0.3;

/** Everything needed to draw one river at any moment: fixed course plus its slow, endless drift. */
export type RiverShape = {
  from: LatLng;
  to: LatLng;
  /** The straight path, sampled densely; the meander bends it sideways. */
  base: LatLng[];
  normal: Vec;
  amplitudeRad: number;
  /** Sideways offsets (−1..1) at evenly spaced control points; the ends are 0. */
  controls: { rest: number; drift: { phase: number; weight: number }[] }[];
};

/**
 * A river's course from `from` to `to`: fractal noise sampled at a handful of control points gives
 * the meander, and a Catmull-Rom spline through them keeps every bend round. `seed` (the leg id)
 * makes each river its own. Draw it at a moment with `riverAt`.
 */
export function riverShape(from: LatLng, to: LatLng, seed: string): RiverShape {
  const a = toVec(from);
  const b = toVec(to);
  const lengthDeg = Math.acos(Math.min(1, Math.max(-1, dot(a, b)))) / RAD;
  // Dense, so the spline renders as one continuous curve at any zoom.
  const base = greatCircle(from, to, Math.max(96, Math.ceil(lengthDeg * 4)));
  const normalRaw: Vec = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const normalLength = Math.hypot(...normalRaw);
  const normal: Vec = normalLength < 1e-9 ? [0, 0, 1] : [normalRaw[0] / normalLength, normalRaw[1] / normalLength, normalRaw[2] / normalLength];
  const amplitudeRad = lengthDeg < 1 || normalLength < 1e-9 ? 0 : Math.min(MEANDER_MAX_DEG, lengthDeg * MEANDER_SHARE) * RAD;

  const random = randomFrom(seed);
  // A river of 5° (Munich to Bonn) only gets the broad sweep; long ones get every layer of wiggles.
  const layers = OCTAVES.slice(0, lengthDeg < 10 ? 1 : lengthDeg < 25 ? 2 : OCTAVES.length);
  const waves = layers.map((o) => ({
    waves: o.minWaves + random() * (o.maxWaves - o.minWaves),
    phase: random() * Math.PI * 2,
    weight: o.weight * (0.6 + random() * 0.8),
  }));
  const strength = { waves: 0.5 + random(), phase: random() * Math.PI * 2 };
  const noise = (t: number) =>
    waves.reduce((sum, w) => sum + w.weight * Math.sin(w.waves * Math.PI * 2 * t + w.phase), 0) *
    (0.65 + 0.35 * Math.sin(strength.waves * Math.PI * 2 * t + strength.phase));

  // A few control points: big, calm bends like slow water, a few more on longer rivers.
  const count = Math.min(9, Math.max(4, Math.round(4 + lengthDeg / 12)));
  const rest = Array.from({ length: count }, (_, i) => {
    const t = i / (count - 1);
    return i === 0 || i === count - 1 ? 0 : Math.sin(Math.PI * t) ** 0.8 * noise(t);
  });
  const peak = Math.max(1e-9, ...rest.map(Math.abs));
  const controls = rest.map((r, i) => ({
    rest: (r / peak) * (1 - DRIFT_SHARE),
    drift:
      i === 0 || i === count - 1
        ? []
        : DRIFT_RAD_PER_S.map((_, k) => ({ phase: random() * Math.PI * 2, weight: (0.5 + random() * 0.5) / (k + 1) })),
    // Normalized below, so the sway stays within ±1 and rest + sway never needs clipping.
  }));
  return { from, to, base, normal, amplitudeRad, controls };
}

/** Uniform Catmull-Rom through evenly spaced values: round through every control point, no corners. */
function catmullRom(values: number[], t: number): number {
  const last = values.length - 1;
  const x = Math.min(last, Math.max(0, t * last));
  const i = Math.min(last - 1, Math.floor(x));
  const s = x - i;
  const p0 = values[Math.max(0, i - 1)] ?? 0;
  const p1 = values[i] ?? 0;
  const p2 = values[i + 1] ?? 0;
  const p3 = values[Math.min(last, i + 2)] ?? 0;
  return 0.5 * (2 * p1 + (-p0 + p2) * s + (2 * p0 - 5 * p1 + 4 * p2 - p3) * s * s + (-p0 + 3 * p1 - 3 * p2 + p3) * s * s * s);
}

/** The river's points at `timeS` seconds: its course plus the slow drift, never wider than allowed. */
export function riverAt(shape: RiverShape, timeS: number): LatLng[] {
  const { base, normal, amplitudeRad, controls } = shape;
  if (amplitudeRad === 0) return base;
  const offsets = controls.map((c) => {
    const total = c.drift.reduce((sum, d) => sum + d.weight, 0) || 1;
    const sway = c.drift.reduce((sum, d, k) => sum + d.weight * Math.sin((DRIFT_RAD_PER_S[k] ?? 0) * timeS + d.phase), 0) / total;
    // |rest| ≤ 1 − share and |sway| ≤ 1, so the sum stays within ±1 without clipping (clipping makes kinks).
    return c.rest + DRIFT_SHARE * sway;
  });
  return base.map((p, i) => {
    if (i === 0 || i === base.length - 1) return p;
    const offset = Math.max(-1, Math.min(1, catmullRom(offsets, i / (base.length - 1)))) * amplitudeRad;
    const v = toVec(p);
    return toLatLng([
      v[0] * Math.cos(offset) + normal[0] * Math.sin(offset),
      v[1] * Math.cos(offset) + normal[1] * Math.sin(offset),
      v[2] * Math.cos(offset) + normal[2] * Math.sin(offset),
    ]);
  });
}

/** A river's course at rest (time 0). */
export function riverCourse(from: LatLng, to: LatLng, seed: string): LatLng[] {
  return riverAt(riverShape(from, to, seed), 0);
}

/** Every river is equally wide, whatever the amount: the receipt carries the numbers. */
const RIVER_WIDTH_PX = 3;
/** Below this a headquarters counts as "at the origin": no first river, the money is already there. */
const SAME_PLACE_DEG = 0.5;

const cents = (eur: number) => Math.round(eur * 100) / 100;

/** "≈ 0.74 × school desk": a multiplication sign instead of a plural, since labels are free text. */
export function formatImpact(projectEur: number, unitEur: number, label: string): string {
  const q = projectEur / unitEur;
  if (q < 0.01) return `< 0.01 × ${label}`;
  const shown = q >= 10 ? Math.round(q).toString() : q >= 1 ? q.toFixed(1).replace(/\.0$/, "") : q.toFixed(2);
  return `≈ ${shown} × ${label}`;
}

/** The middle of some places on the globe (3D average, so it works across the date line). */
function middleOf(points: LatLng[]): LatLng {
  const sum = points.map(toVec).reduce<Vec>((s, v) => [s[0] + v[0], s[1] + v[1], s[2] + v[2]], [0, 0, 0]);
  return Math.hypot(...sum) < 1e-9 ? (points[0] ?? MUNICH) : toLatLng(sum);
}

/**
 * Where the camera looks to follow the rivers: the middle of their heads, pulled back just far enough
 * to keep them in view, but never past FOLLOW_MAX_ALTITUDE (heads far apart may leave the view).
 */
export function followView(heads: LatLng[], middle?: LatLng): View {
  const points = heads.length ? heads : [MUNICH];
  middle ??= middleOf(points);
  const spread = Math.max(...points.map((p) => angleBetween(middle, p)));
  // The horizon of a camera at altitude a sits at acos(1 / (1 + a)). Heads near the horizon sit at the
  // globe's rim, so keep the farthest one at about half the horizon angle: comfortably in view.
  const horizon = Math.min(80, spread * 2 + 10) * RAD;
  const altitude = Math.min(FOLLOW_MAX_ALTITUDE, Math.max(FOLLOW_MIN_ALTITUDE, 1 / Math.cos(horizon) - 1));
  return { ...middle, altitude };
}

/**
 * Where the camera looks while auras spread: halfway between each headquarters and its projects (so
 * a headquarters isn't outvoted by many projects on another continent), zoomed out to show them.
 */
export function auraView(auras: Aura[]): View {
  const middles = auras.map((a) => (a.pins.length ? middleOf([a.at, middleOf(a.pins.map((p) => p.at))]) : a.at));
  return followView(auras.flatMap((a) => [a.at, ...a.pins.map((p) => p.at)]), middleOf(middles));
}

/** One step of a smooth camera glide: `k` of the way from `current` to `target`, the short way round. */
export function stepView(current: View, target: View, k: number): View {
  if (k >= 1) return target;
  let dLng = target.lng - current.lng;
  if (dLng > 180) dLng -= 360;
  if (dLng < -180) dLng += 360;
  let lng = current.lng + dLng * k;
  if (lng > 180) lng -= 360;
  if (lng < -180) lng += 360;
  return {
    lat: current.lat + (target.lat - current.lat) * k,
    lng,
    altitude: current.altitude + (target.altitude - current.altitude) * k,
  };
}

/**
 * The aura's wave front: the circle `angleDeg` from `center` on the globe, as `n` points plus the
 * first again to close the loop.
 */
export function auraFront(center: LatLng, angleDeg: number, n = 128): LatLng[] {
  const c = toVec(center);
  // Any two directions at right angles to the centre span the circle's plane.
  const helper: Vec = Math.abs(c[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
  const e1Raw: Vec = [helper[1] * c[2] - helper[2] * c[1], helper[2] * c[0] - helper[0] * c[2], helper[0] * c[1] - helper[1] * c[0]];
  const e1Length = Math.hypot(...e1Raw);
  const e1: Vec = [e1Raw[0] / e1Length, e1Raw[1] / e1Length, e1Raw[2] / e1Length];
  const e2: Vec = [c[1] * e1[2] - c[2] * e1[1], c[2] * e1[0] - c[0] * e1[2], c[0] * e1[1] - c[1] * e1[0]];
  const cos = Math.cos(angleDeg * RAD);
  const sin = Math.sin(angleDeg * RAD);
  return Array.from({ length: n + 1 }, (_, i) => {
    const phi = ((i % n) / n) * Math.PI * 2;
    const [kc, k1, k2] = [cos, Math.cos(phi) * sin, Math.sin(phi) * sin];
    return toLatLng([c[0] * kc + e1[0] * k1 + e2[0] * k2, c[1] * kc + e1[1] * k1 + e2[1] * k2, c[2] * kc + e1[2] * k1 + e2[2] * k2]);
  });
}

/** The point `t` (0..1) of the way along a river's points: where its head is. */
export function pointAlong(points: LatLng[], t: number): LatLng {
  const last = points.length - 1;
  return points[Math.round(Math.min(1, Math.max(0, t)) * last)] ?? MUNICH;
}

/** Turns the review the donor just sent into rivers, admin chips, landings and the receipt. */
export function planFlow(review: Review, data: GlobeData, origin: LatLng = MUNICH): FlowPlan {
  const projects = new Map(data.projects.map((p) => [p.id, p]));
  const organizations = new Map(data.organizations.map((o) => [o.id, o]));
  const hqOf = (id: string): LatLng | null => {
    const o = organizations.get(id);
    return o ? { lat: o.headquarters.lat, lng: o.headquarters.lng } : null;
  };
  const organizationIdOf = (row: ReviewRow) =>
    row.target.kind === "project" ? projects.get(row.target.id)?.organizationId : row.target.id;

  // One river per headquarters from the origin (donations through it merge), one chip per organization.
  const perOrganization = new Map<string, { amountEur: number; adminEur: number; adminSharePct: number }>();
  for (const row of review.rows) {
    const id = organizationIdOf(row);
    if (!id) continue;
    const entry = perOrganization.get(id) ?? { amountEur: 0, adminEur: 0, adminSharePct: row.adminSharePct };
    entry.amountEur += row.amountEur;
    entry.adminEur = cents(entry.adminEur + row.adminEur);
    perOrganization.set(id, entry);
  }

  const legs: RiverLeg[] = [];
  const chips: AdminChip[] = [];
  for (const [id, { amountEur, adminEur, adminSharePct }] of perOrganization) {
    const hq = hqOf(id);
    if (!hq) continue;
    chips.push({ organizationId: id, at: hq, adminEur, adminSharePct });
    const widthPx = RIVER_WIDTH_PX;
    if (angleBetween(origin, hq) < SAME_PLACE_DEG) continue;
    const shape = riverShape(origin, hq, `hq:${id}`);
    legs.push({ id: `hq:${id}`, stage: "toHeadquarters", from: origin, to: hq, amountEur, widthPx, shape, points: riverAt(shape, 0) });
  }

  const landings: Landing[] = [];
  const rows: ReceiptRow[] = [];
  for (const row of review.rows) {
    const organizationId = organizationIdOf(row);
    const hq = organizationId ? hqOf(organizationId) : null;
    if (!organizationId || !hq) continue;
    const project = row.target.kind === "project" ? projects.get(row.target.id) : undefined;

    if (project) {
      const to = { lat: project.lat, lng: project.lng };
      const widthPx = RIVER_WIDTH_PX;
      const shape = riverShape(hq, to, `p:${row.key}`);
      legs.push({ id: `p:${row.key}`, stage: "toProject", from: hq, to, amountEur: row.projectEur, widthPx, shape, points: riverAt(shape, 0) });
      landings.push({ kind: "project", id: project.id });
    } else {
      landings.push({ kind: "organization", id: organizationId });
    }

    rows.push({
      key: row.key,
      kind: row.target.kind,
      title: row.title,
      organizationName: row.organizationName,
      projectCount: row.projectCount,
      amountEur: row.amountEur,
      adminEur: row.adminEur,
      adminSharePct: row.adminSharePct,
      projectEur: row.projectEur,
      impact: project ? formatImpact(row.projectEur, project.impactUnit.amountEur, project.impactUnit.label) : null,
    });
  }

  const auras: Aura[] = [];
  for (const landing of landings) {
    if (landing.kind !== "organization" || auras.some((a) => a.organizationId === landing.id)) continue;
    const at = hqOf(landing.id);
    if (!at) continue;
    const pins = data.projects
      .filter((p) => p.organizationId === landing.id)
      .map((p) => ({ projectId: p.id, at: { lat: p.lat, lng: p.lng }, angleDeg: angleBetween(at, p) }))
      .sort((a, b) => a.angleDeg - b.angleDeg);
    auras.push({ organizationId: landing.id, at, pins });
  }

  return { origin, legs, chips, landings, auras, receipt: { rows, total: review.total } };
}
