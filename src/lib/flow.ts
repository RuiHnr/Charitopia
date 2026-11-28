import type { Review, ReviewRow } from "./review.ts";
import type { GlobeData } from "./types.ts";

// The money flow after "Send" (GLOSSARY: Flight): golden rivers from Munich to each headquarters,
// where the admin share drops off, then on to the projects. Pure data, so it is tested in node.

export type LatLng = { lat: number; lng: number };
export type View = LatLng & { altitude: number };

/** Every donation starts here (concept.md › Globe: the arc start is fixed in Munich). */
export const MUNICH: LatLng = { lat: 48.137, lng: 11.575 };
/** Where the camera returns before the flow starts, whatever the donor rotated to. */
export const MUNICH_VIEW: View = { ...MUNICH, altitude: 2.2 };

/** Milliseconds for each step of the flow, in order. Slow on purpose: a calm, magical moment. */
export const FLOW_TIMING = {
  /** Camera back to Munich. */
  returnMs: 1400,
  /** Camera to the framing view (fit only; a pan happens during the flow). */
  frameMs: 1400,
  toHeadquartersMs: 3200,
  /** At the headquarters: the admin share drops off. */
  pauseMs: 1400,
  toProjectMs: 3400,
} as const;

export type RiverLeg = {
  id: string;
  stage: "toHeadquarters" | "toProject";
  from: LatLng;
  to: LatLng;
  amountEur: number;
  widthPx: number;
  points: LatLng[];
};

/** The admin share taken at one organization's headquarters, summed over its donations. */
export type AdminChip = { organizationId: string; at: LatLng; adminEur: number; adminSharePct: number };

export type Landing = { kind: "project" | "organization"; id: string };

export type CameraPlan =
  | { kind: "fit"; view: View }
  /** Too spread out for one view: pan towards the farthest destination, then pull back. */
  | { kind: "pan"; view: View; end: View };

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

