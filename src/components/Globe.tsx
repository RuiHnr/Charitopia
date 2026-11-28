"use client";

import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import GlobeGL, { type GlobeMethods } from "react-globe.gl";
import { MeshPhongMaterial } from "three";
import { useElementSize } from "@/hooks/useElementSize";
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

function pinElement(pin: ProjectPin, allocated: boolean, selected: boolean): HTMLElement {
  // HTML instead of WebGL points: hollow vs filled is plain CSS, and a coin drop can find the pin
  // with elementsFromPoint (globe.gl hides elements on the far side, so only visible pins match).
  // The transparent padding is a bigger drop area than the dot itself.
  const { border, fill } = PIN_COLOR_CLASSES[pin.colorToken];
  const wrapper = document.createElement("div");
  wrapper.className = "group pointer-events-auto cursor-pointer p-2 outline-none";
  wrapper.setAttribute(PROJECT_DROP_ATTRIBUTE, pin.id);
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
    // Selected (picked in search) wins over allocated: blue marks what the donor is looking at.
    selected
      ? "scale-150 ring-2 ring-primary ring-offset-1 ring-offset-surface"
      : allocated
        ? "ring-2 ring-accent ring-offset-1 ring-offset-surface"
        : "",
  ].join(" ");
  wrapper.append(dot);
  return wrapper;
}

