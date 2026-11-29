"use client";

import { useEffect, useMemo, useRef, useState, type MutableRefObject } from "react";
import type { GlobeMethods } from "react-globe.gl";
import type { PerspectiveCamera } from "three";
import { createArrivalRing } from "@/components/globe-arrival-ring";
import { createRivers } from "@/components/globe-river";
import { formatEurCents, formatPct } from "@/lib/format";
import {
  FLOW_TIMING,
  FOLLOW_MAX_ALTITUDE,
  followView,
  MUNICH,
  pointAlong,
  riverAt,
  stepView,
  type AdminChip,
  type FlowPlan,
  type Landing,
  type LatLng,
  type RiverLeg,
} from "@/lib/flow";

// Plays a FlowPlan on the globe. The camera only moves first if Munich (the source) isn't clearly
// on screen; then golden rivers grow from Munich to each headquarters, a drop of gold (the admin
// share) falls into the headquarters with its chip, and the rivers carry on to the projects. The
// camera glides along with the river heads, guiding the eye, and stays there when the gold lands.
// At each final destination the river forks around the marker's rim and blinks once (not at a
// headquarters it only passes through).
// The clock runs in requestAnimationFrame (no React render per frame) at the display's frame rate.

const CHIP_HOLD_MS = 1500; // the chip stays readable this long after the pause, then fades
const FOLLOW_SMOOTHING_S = 0.35; // how softly the camera catches up with the heads
const VISIBLE_MARGIN = 0.12; // "clearly visible": this far inside the screen edges, not at the rim
const RING_MS = 600; // the river flowing round the destination's rim
const BLINK_MS = 400; // the one blink once it has closed

/** Something the flow pins to a place on the globe's HTML layer: an admin chip or an arrival ring. */
export type OverlayItem = { kind: "overlay"; at: LatLng; element: HTMLElement };
/** before → the drop falls in (at the headquarters) → the rivers flow on → the chip has faded. */
type ChipPhase = "before" | "falling" | "flowing" | "done";

/**
 * Timeline offsets (ms from Send); `approachMs` is 0 when Munich was already in view. Rivers have
 * all arrived at `riversDone`; `landed` is after the last ring has closed and blinked.
 */
function timeline(approachMs: number, hasBranches: boolean) {
  const start = approachMs;
  const atHeadquarters = start + FLOW_TIMING.toHeadquartersMs;
  const branchStart = atHeadquarters + FLOW_TIMING.pauseMs;
  const riversDone = hasBranches ? branchStart + FLOW_TIMING.toProjectMs : atHeadquarters;
  const landed = riversDone + RING_MS + BLINK_MS;
  return { start, atHeadquarters, branchStart, riversDone, landed };
}

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));
/** Starts gently, flows, and settles: the gold eases into each place instead of arriving at speed. */
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

/** Munich is on the side facing the camera and well inside the screen, not just at its edge. */
function munichClearlyVisible(globe: GlobeMethods, width: number, height: number): boolean {
  const point = globe.getCoords(MUNICH.lat, MUNICH.lng, 0);
  const camera = globe.camera().position;
  if (point.x * camera.x + point.y * camera.y + point.z * camera.z <= 0) return false;
  const { x, y } = globe.getScreenCoords(MUNICH.lat, MUNICH.lng, 0);
  const mx = width * VISIBLE_MARGIN;
  const my = height * VISIBLE_MARGIN;
  return x >= mx && x <= width - mx && y >= my && y <= height - my;
}

// Several organizations share a city (three in Bonn): their chips stack upwards instead of overlapping.
const STACK = ["-translate-y-8", "-translate-y-16", "-translate-y-24", "-translate-y-32"];
const DROP_CLASSES: Record<ChipPhase, string[]> = {
  before: ["opacity-0", "-translate-y-6"],
  falling: ["opacity-100", "translate-y-0"],
  flowing: ["opacity-0", "scale-50"],
  done: ["opacity-0", "scale-50"],
};

function chipElement(chip: AdminChip, stack: number): HTMLElement {
  // globe.gl centers this wrapper on the headquarters; the drop falls to that center.
  const wrapper = document.createElement("div");
  wrapper.className = "pointer-events-none relative";
  const drop = document.createElement("div");
  drop.className = [
    "absolute top-1/2 left-1/2 -mt-1.5 -ml-1.5 size-3 rounded-full bg-accent shadow-md transition duration-500 ease-in",
    ...DROP_CLASSES.before,
  ].join(" ");
  const label = document.createElement("div");
  label.className = [
    "rounded-full bg-accent-soft px-2.5 py-0.5 text-xs font-medium whitespace-nowrap text-fg shadow-md tabular-nums",
    "transition duration-500 ease-out opacity-0",
    STACK[Math.min(stack, STACK.length - 1)],
  ].join(" ");
  label.textContent = `${formatEurCents(chip.adminEur)} · ${formatPct(chip.adminSharePct)} admin`;
  wrapper.append(drop, label);
  return wrapper;
}

