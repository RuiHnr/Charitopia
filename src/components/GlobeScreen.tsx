"use client";

import dynamic from "next/dynamic";
import { useMemo } from "react";
import { useGlobeData } from "@/hooks/useGlobeData";
import { toGlobeLayers } from "@/lib/globe-layers";

// react-globe.gl touches `window` on import, so it only runs in the browser.
const Globe = dynamic(() => import("./Globe").then((m) => m.Globe), {
  ssr: false,
  loading: () => <GlobeSkeleton />,
});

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
    <div className="flex size-full flex-col items-center justify-center gap-4 p-6 text-center">
      <p className={tone === "danger" ? "text-lg text-danger" : "text-lg text-fg-muted"}>{text}</p>
      <button type="button" onClick={onRetry} className={buttonClass}>
        Try again
      </button>
    </div>
  );
}

export function GlobeScreen() {
  const state = useGlobeData();
  const data = state.status === "ready" ? state.data : null;
  const layers = useMemo(() => (data ? toGlobeLayers(data) : null), [data]);

  if (state.status === "loading") return <GlobeSkeleton />;
  if (!layers) return <GlobeMessage tone="danger" text="We couldn't load the projects." onRetry={state.retry} />;
  // TODO(hackathon): empty state has no icon yet (lucide-react isn't installed in this tracer bullet).
  if (layers.pins.length === 0) {
    return <GlobeMessage tone="muted" text="No projects to show yet." onRetry={state.retry} />;
  }

  return (
    <>
      <Globe layers={layers} />
      {/* The canvas is invisible to screen readers; these lists carry the same pins and markers. */}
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
  );
}