function headquartersElement(hq: HeadquartersMarker, allocated: boolean, selected: boolean): HTMLElement {
  // Squares, so headquarters read differently from round project pins. A coin dropped here is an
  // organization donation; like pins, the padded wrapper is the drop area. globe.gl positions the
  // wrapper with `transform`, so the scale lives on the inner square: scaling the positioned
  // element itself would scale its screen offset too.
  const wrapper = document.createElement("div");
  wrapper.className = "group pointer-events-auto p-2";
  wrapper.setAttribute(ORGANIZATION_DROP_ATTRIBUTE, hq.id);
  wrapper.title = hq.label;
  const square = document.createElement("div");
  square.className = [
    "size-3 rounded-sm border-2 border-surface bg-fg transition-transform duration-200 ease-out group-data-active:scale-150",
    // Selected (picked in search) wins over allocated, as on pins. Otherwise the gold ring while a
    // coin hovers is the DESIGN.md drop-target cue: money goes here, it isn't a click.
    selected
      ? "scale-150 ring-2 ring-primary ring-offset-1 ring-offset-surface"
      : allocated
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
  /** Where the camera should fly; a new object flies again, even to the same place. */
  focus: GlobeFocus | null;
};

/** A camera target on the globe; `selected` marks that pin or headquarters marker in blue. */
export type GlobeFocus = {
  lat: number;
  lng: number;
  selected: { kind: "project" | "organization"; id: string };
};

// A clear canvas, not a color: the page's radial halo shows through behind the globe.
// globe.gl parses this with polished, which doesn't know the `transparent` keyword.
const CLEAR_CANVAS = "rgba(0, 0, 0, 0)";

// Recolored from Natural Earth II by scripts/recolor-globe-texture.ts; bundled so it works offline.
const GLOBE_TEXTURE_URL = "/globe/earth.jpg";
/** How much the texture lights itself (0 = scene lights only); see the effect in Globe. */
const TEXTURE_SELF_LIGHT = 0.5;
/** A local file: if it takes longer than this, something is wrong and the plain ocean is better than nothing. */
const TEXTURE_TIMEOUT_MS = 4000;

/** Close enough to see the region around the target, far enough to keep the continent. */
const FOCUS_ALTITUDE = 1.2;
const FLY_MS = 1200;

function isSelected(focus: GlobeFocus | null, kind: GlobeFocus["selected"]["kind"], id: string): boolean {
  return focus?.selected.kind === kind && focus.selected.id === id;
}

type HtmlItem = { kind: "pin"; pin: ProjectPin } | { kind: "hq"; hq: HeadquartersMarker };

// react-globe.gl types layer accessors as `(obj: object) => …`; this narrows to our data.
const item = (d: object) => d as HtmlItem;
const position = (d: object) => {
  const i = item(d);
  return i.kind === "pin" ? i.pin : i.hq;
};
const htmlLat = (d: object) => position(d).lat;
const htmlLng = (d: object) => position(d).lng;

// Memoized: the screen re-renders on every coin drop, and each new accessor makes globe.gl rebuild its layers.
export const Globe = memo(function Globe({ layers, allocatedKeys, focus }: GlobeProps) {
  const [containerRef, { width, height }] = useElementSize<HTMLDivElement>();
  const globeRef = useRef<GlobeMethods | undefined>(undefined);
  // A pick made while the globe is still mounting would find no ref; `ready` replays it once it can fly.
  const [ready, setReady] = useState(false);
  const onGlobeReady = useCallback(() => setReady(true), []);

  useEffect(() => {
    if (!focus || !ready) return;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    globeRef.current?.pointOfView({ lat: focus.lat, lng: focus.lng, altitude: FOCUS_ALTITUDE }, reduceMotion ? 0 : FLY_MS);
  }, [focus, ready]);

  const ocean = useMemo(() => readToken("--globe-ocean"), []);

  // The ocean color shows until the texture loads, and stays if it never does.
  const globeMaterial = useMemo(() => new MeshPhongMaterial({ color: ocean, shininess: 0 }), [ocean]);

  // globe.gl waits for its image before it shows the globe at all, so the image is preloaded and only
  // handed over once it loaded: a missing file then means the plain ocean sphere, not an empty screen.
  const [texture, setTexture] = useState<"loading" | "ok" | "missing">("loading");
  useEffect(() => {
    let settled = false;
    const settle = (result: "ok" | "missing", reason?: string) => {
      if (settled) return;
      settled = true;
      clearTimeout(timeout);
      if (reason) console.error(`Globe texture ${GLOBE_TEXTURE_URL}: ${reason}; showing the plain ocean`);
      setTexture(result);
    };
    const timeout = setTimeout(() => settle("missing", `no response after ${TEXTURE_TIMEOUT_MS} ms`), TEXTURE_TIMEOUT_MS);
    const img = new Image();
    img.onload = () => settle("ok");
    img.onerror = () => settle("missing", "failed to load");
    img.src = GLOBE_TEXTURE_URL;
    return () => {
      settled = true;
      clearTimeout(timeout);
      img.onload = img.onerror = null;
    };
  }, []);

  // The default scene lights grey a texture out. globe.gl is ready once the texture is on the
  // material, so reuse it as a self-lit copy: pastel colors stay bright, the day side keeps soft shading.
  useEffect(() => {
    const map = globeMaterial.map;
    if (!ready || !map) return;
    globeMaterial.emissiveMap = map;
    globeMaterial.emissive.set("#ffffff");
    globeMaterial.emissiveIntensity = TEXTURE_SELF_LIGHT;
    globeMaterial.needsUpdate = true;
  }, [ready, globeMaterial]);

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
        ? pinElement(
            i.pin,
            allocatedKeys.has(targetKey({ kind: "project", id: i.pin.id })),
            isSelected(focus, "project", i.pin.id),
          )
        : headquartersElement(
            i.hq,
            allocatedKeys.has(targetKey({ kind: "organization", id: i.hq.id })),
            isSelected(focus, "organization", i.hq.id),
          );
    },
    [allocatedKeys, focus],
  );

  return (
    <div ref={containerRef} className="size-full">
      {width > 0 && texture !== "loading" && (
        <GlobeGL
          ref={globeRef}
          onGlobeReady={onGlobeReady}
          width={width}
          height={height}
          backgroundColor={CLEAR_CANVAS}
          globeMaterial={globeMaterial}
          globeImageUrl={texture === "ok" ? GLOBE_TEXTURE_URL : undefined}
          showAtmosphere
          atmosphereColor={ocean}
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