type Options = {
  globeRef: MutableRefObject<GlobeMethods | undefined>;
  ready: boolean;
  plan: FlowPlan | null;
  reduceMotion: boolean;
  /** The globe's size on screen, to tell whether Munich is clearly visible. */
  size: { width: number; height: number };
  /** The rivers have reached their destinations (the pins can fill and grow now). */
  onArrived?: () => void;
  /** The last ring has closed and blinked. */
  onLanded?: () => void;
  /** The on-screen size (px) a destination marker has once the donation counts, for its ring. */
  markerSizeOf?: (landing: Landing) => number;
};

/** Gap between a marker's edge and the ring running round it. */
const RING_GAP_PX = 4;

type Arrival = { landing: Landing; at: LatLng; leg: RiverLeg | null; ring: ReturnType<typeof createArrivalRing> };

export function useGlobeFlow({ globeRef, ready, plan, reduceMotion, size, onArrived, onLanded, markerSizeOf }: Options) {
  const [chipPhase, setChipPhase] = useState<ChipPhase>("before");
  const landedRef = useRef(onLanded);
  const arrivedRef = useRef(onArrived);
  const markerSizeRef = useRef(markerSizeOf);
  const sizeRef = useRef(size);
  useEffect(() => {
    landedRef.current = onLanded;
    arrivedRef.current = onArrived;
    markerSizeRef.current = markerSizeOf;
    sizeRef.current = size;
  }, [onLanded, onArrived, markerSizeOf, size]);

  // Stable per plan: globe.gl matches HTML objects by identity, so they are built once.
  const chipItems = useMemo<OverlayItem[]>(() => {
    if (!plan) return [];
    const seen: LatLng[] = [];
    return plan.chips.map((chip) => {
      const stack = seen.filter((p) => Math.abs(p.lat - chip.at.lat) < 1 && Math.abs(p.lng - chip.at.lng) < 1).length;
      seen.push(chip.at);
      return { kind: "overlay", at: chip.at, element: chipElement(chip, stack) };
    });
  }, [plan]);
  // One ring per final destination: each project, or the headquarters of a whole-organization
  // donation. A headquarters the money only passes through gets none.
  const arrivals = useMemo<Arrival[]>(() => {
    if (!plan) return [];
    return plan.landings.flatMap((landing): Arrival[] => {
      if (landing.kind === "project") {
        const leg = plan.legs.find((l) => l.stage === "toProject" && l.id.endsWith(`project:${landing.id}`));
        return leg ? [{ landing, at: leg.to, leg, ring: createArrivalRing() }] : [];
      }
      const chip = plan.chips.find((c) => c.organizationId === landing.id);
      const leg = plan.legs.find((l) => l.id === `hq:${landing.id}`) ?? null;
      return chip ? [{ landing, at: chip.at, leg, ring: createArrivalRing() }] : [];
    });
  }, [plan]);
  const overlays = useMemo<OverlayItem[]>(
    () => [...chipItems, ...arrivals.map((a) => ({ kind: "overlay" as const, at: a.at, element: a.ring.element }))],
    [chipItems, arrivals],
  );

  // Camera, rivers and the clock. Reduced motion: no flow at all, it has landed at once.
  useEffect(() => {
    const globe = globeRef.current;
    if (!plan || !ready || !globe) return;
    if (reduceMotion) {
      arrivedRef.current?.();
      landedRef.current?.();
      return;
    }
    const controls = globe.controls();
    controls.enableRotate = false; // the choreography owns the camera until the money has landed
    controls.enableZoom = false;

    // No reset: only if the source isn't clearly on screen does the camera first bring it into view.
    const { width, height } = sizeRef.current;
    const approachMs = munichClearlyVisible(globe, width, height) ? 0 : FLOW_TIMING.approachMs;
    if (approachMs) {
      const altitude = Math.min(FOLLOW_MAX_ALTITUDE, Math.max(1.3, globe.pointOfView().altitude));
      globe.pointOfView({ ...MUNICH, altitude }, approachMs);
    }
    const t = timeline(approachMs, plan.legs.some((l) => l.stage === "toProject"));

    setChipPhase("before");
    const timers = [
      setTimeout(() => setChipPhase("falling"), t.atHeadquarters),
      setTimeout(() => setChipPhase("flowing"), t.branchStart),
      setTimeout(() => setChipPhase("done"), t.branchStart + CHIP_HOLD_MS),
    ];

    const rivers = createRivers({
      scene: globe.scene(),
      legs: plan.legs,
      color: getComputedStyle(document.documentElement).getPropertyValue("--flow-river").trim(),
      edgeColor: getComputedStyle(document.documentElement).getPropertyValue("--flow-edge").trim(),
      coreColor: getComputedStyle(document.documentElement).getPropertyValue("--flow-core").trim(),
      toXYZ: (lat, lng, alt) => globe.getCoords(lat, lng, alt),
      camera: globe.camera() as PerspectiveCamera,
      viewHeight: () => sizeRef.current.height,
    });
    const progressAt = (ms: number) => (leg: RiverLeg) =>
      easeInOut(
        leg.stage === "toHeadquarters"
          ? clamp01((ms - t.start) / FLOW_TIMING.toHeadquartersMs)
          : clamp01((ms - t.branchStart) / FLOW_TIMING.toProjectMs),
      );

    const headquarters = plan.chips.map((c) => c.at);
    const toHeadquarters = plan.legs.filter((l) => l.stage === "toHeadquarters");
    const toProjects = plan.legs.filter((l) => l.stage === "toProject");
    /** Where the eye should be: the tips of the rivers growing right now (the headquarters in the pause). */
    const headsAt = (ms: number): LatLng[] => {
      const tips = (legs: RiverLeg[]) => legs.map((l) => pointAlong(riverAt(l.shape, ms / 1000), progressAt(ms)(l)));
      if (ms < t.atHeadquarters) return toHeadquarters.length ? tips(toHeadquarters) : [MUNICH];
      if (ms < t.branchStart || !toProjects.length) return headquarters;
      return tips(toProjects);
    };

    // When each destination's river arrives: projects at the end of the branches, a whole-
    // organization donation when its river reaches the headquarters.
    const arriveAt = (a: Arrival) => (a.leg?.stage === "toProject" ? t.riversDone : t.atHeadquarters);
    const entered = new Set<Arrival>();
    /** The river's direction on screen as it reaches the marker: the fork starts on that side. */
    const entryAngle = (a: Arrival): number => {
      if (!a.leg) return Math.PI; // a headquarters in Munich itself: no river, start on the left
      const course = riverAt(a.leg.shape, t.riversDone / 1000);
      const before = course[Math.max(0, course.length - 4)] ?? a.at;
      const end = globe.getScreenCoords(a.at.lat, a.at.lng, 0.008);
      const from = globe.getScreenCoords(before.lat, before.lng, 0.008);
      return Math.atan2(from.y - end.y, from.x - end.x);
    };

    let frame = 0;
    let last = 0;
    let arrived = false;
    const begin = performance.now();
    const tick = (now: number) => {
      const ms = Math.min(now - begin, t.landed);
      // The pins fill and grow as the rivers reach them, so the rings fit the grown pins.
      if (!arrived && ms >= t.riversDone) {
        arrived = true;
        arrivedRef.current?.();
      }
      // Each river holds still once it has arrived.
      const riverMs = Math.min(ms, t.riversDone);
      rivers.update(riverMs / 1000, progressAt(riverMs));
      // Follow the heads once the approach is done; eased, so the camera glides instead of jerking.
      if (ms >= t.start && ms <= t.riversDone) {
        const k = 1 - Math.exp(-(ms - last) / 1000 / FOLLOW_SMOOTHING_S);
        globe.pointOfView(stepView(globe.pointOfView(), followView(headsAt(ms)), k), 0);
      }
      // At each final destination: fork round the rim, then one blink.
      for (const a of arrivals) {
        const since = ms - arriveAt(a);
        if (since < 0) continue;
        if (!entered.has(a)) {
          entered.add(a);
          // Just outside the marker: a round pin by its radius, a square headquarters by its corners.
          const markerPx = markerSizeRef.current?.(a.landing) ?? 28;
          const reach = a.landing.kind === "project" ? markerPx / 2 : markerPx * 0.72;
          a.ring.setEntry(entryAngle(a), reach + RING_GAP_PX);
        }
        a.ring.setProgress(easeInOut(clamp01(since / RING_MS)));
        a.ring.setBlink((since - RING_MS) / BLINK_MS);
      }
      last = ms;
      if (ms < t.landed) {
        frame = requestAnimationFrame(tick);
        return;
      }
      // Landed: the rivers hold still, and the camera stays where it followed the last head to.
      controls.enableRotate = true;
      controls.enableZoom = true;
      // The camera moves can leave globe.gl's behind-the-globe check stale; nudge it.
      controls.dispatchEvent({ type: "change" });
      landedRef.current?.();
    };
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      timers.forEach(clearTimeout);
      rivers.dispose();
      controls.enableRotate = true;
      controls.enableZoom = true;
    };
  }, [plan, ready, reduceMotion, globeRef, arrivals]);

  // The admin share: a drop of gold falls into the headquarters as the chip appears; the chip stays
  // readable while the rivers flow on, then fades (DESIGN.md: gold = money).
  useEffect(() => {
    for (const { element } of chipItems) {
      const [drop, label] = [element.children[0], element.children[1]];
      if (drop instanceof HTMLElement) {
        for (const classes of Object.values(DROP_CLASSES)) drop.classList.remove(...classes);
        drop.classList.add(...DROP_CLASSES[chipPhase]);
      }
      if (label instanceof HTMLElement) {
        const shown = chipPhase === "falling" || chipPhase === "flowing";
        label.classList.toggle("opacity-0", !shown);
        label.classList.toggle("opacity-100", shown);
        label.classList.toggle("translate-y-4", chipPhase === "done");
      }
    }
  }, [chipPhase, chipItems]);

  return { overlays };
}