export type FlowPlan = {
  legs: RiverLeg[];
  chips: AdminChip[];
  landings: Landing[];
  camera: CameraPlan;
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
const angleBetween = (a: LatLng, b: LatLng) => Math.acos(Math.min(1, Math.max(-1, dot(toVec(a), toVec(b))))) / RAD;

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

/**
 * The shortest path, bent into an irregular meander like a natural river. The sideways offset is
 * fractal noise whose strength also drifts along the river, faded to zero at both ends so the river
 * still starts and ends exactly at its places. `seed` (the leg id) makes every river its own.
 */
export function riverCourse(from: LatLng, to: LatLng, seed: string): LatLng[] {
  const a = toVec(from);
  const b = toVec(to);
  const lengthDeg = Math.acos(Math.min(1, Math.max(-1, dot(a, b)))) / RAD;
  // Dense enough that the small wiggles still draw as smooth curves.
  const base = greatCircle(from, to, Math.max(64, Math.ceil(lengthDeg * 2.5)));
  const normalRaw: Vec = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const normalLength = Math.hypot(...normalRaw);
  if (lengthDeg < 1 || normalLength < 1e-9) return base;
  const n: Vec = [normalRaw[0] / normalLength, normalRaw[1] / normalLength, normalRaw[2] / normalLength];

  const random = randomFrom(seed);
  // A river of 5° (Munich to Bonn) only gets the broad sweep; long ones get every layer of wiggles.
  const layers = OCTAVES.slice(0, lengthDeg < 10 ? 1 : lengthDeg < 25 ? 2 : OCTAVES.length);
  const waves = layers.map((o) => ({
    waves: o.minWaves + random() * (o.maxWaves - o.minWaves),
    phase: random() * Math.PI * 2,
    weight: o.weight * (0.6 + random() * 0.8),
  }));
  // The strength itself drifts along the river: some stretches run straighter, others swing wide.
  const drift = { waves: 0.5 + random(), phase: random() * Math.PI * 2 };
  const noise = (t: number) =>
    waves.reduce((sum, w) => sum + w.weight * Math.sin(w.waves * Math.PI * 2 * t + w.phase), 0) *
    (0.65 + 0.35 * Math.sin(drift.waves * Math.PI * 2 * t + drift.phase));

  // Fade to zero at both ends, then scale so the widest swing is exactly the allowed amplitude.
  const raw = base.map((_, i) => {
    const t = i / (base.length - 1);
    return Math.sin(Math.PI * t) ** 0.8 * noise(t);
  });
  const peak = Math.max(...raw.map(Math.abs));
  const amplitude = Math.min(MEANDER_MAX_DEG, lengthDeg * MEANDER_SHARE) * RAD;

  return base.map((p, i) => {
    if (i === 0 || i === base.length - 1 || peak < 1e-9) return p;
    const offset = ((raw[i] ?? 0) / peak) * amplitude;
    const v = toVec(p);
    return toLatLng([
      v[0] * Math.cos(offset) + n[0] * Math.sin(offset),
      v[1] * Math.cos(offset) + n[1] * Math.sin(offset),
      v[2] * Math.cos(offset) + n[2] * Math.sin(offset),
    ]);
  });
}

/** A spherical point between two places; `t` = 0 is `from`, 1 is `to`. */
function along(from: LatLng, to: LatLng, t: number): LatLng {
  const pts = greatCircle(from, to);
  return pts[Math.round(t * (pts.length - 1))] ?? to;
}

/** Wider rivers for more money: 4 px for a coin, up to 9 px from €50. */
const widthFor = (eur: number) => 4 + 5 * Math.min(1, eur / 50);
/** Below this a headquarters counts as "in Munich": no first river, the money is already there. */
const SAME_PLACE_DEG = 0.5;
/** Within this angle from their middle, all destinations fit one view. */
const FIT_MAX_DEG = 50;

const cents = (eur: number) => Math.round(eur * 100) / 100;

/** "≈ 0.74 × school desk": a multiplication sign instead of a plural, since labels are free text. */
export function formatImpact(projectEur: number, unitEur: number, label: string): string {
  const q = projectEur / unitEur;
  if (q < 0.01) return `< 0.01 × ${label}`;
  const shown = q >= 10 ? Math.round(q).toString() : q >= 1 ? q.toFixed(1).replace(/\.0$/, "") : q.toFixed(2);
  return `≈ ${shown} × ${label}`;
}

function cameraFor(destinations: LatLng[]): CameraPlan {
  const all = [MUNICH, ...destinations];
  const sum = all.map(toVec).reduce<Vec>((s, v) => [s[0] + v[0], s[1] + v[1], s[2] + v[2]], [0, 0, 0]);
  const middle = Math.hypot(...sum) < 1e-9 ? MUNICH : toLatLng(sum);
  const spread = Math.max(...all.map((p) => angleBetween(middle, p)));
  if (spread <= FIT_MAX_DEG) {
    // The horizon of a camera at altitude a sits at acos(1 / (1 + a)); keep the farthest point inside it.
    const horizon = Math.min(75, spread * 1.4 + 10) * RAD;
    const altitude = Math.min(3.5, Math.max(1.4, 1 / Math.cos(horizon) - 1));
    return { kind: "fit", view: { ...middle, altitude } };
  }
  const farthest = destinations.reduce((f, p) => (angleBetween(MUNICH, p) > angleBetween(MUNICH, f) ? p : f), MUNICH);
  return {
    kind: "pan",
    view: { ...along(MUNICH, farthest, 0.65), altitude: 2.6 },
    end: { ...middle, altitude: 3.2 },
  };
}

/** Turns the review the donor just sent into rivers, admin chips, landings, a camera plan and the receipt. */
export function planFlow(review: Review, data: GlobeData): FlowPlan {
  const projects = new Map(data.projects.map((p) => [p.id, p]));
  const organizations = new Map(data.organizations.map((o) => [o.id, o]));
  const hqOf = (id: string): LatLng | null => {
    const o = organizations.get(id);
    return o ? { lat: o.headquarters.lat, lng: o.headquarters.lng } : null;
  };
  const organizationIdOf = (row: ReviewRow) =>
    row.target.kind === "project" ? projects.get(row.target.id)?.organizationId : row.target.id;

  // One river per headquarters from Munich (donations through it merge), one chip per organization.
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
  const firstWidth = new Map<string, number>();
  for (const [id, { amountEur, adminEur, adminSharePct }] of perOrganization) {
    const hq = hqOf(id);
    if (!hq) continue;
    chips.push({ organizationId: id, at: hq, adminEur, adminSharePct });
    const widthPx = widthFor(amountEur);
    firstWidth.set(id, widthPx);
    if (angleBetween(MUNICH, hq) < SAME_PLACE_DEG) continue;
    legs.push({ id: `hq:${id}`, stage: "toHeadquarters", from: MUNICH, to: hq, amountEur, widthPx, points: riverCourse(MUNICH, hq, `hq:${id}`) });
  }

  const landings: Landing[] = [];
  const destinations: LatLng[] = [];
  const rows: ReceiptRow[] = [];
  for (const row of review.rows) {
    const organizationId = organizationIdOf(row);
    const hq = organizationId ? hqOf(organizationId) : null;
    if (!organizationId || !hq) continue;
    const project = row.target.kind === "project" ? projects.get(row.target.id) : undefined;

    if (project) {
      const to = { lat: project.lat, lng: project.lng };
      // Narrower than the river into the headquarters: only the project share flows on.
      const widthPx = Math.max(2, Math.min(widthFor(row.projectEur), (firstWidth.get(organizationId) ?? 3) - 1.5));
      legs.push({ id: `p:${row.key}`, stage: "toProject", from: hq, to, amountEur: row.projectEur, widthPx, points: riverCourse(hq, to, `p:${row.key}`) });
      landings.push({ kind: "project", id: project.id });
      destinations.push(to);
    } else {
      landings.push({ kind: "organization", id: organizationId });
      destinations.push(hq);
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

  return { legs, chips, landings, camera: cameraFor(destinations), receipt: { rows, total: review.total } };
}
