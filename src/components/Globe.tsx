"use client";

import { useMemo, type MutableRefObject } from "react";
import GlobeGL, { type GlobeMethods } from "react-globe.gl";
import { MeshPhongMaterial } from "three";
import { useElementSize } from "@/hooks/useElementSize";
import { useLand } from "@/hooks/useLand";
import type { GlobeLayers, HeadquartersMarker, ProjectPin } from "@/lib/types";

/** WebGL can't read CSS variables, so token colors are resolved once at mount. */
function readToken(name: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

/** globe.gl renders point labels as HTML; names come from ingested data, so escape them. */
function escapeHtml(text: string): string {
  const el = document.createElement("span");
  el.textContent = text;
  return el.innerHTML;
}

function headquartersElement(hq: HeadquartersMarker): HTMLElement {
  // Squares, so headquarters read differently from round project pins. The HTML layer ignores the
  // pointer by default; re-enable it so the hover title (with the admin share) shows.
  const el = document.createElement("div");
  el.className = "pointer-events-auto size-3 rounded-sm border-2 border-surface bg-fg";
  el.title = hq.label;
  return el;
}

const EMPTY: never[] = [];
// Land is built while still blurred but drawn invisible, so the twist only recolors it instead of
// building every country mesh at once (which stalls the main thread right when the twist plays).
const INVISIBLE = "rgba(0, 0, 0, 0)";

/**
 * `utopia` is the intro: the same globe, blurred, with no geography or pins. Switching to `real`
 * is the twist: the blur clears while land and pins appear.
 */
export function Globe({
  layers,
  mode = "real",
  globeRef,
}: {
  layers: GlobeLayers;
  mode?: "utopia" | "real";
  /** Camera and projection access, e.g. to find a pin's spot on screen for the twist. */
  globeRef?: MutableRefObject<GlobeMethods | undefined>;
}) {
  const real = mode === "real";
  const [containerRef, { width, height }] = useElementSize<HTMLDivElement>();
  const land = useLand();

  const colors = useMemo(
    () => ({
      sky: readToken("--globe-sky"),
      ocean: readToken("--globe-ocean"),
      land: readToken("--globe-land"),
      coast: readToken("--globe-coast"),
      pins: new Map(layers.pins.map((p) => [p.colorToken, readToken(p.colorToken)])),
    }),
    [layers.pins],
  );

  const globeMaterial = useMemo(
    () => new MeshPhongMaterial({ color: colors.ocean, shininess: 0 }),
    [colors.ocean],
  );

  // react-globe.gl types layer accessors as `(obj: object) => …`; these narrow to our data.
  const pin = (d: object) => d as ProjectPin;
  const hq = (d: object) => d as HeadquartersMarker;

  return (
    <div
      ref={containerRef}
      className={`size-full transition duration-1000 ease-out motion-reduce:transition-none ${real ? "" : "scale-90 opacity-80 blur-md"}`}
    >
      {width > 0 && (
        <GlobeGL
          ref={globeRef}
          width={width}
          height={height}
          backgroundColor={colors.sky}
          globeMaterial={globeMaterial}
          showAtmosphere
          atmosphereColor={colors.ocean}
          polygonsData={land}
          polygonCapColor={() => (real ? colors.land : INVISIBLE)}
          polygonSideColor={() => (real ? colors.coast : INVISIBLE)}
          polygonStrokeColor={() => (real ? colors.coast : INVISIBLE)}
          polygonAltitude={0.005}
          pointsData={real ? layers.pins : EMPTY}
          pointLat={(d) => pin(d).lat}
          pointLng={(d) => pin(d).lng}
          pointColor={(d) => colors.pins.get(pin(d).colorToken) ?? colors.coast}
          pointLabel={(d) => escapeHtml(pin(d).label)}
          pointAltitude={0.02}
          pointRadius={0.6}
          htmlElementsData={real ? layers.headquarters : EMPTY}
          htmlLat={(d) => hq(d).lat}
          htmlLng={(d) => hq(d).lng}
          htmlElement={(d) => headquartersElement(hq(d))}
        />
      )}
    </div>
  );
}
