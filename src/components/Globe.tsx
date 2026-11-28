"use client";

import { memo, useCallback, useMemo } from "react";
import GlobeGL from "react-globe.gl";
import { MeshPhongMaterial } from "three";
import { useElementSize } from "@/hooks/useElementSize";
import { useLand } from "@/hooks/useLand";
import { PIN_DROP_ATTRIBUTE } from "@/lib/pin-drop";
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
  wrapper.className = "group pointer-events-auto cursor-pointer p-2 outline-none";
  wrapper.setAttribute(PIN_DROP_ATTRIBUTE, pin.id);
  wrapper.title = pin.label;
  // A real button for keyboards and screen readers; GlobeScreen opens the project card on activation.
  wrapper.tabIndex = 0;
  wrapper.setAttribute("role", "button");
  wrapper.setAttribute("aria-label", `Open ${pin.label}`);
  const dot = document.createElement("div");
  dot.className = [
    "size-4 rounded-full border-2 transition-transform duration-200 ease-out group-data-active:scale-150 group-focus-visible:outline-2 group-focus-visible:outline-offset-2 group-focus-visible:outline-ring",
    border,
    pin.funded ? fill : "bg-surface",
    allocated ? "ring-2 ring-accent ring-offset-1 ring-offset-surface" : "",
  ].join(" ");
  wrapper.append(dot);
  return wrapper;
}

function headquartersElement(hq: HeadquartersMarker): HTMLElement {
  // Squares, so headquarters read differently from round project pins. The HTML layer ignores the
  // pointer by default; re-enable it so the hover title (with the admin share) shows.
  const el = document.createElement("div");
  el.className = "pointer-events-auto size-3 rounded-sm border-2 border-surface bg-fg";
  el.title = hq.label;
  return el;
}

type GlobeProps = {
  layers: GlobeLayers;
  /** Projects with coins in the allocation; their pins get a gold ring until sent. */
  allocatedProjectIds: ReadonlySet<string>;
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
export const Globe = memo(function Globe({ layers, allocatedProjectIds }: GlobeProps) {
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
      return i.kind === "pin" ? pinElement(i.pin, allocatedProjectIds.has(i.pin.id)) : headquartersElement(i.hq);
    },
    [allocatedProjectIds],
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
