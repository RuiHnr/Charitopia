"use client";

import { RotateCcw } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import dynamic from "next/dynamic";
import { useEffect, useMemo, useRef, useState } from "react";
import type { GlobeMethods } from "react-globe.gl";
import { useDonor } from "@/hooks/useDonor";
import { useGlobeData } from "@/hooks/useGlobeData";
import { toGlobeLayers } from "@/lib/globe-layers";
import { categoryCentroids } from "@/lib/twist";
import type { Category, DonorProfile, GlobeLayers } from "@/lib/types";
import { UtopiaIntro } from "./UtopiaIntro";

// react-globe.gl touches `window` on import, so it only runs in the browser.
const Globe = dynamic(() => import("./Globe").then((m) => m.Globe), {
  ssr: false,
  loading: () => <GlobeSkeleton />,
});

const EMPTY_LAYERS: GlobeLayers = { pins: [], headquarters: [] };
const PIN_ALTITUDE = 0.02;

/** The twist line shows first; then the blur clears; then the intro overlay fades away. */
const REVEAL_DELAY_MS = 600;
const TWIST_MS = 3200;

const buttonClass =
  "h-10 rounded-md bg-primary px-4 font-medium text-primary-fg transition-colors duration-200 ease-out hover:bg-primary-hover focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-bg";

function GlobeSkeleton() {
  return (
    <div className="flex size-full items-center justify-center" aria-busy="true">
      <div className="aspect-square w-96 max-w-full animate-pulse rounded-full bg-muted" />
      <span className="sr-only">Loading the globe…</span>
    </div>
  );
}

function GlobeMessage({ text, tone, onRetry }: { text: string; tone: "danger" | "muted"; onRetry: () => void }) {
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-bg/80 p-6 text-center">
      <p className={tone === "danger" ? "text-lg text-danger" : "text-lg text-fg-muted"}>{text}</p>
      <button type="button" onClick={onRetry} className={buttonClass}>
        Try again
      </button>
    </div>
  );
}

/** `intro` → `twist` → `globe`. Until the donor acts, the phase follows the stored profile. */
type Phase = "intro" | "twist" | "globe";

export function GlobeScreen() {
  const donor = useDonor();
  const state = useGlobeData();
  const data = state.status === "ready" ? state.data : null;
  const layers = useMemo(() => (data ? toGlobeLayers(data) : EMPTY_LAYERS), [data]);
  const centroids = useMemo(() => categoryCentroids(data?.projects ?? []), [data]);
  const screenRef = useRef<HTMLDivElement>(null);
  const globeRef = useRef<GlobeMethods | undefined>(undefined);

  const [chosenPhase, setChosenPhase] = useState<Phase | null>(null);
  const [revealed, setRevealed] = useState(false);
  // First visit (no stored profile) gets the intro; returning donors land on the real globe.
  const phase: Phase | "loading" =
    chosenPhase ?? (donor.status === "loading" ? "loading" : donor.profile ? "globe" : "intro");

  useEffect(() => {
    if (phase !== "twist") return;
    const reveal = setTimeout(() => setRevealed(true), REVEAL_DELAY_MS);
    const done = setTimeout(() => setChosenPhase("globe"), TWIST_MS);
    return () => {
      clearTimeout(reveal);
      clearTimeout(done);
    };
  }, [phase]);

  /**
   * Where a building flies in the twist: its category's projects, in viewport pixels. Null when
   * there's nothing to fly to (no projects yet, globe not ready, or the spot is on the far side).
   */
  function flyTarget(category: Category): { x: number; y: number } | null {
    const centroid = centroids[category];
    const globe = globeRef.current;
    const screen = screenRef.current;
    if (!centroid || !globe || !screen) return null;

    const point = globe.getCoords(centroid.lat, centroid.lng, PIN_ALTITUDE);
    const camera = globe.camera().position;
    // The globe sits at the origin: a negative dot product means the spot faces away from us.
    if (point.x * camera.x + point.y * camera.y + point.z * camera.z < 0) return null;

    const { x, y } = globe.getScreenCoords(centroid.lat, centroid.lng, PIN_ALTITUDE);
    const rect = screen.getBoundingClientRect();
    return { x: rect.left + x, y: rect.top + y };
  }

  function completeIntro(profile: DonorProfile) {
    donor.saveProfile(profile);
    setChosenPhase("twist");
  }

  function retakeIntro() {
    donor.clearProfile();
    setRevealed(false);
    setChosenPhase("intro");
  }

  const real = phase === "globe" || (phase === "twist" && revealed);

  return (
    <div ref={screenRef} className="relative size-full overflow-hidden">
      {/* While the stored profile loads, the blurred utopia globe is the backdrop, so nothing flashes. */}
      <Globe layers={layers} mode={real ? "real" : "utopia"} globeRef={globeRef} />

      <AnimatePresence>
        {(phase === "intro" || phase === "twist") && (
          <motion.div key="intro" exit={{ opacity: 0 }} transition={{ duration: 0.5 }} className="pointer-events-none absolute inset-0">
            <UtopiaIntro twisting={phase === "twist"} onComplete={completeIntro} flyTarget={flyTarget} />
          </motion.div>
        )}
      </AnimatePresence>

      {phase === "globe" && (
        <>
          {/* TODO(hackathon): move "Retake intro" into the profile avatar menu once #10 lands. */}
          <button
            type="button"
            onClick={retakeIntro}
            className="absolute top-4 right-4 flex h-10 items-center gap-2 rounded-md bg-surface/80 px-4 text-sm font-medium text-fg-muted backdrop-blur transition-colors duration-200 ease-out hover:bg-muted hover:text-fg focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          >
            <RotateCcw className="size-4" aria-hidden />
            Retake intro
          </button>

          {state.status === "loading" && (
            <p className="absolute top-4 left-1/2 -translate-x-1/2 rounded-full bg-surface/80 px-4 py-2 text-sm text-fg-muted">
              Loading projects…
            </p>
          )}
          {state.status === "error" && (
            <GlobeMessage tone="danger" text="We couldn't load the projects." onRetry={state.retry} />
          )}
          {/* TODO(hackathon): empty state still has no icon. */}
          {state.status === "ready" && layers.pins.length === 0 && (
            <GlobeMessage tone="muted" text="No projects to show yet." onRetry={state.retry} />
          )}
        </>
      )}

      {/* The canvas is invisible to screen readers; these lists carry the same pins and markers. */}
      {real && (
        <>
          <ul className="sr-only" aria-label="Projects on the globe">
            {layers.pins.map((p) => (
              <li key={p.id}>{p.label}</li>
            ))}
          </ul>
          <ul className="sr-only" aria-label="Headquarters on the globe">
            {layers.headquarters.map((h) => (
              <li key={h.id}>{h.label}</li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
