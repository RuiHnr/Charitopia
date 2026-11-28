"use client";

import { memo, useCallback, useMemo } from "react";
import GlobeGL from "react-globe.gl";
import { MeshPhongMaterial } from "three";
import { useElementSize } from "@/hooks/useElementSize";
import { useLand } from "@/hooks/useLand";
import { targetKey } from "@/lib/allocation";
import { ORGANIZATION_DROP_ATTRIBUTE, PROJECT_DROP_ATTRIBUTE } from "@/lib/drop-target";
import type { GlobeLayers, HeadquartersMarker, ProjectPin } from "@/lib/types";

/** WebGL can't read CSS variables, so token colors are resolved once at mount. */
function readToken(name: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

// Full class names (not built from the category) so Tailwind sees them in the source.
const PIN_COLOR_CLASSES: Record<ProjectPin["colorToken"], { border: string; fill: string }> = {
  "--cat-education": { border: "border-cat-education", fill: "bg-cat-education" },
  "--cat-environment": { border: "border-cat-environment", fill: "bg-cat-environment" },
  "--cat-animals": { border: "border-cat-animals", fill: "bg-cat-animals" },
  "--cat-health": { border: "border-cat-health", fill: "bg-cat-health" },
  "--cat-community": { border: "border-cat-community", fill: "bg-cat-community" },
  "--cat-emergency": { border: "border-cat-emergency", fill: "bg-cat-emergency" },
};

function pinElement(pin: ProjectPin, allocated: boolean): HTMLElement {
  // HTML instead of WebGL points: hollow vs filled is plain CSS, and a coin drop can find the pin
  // with elementsFromPoint (globe.gl hides elements on the far side, so only visible pins match).
  // The transparent padding is a bigger drop area than the dot itself.
  const { border, fill } = PIN_COLOR_CLASSES[pin.colorToken];
  const wrapper = document.createElement("div");
  wrapper.className = "group pointer-events-auto p-2";
  wrapper.setAttribute(PROJECT_DROP_ATTRIBUTE, pin.id);
  wrapper.title = pin.label;
  const dot = document.createElement("div");
  dot.className = [
    "size-4 rounded-full border-2 transition-transform duration-200 ease-out group-data-active:scale-150",
    border,
    pin.funded ? fill : "bg-surface",
    allocated ? "ring-2 ring-accent ring-offset-1 ring-offset-surface" : "",
  ].join(" ");
  wrapper.append(dot);
  return wrapper;
}

function headquartersElement(hq: HeadquartersMarker, allocated: boolean): HTMLElement {
  // Squares, so headquarters read differently from round project pins. A coin dropped here is an
  // organization donation; like pins, the padded wrapper is the drop area and grows while hovered.
  const wrapper = document.createElement("div");
  wrapper.className = "group pointer-events-auto p-2";
  wrapper.setAttribute(ORGANIZATION_DROP_ATTRIBUTE, hq.id);
  wrapper.title = hq.label;
  const square = document.createElement("div");
  square.className = [
    "size-3 rounded-sm border-2 border-surface bg-fg transition-transform duration-200 ease-out group-data-active:scale-150",
    // The gold ring while a coin hovers is the DESIGN.md drop-target cue, so it's an organization donation, not a click.
    allocated
      ? "ring-2 ring-accent ring-offset-1 ring-offset-surface"
      : "group-data-active:ring-2 group-data-active:ring-accent group-data-active:ring-offset-1 group-data-active:ring-offset-surface",
  ].join(" ");
  wrapper.append(square);
  return wrapper;
}

type GlobeProps = {
  layers: GlobeLayers;
  /** `targetKey`s of projects and organizations with coins in the allocation; their pins and
   * headquarters get a gold ring until sent. */
  allocatedKeys: ReadonlySet<string>;
};

type HtmlItem = { kind: "pin"; pin: ProjectPin } | { kind: "hq"; hq: HeadquartersMarker };

// react-globe.gl types layer accessors as `(obj: object) => …`; this narrows to our data.
const item = (d: object) => d as HtmlItem;
const position = (d: object) => {
  const i = item(d);
  return i.kind === "pin" ? i.pin : i.hq;
};
const htmlLat = (d: object) => position(d).lat;
const htmlLng = (d: object) => position(d).lng;

// Memoized: the screen re-renders on every coin drop, and each new accessor makes globe.gl redraw the land.
export const Globe = memo(function Globe({ layers, allocatedKeys }: GlobeProps) {
  const [containerRef, { width, height }] = useElementSize<HTMLDivElement>();
  const land = useLand();

  const colors = useMemo(
    () => ({
      sky: readToken("--globe-sky"),
      ocean: readToken("--globe-ocean"),
      land: readToken("--globe-land"),
      coast: readToken("--globe-coast"),
    }),
    [],
  );

  const globeMaterial = useMemo(
    () => new MeshPhongMaterial({ color: colors.ocean, shininess: 0 }),
    [colors.ocean],
  );

  // globe.gl has one HTML layer, so pins and headquarters share it.
  const htmlItems = useMemo<HtmlItem[]>(
    () => [
      ...layers.pins.map((pin) => ({ kind: "pin" as const, pin })),
      ...layers.headquarters.map((hq) => ({ kind: "hq" as const, hq })),
    ],
    [layers],
  );

  // Stable, so globe.gl only rebuilds the elements when the pins or the allocation change.
  const htmlElement = useCallback(
    (d: object) => {
      const i = item(d);
      return i.kind === "pin"
        ? pinElement(i.pin, allocatedKeys.has(targetKey({ kind: "project", id: i.pin.id })))
        : headquartersElement(i.hq, allocatedKeys.has(targetKey({ kind: "organization", id: i.hq.id })));
    },
    [allocatedKeys],
  );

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
          htmlElementsData={htmlItems}
          htmlLat={htmlLat}
          htmlLng={htmlLng}
          htmlElement={htmlElement}
          htmlTransitionDuration={0}
        />
      )}
    </div>
  );
});
