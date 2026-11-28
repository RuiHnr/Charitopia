"use client";

import { useEffect, useMemo, useRef, useState, type MutableRefObject } from "react";
import type { GlobeMethods } from "react-globe.gl";
import { createRivers } from "@/components/globe-river";
import { formatEur } from "@/lib/format";
import { FLOW_TIMING, MUNICH_VIEW, type AdminChip, type FlowPlan, type RiverLeg } from "@/lib/flow";

// Plays a FlowPlan on the globe: camera back to Munich, frame the destinations, then golden rivers
// grow from Munich to each headquarters, the admin share drops off there, and narrower rivers carry
// on to the projects. The rivers keep flowing gently until the plan is cleared. The clock runs in
// requestAnimationFrame (no React render per frame), so the motion stays at the display's frame rate.

const CHIP_HOLD_MS = 1200; // how long the chip lingers after the pause before it has dropped away
const PULL_BACK_MS = 2000;

export type ChipItem = { kind: "chip"; chip: AdminChip; element: HTMLElement };
type ChipPhase = "before" | "shown" | "dropped";

/** Timeline offsets (ms from Send) for one plan; a fitted camera adds a framing move before the flow. */
function timeline(plan: FlowPlan) {
  const start = FLOW_TIMING.returnMs + (plan.camera.kind === "fit" ? FLOW_TIMING.frameMs : 0);
  const atHeadquarters = start + FLOW_TIMING.toHeadquartersMs;
  const branchStart = atHeadquarters + FLOW_TIMING.pauseMs;
  const landed = branchStart + FLOW_TIMING.toProjectMs;
  return { start, atHeadquarters, branchStart, landed };
}

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));
/** Starts gently, flows, and settles: the gold eases into each place instead of arriving at speed. */
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

// Several organizations share a city (three in Bonn): their chips stack upwards instead of overlapping.
const STACK = ["-translate-y-8", "-translate-y-16", "-translate-y-24", "-translate-y-32"];

function chipElement(chip: AdminChip, stack: number): HTMLElement {
  const wrapper = document.createElement("div");
  wrapper.className = "pointer-events-none";
  const label = document.createElement("div");
  label.className = [
    "rounded-full bg-accent-soft px-2.5 py-0.5 text-xs font-medium whitespace-nowrap text-fg shadow-md tabular-nums",
    "transition duration-1000 ease-out opacity-0",
    STACK[Math.min(stack, STACK.length - 1)],
  ].join(" ");
  label.textContent = `${formatEur(chip.adminEur)} · ${chip.adminSharePct}% admin`;
  wrapper.append(label);
  return wrapper;
}

type Options = {
  globeRef: MutableRefObject<GlobeMethods | undefined>;
  ready: boolean;
  plan: FlowPlan | null;
  reduceMotion: boolean;
  onLanded?: () => void;
};

export function useGlobeFlow({ globeRef, ready, plan, reduceMotion, onLanded }: Options) {
  const [chipPhase, setChipPhase] = useState<ChipPhase>("before");
  const landedRef = useRef(onLanded);
  useEffect(() => {
    landedRef.current = onLanded;
  }, [onLanded]);

  // Stable per plan: globe.gl matches HTML objects by identity, so they are built once.
  const chipItems = useMemo<ChipItem[]>(() => {
    if (!plan) return [];
    const seen: { lat: number; lng: number }[] = [];
    return plan.chips.map((chip) => {
      const stack = seen.filter((p) => Math.abs(p.lat - chip.at.lat) < 1 && Math.abs(p.lng - chip.at.lng) < 1).length;
      seen.push(chip.at);
      return { kind: "chip", chip, element: chipElement(chip, stack) };
    });
  }, [plan]);

  // Camera, rivers and the clock. Reduced motion: no flow at all, it has landed at once.
  useEffect(() => {
    const globe = globeRef.current;
    if (!plan || !ready || !globe) return;
    const t = timeline(plan);
    if (reduceMotion) {
      landedRef.current?.();
      return;
    }
    const controls = globe.controls();
    controls.enableRotate = false; // the choreography owns the camera until the money has landed
    controls.enableZoom = false;
    globe.pointOfView(MUNICH_VIEW, FLOW_TIMING.returnMs);

    const timers: ReturnType<typeof setTimeout>[] = [];
    const { camera } = plan;
    if (camera.kind === "fit") {
      timers.push(setTimeout(() => globe.pointOfView(camera.view, FLOW_TIMING.frameMs), FLOW_TIMING.returnMs));
    } else {
      timers.push(setTimeout(() => globe.pointOfView(camera.view, t.landed - t.start), t.start));
      timers.push(setTimeout(() => globe.pointOfView(camera.end, PULL_BACK_MS), t.landed));
    }
    setChipPhase("before");
    timers.push(setTimeout(() => setChipPhase("shown"), t.atHeadquarters));
    timers.push(setTimeout(() => setChipPhase("dropped"), t.branchStart + CHIP_HOLD_MS));
    timers.push(
      setTimeout(() => {
        controls.enableRotate = true;
        controls.enableZoom = true;
        // A camera tween can leave globe.gl's behind-the-globe check stale; nudge it.
        controls.dispatchEvent({ type: "change" });
        landedRef.current?.();
      }, t.landed),
    );

    const rivers = createRivers({
      scene: globe.scene(),
      legs: plan.legs,
      color: getComputedStyle(document.documentElement).getPropertyValue("--flow-river").trim(),
      edgeColor: getComputedStyle(document.documentElement).getPropertyValue("--flow-edge").trim(),
      coreColor: getComputedStyle(document.documentElement).getPropertyValue("--flow-core").trim(),
      toXYZ: (lat, lng, alt) => globe.getCoords(lat, lng, alt),
    });
    const progressAt = (ms: number) => (leg: RiverLeg) =>
      easeInOut(
        leg.stage === "toHeadquarters"
          ? clamp01((ms - t.start) / FLOW_TIMING.toHeadquartersMs)
          : clamp01((ms - t.branchStart) / FLOW_TIMING.toProjectMs),
      );

    let frame = 0;
    const begin = performance.now();
    // Every frame while the gold flows. Once it has landed the rivers hold still: one last frame at
    // the landing moment, then the loop stops.
    const tick = (now: number) => {
      const ms = Math.min(now - begin, t.landed);
      rivers.update(ms / 1000, progressAt(ms));
      if (ms < t.landed) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      timers.forEach(clearTimeout);
      rivers.dispose();
      controls.enableRotate = true;
      controls.enableZoom = true;
    };
  }, [plan, ready, reduceMotion, globeRef]);

  // Chips: pop up as the rivers reach the headquarters, then drop away (DESIGN.md: gold = money).
  useEffect(() => {
    for (const { element } of chipItems) {
      const label = element.firstElementChild;
      if (!(label instanceof HTMLElement)) continue;
      label.classList.toggle("opacity-0", chipPhase !== "shown");
      label.classList.toggle("opacity-100", chipPhase === "shown");
      label.classList.toggle("translate-y-4", chipPhase === "dropped");
    }
  }, [chipPhase, chipItems]);

  return { chipItems };
}
