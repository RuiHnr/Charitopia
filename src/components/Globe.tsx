"use client";

import { useMemo } from "react";
import GlobeGL from "react-globe.gl";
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

export function Globe({ layers }: { layers: GlobeLayers }) {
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
    <div ref={containerRef} className="size-full">
      {width > 0 && (
        <GlobeGL
          width={width}
          height={height}
          backgroundColor={colors.sky}
          globeMaterial={globeMaterial}
          showAtmosphere
          atmosphereColor={colors.ocean}
          polygonsData={land}
          polygonCapColor={() => colors.land}
          polygonSideColor={() => colors.coast}
          polygonStrokeColor={() => colors.coast}
          polygonAltitude={0.005}
          pointsData={layers.pins}
          pointLat={(d) => pin(d).lat}
          pointLng={(d) => pin(d).lng}
          pointColor={(d) => colors.pins.get(pin(d).colorToken) ?? colors.coast}
          pointLabel={(d) => escapeHtml(pin(d).label)}
          pointAltitude={0.02}
          pointRadius={0.6}
          htmlElementsData={layers.headquarters}
          htmlLat={(d) => hq(d).lat}
          htmlLng={(d) => hq(d).lng}
          htmlElement={(d) => headquartersElement(hq(d))}
        />
      )}
    </div>
  );
}
