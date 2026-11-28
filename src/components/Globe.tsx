"use client";

import { useReducedMotion } from "motion/react";
import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import GlobeGL, { type GlobeMethods } from "react-globe.gl";
import { Color, MeshLambertMaterial, MeshPhongMaterial } from "three";
import { useElementSize } from "@/hooks/useElementSize";
import { useGlobeFlow, type ChipItem, type RiverPath } from "@/hooks/useGlobeFlow";
import { useLand } from "@/hooks/useLand";
import { targetKey } from "@/lib/allocation";
import { ORGANIZATION_DROP_ATTRIBUTE, PROJECT_DROP_ATTRIBUTE } from "@/lib/drop-target";
import type { FlowPlan } from "@/lib/flow";
import type { GlobeLayers, HeadquartersMarker, ProjectPin } from "@/lib/types";
import { createIntroLook, type IntroLook } from "./globe-intro-look";
import { GLIDE_MS, INTRO_CENTER, introAltitude, OVERVIEW, type IntroBuilding } from "./utopia-content";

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

/** A gold ring that keeps pinging around a marker the money just reached (the flow's "light up"). */
function landedPulse(): HTMLElement {
  const ring = document.createElement("span");
  ring.className = "absolute -inset-1 animate-ping rounded-full bg-accent opacity-60 motion-reduce:animate-none motion-reduce:opacity-40";
  return ring;
}

function pinElement(pin: ProjectPin, allocated: boolean, selected: boolean, landed = false): HTMLElement {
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
    "relative size-4 rounded-full border-2 transition-transform duration-200 ease-out group-data-active:scale-150 group-focus-visible:outline-2 group-focus-visible:outline-offset-2 group-focus-visible:outline-ring",
    border,
    pin.funded ? fill : "bg-surface",
    // Selected (picked in search) wins over allocated: blue marks what the donor is looking at.
    selected
      ? "scale-150 ring-2 ring-primary ring-offset-1 ring-offset-surface"
      : allocated
        ? "ring-2 ring-accent ring-offset-1 ring-offset-surface"
        : "",
  ].join(" ");
  if (landed) dot.append(landedPulse());
  wrapper.append(dot);
  return wrapper;
}

function headquartersElement(hq: HeadquartersMarker, allocated: boolean, selected: boolean, landed = false): HTMLElement {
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
    "relative size-3 rounded-sm border-2 border-surface bg-fg transition-transform duration-200 ease-out group-data-active:scale-150",
    // Selected (picked in search) wins over allocated, as on pins. Otherwise the gold ring while a
    // coin hovers is the DESIGN.md drop-target cue: money goes here, it isn't a click.
    selected
      ? "scale-150 ring-2 ring-primary ring-offset-1 ring-offset-surface"
      : allocated
        ? "ring-2 ring-accent ring-offset-1 ring-offset-surface"
        : "group-data-active:ring-2 group-data-active:ring-accent group-data-active:ring-offset-1 group-data-active:ring-offset-surface",
  ].join(" ");
  if (landed) square.append(landedPulse());
  wrapper.append(square);
  return wrapper;
}

/**
 * An instant pointOfView jump leaves globe.gl's "behind the globe" check stale, so some markers stay
 * hidden. A controls `change` event (what a manual rotation sends) makes it re-check every marker.
 */
function refreshVisibility(globe: GlobeMethods) {
  // Next frame: the check reads the camera only after the renderer has applied the jump.
  requestAnimationFrame(() => globe.controls().dispatchEvent({ type: "change" }));
}

/**
 * `intro`: the utopia. Buildings instead of pins, camera locked on Munich.
 * `twist`: the buildings glide to their real projects while the camera pulls back.
 * `real`: project pins and headquarters, free to rotate.
 */
export type GlobeStage = "intro" | "twist" | "real";

type GlobeProps = {
  layers: GlobeLayers;
  /** `targetKey`s of projects and organizations with coins in the allocation; their pins and
   * headquarters get a gold ring until sent. */
  allocatedKeys: ReadonlySet<string>;
  /** Where the camera should fly; a new object flies again, even to the same place. */
  focus: GlobeFocus | null;
  stage?: GlobeStage;
  /** Stable objects: globe.gl tracks elements by object identity, which is what lets them glide. */
  buildings?: readonly IntroBuilding[];
  /** The money flow after Send: golden rivers via each headquarters; a new plan plays again. */
  flow?: FlowPlan | null;
  /** The gold has reached every destination (immediately with reduced motion). */
  onFlowLanded?: () => void;
  /** `targetKey`s of pins and headquarters the money just reached; they pulse gold. */
  landedKeys?: ReadonlySet<string>;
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

/** Close enough to see the region around the target, far enough to keep the continent. */
const FOCUS_ALTITUDE = 1.2;
const FLY_MS = 1200;

function isSelected(focus: GlobeFocus | null, kind: GlobeFocus["selected"]["kind"], id: string): boolean {
  return focus?.selected.kind === kind && focus.selected.id === id;
}

type HtmlItem = { kind: "pin"; pin: ProjectPin } | { kind: "hq"; hq: HeadquartersMarker } | IntroBuilding | ChipItem;

// react-globe.gl types layer accessors as `(obj: object) => …`; this narrows to our data.
const item = (d: object) => d as HtmlItem;
const NO_BUILDINGS: readonly IntroBuilding[] = [];
const NO_KEYS: ReadonlySet<string> = new Set();
// react-globe.gl types path accessors as `(obj: object) => …` too.
const river = (d: object) => d as RiverPath;
const pointLat = (p: object) => (p as { lat: number }).lat;
const pointLng = (p: object) => (p as { lng: number }).lng;
// Given a modifier, globe.gl stops hiding markers itself. The intro buildings all stand on the side
// facing the camera, so they skip the "behind the globe" check, which can lag after a camera jump.
const keepVisible = () => {};
// The intro raises the land like a model globe; the twist lowers it back to the real globe's height.
const INTRO_LAND_ALTITUDE = 0.012;
const LAND_ALTITUDE = 0.005;
// Country borders would break the toy look; the real globe draws them again after the twist.
const noStroke = () => null;

// Memoized: the screen re-renders on every coin drop, and each new accessor makes globe.gl redraw the land.
export const Globe = memo(function Globe({
  layers,
  allocatedKeys,
  focus,
  stage = "real",
  buildings = NO_BUILDINGS,
  flow = null,
  onFlowLanded,
  landedKeys = NO_KEYS,
}: GlobeProps) {
  const [containerRef, { width, height }] = useElementSize<HTMLDivElement>();
  const land = useLand();
  const globeRef = useRef<GlobeMethods | undefined>(undefined);
  // A pick made while the globe is still mounting would find no ref; `ready` replays it once it can fly.
  const [ready, setReady] = useState(false);
  const reduceMotion = useReducedMotion();
  const twisting = stage === "twist";
  const lastStage = useRef(stage);
  const flowState = useGlobeFlow({ globeRef, ready, plan: flow, reduceMotion: !!reduceMotion, onLanded: onFlowLanded });

  useEffect(() => {
    if (!focus || !ready) return;
    globeRef.current?.pointOfView({ lat: focus.lat, lng: focus.lng, altitude: FOCUS_ALTITUDE }, reduceMotion ? 0 : FLY_MS);
  }, [focus, ready, reduceMotion]);

  const colors = useMemo(
    () => ({
      ocean: readToken("--globe-ocean"),
      land: readToken("--globe-land"),
      coast: readToken("--globe-coast"),
    }),
    [],
  );
  const introPalette = useMemo(
    () => ({
      intro: {
        ocean: readToken("--globe-intro-ocean"),
        land: readToken("--globe-intro-land"),
        coast: readToken("--globe-intro-coast"),
        cloud: readToken("--globe-intro-cloud"),
        shadow: readToken("--globe-intro-shadow"),
      },
      real: colors,
    }),
    [colors],
  );

  const globeMaterial = useMemo(
    () => new MeshPhongMaterial({ color: colors.ocean, shininess: 0 }),
    [colors.ocean],
  );
  // Shared, lit land materials for the intro: the twist fades their colors without re-processing
  // every country. Afterwards globe.gl's own flat materials take over again, exactly as before.
  const introCap = useMemo(() => new MeshLambertMaterial(), []);
  const introSide = useMemo(() => new MeshLambertMaterial(), []);
  const introLook = useRef<IntroLook | null>(null);
  const toy = stage !== "real";
  const capStroke = useCallback(() => colors.coast, [colors.coast]);

  // Liquid gold (DESIGN.md: gold = money): a soft glow under the river, a bright shimmer flowing on it.
  const gold = useMemo(() => {
    const accent = readToken("--accent");
    const { r, g, b } = new Color(accent);
    return { river: accent, glow: `rgba(${Math.round(r * 255)}, ${Math.round(g * 255)}, ${Math.round(b * 255)}, 0.35)`, shimmer: readToken("--accent-soft") };
  }, []);
  const { progress, riverAltitude } = flowState;
  // With reduced motion there is no flow to watch: no rivers, the pins just light up.
  const pathsData = useMemo(() => (reduceMotion ? [] : flowState.paths), [reduceMotion, flowState.paths]);
  const pathPoints = useCallback((d: object) => river(d).leg.points, []);
  const pathAltitude = useCallback(() => riverAltitude, [riverAltitude]);
  const pathColor = useCallback((d: object) => gold[river(d).layer], [gold]);
  const pathStroke = useCallback((d: object) => {
    const { leg, layer } = river(d);
    return layer === "glow" ? leg.widthPx + 6 : layer === "shimmer" ? Math.max(1, leg.widthPx * 0.4) : leg.widthPx;
  }, []);
  // A dash as long as the progress plus a full-length gap shows exactly the part the gold has covered.
  // The shimmer only starts once its river is complete, as short dashes flowing downstream.
  const pathDashLength = useCallback(
    (d: object) => (river(d).layer === "shimmer" ? (progress(river(d).leg) < 1 ? 0 : 0.04) : progress(river(d).leg)),
    [progress],
  );
  const pathDashGap = useCallback(
    (d: object) => (river(d).layer === "shimmer" ? (progress(river(d).leg) < 1 ? 1 : 0.1) : progress(river(d).leg) < 1 ? 1 : 0),
    [progress],
  );
  const pathDashAnimateTime = useCallback((d: object) => (river(d).layer === "shimmer" ? 1600 : 0), []);

  // globe.gl has one HTML layer, so pins and headquarters share it (and the buildings, in the intro).
  const htmlItems = useMemo<HtmlItem[]>(
    () =>
      stage === "real"
        ? [
            ...layers.pins.map((pin) => ({ kind: "pin" as const, pin })),
            ...layers.headquarters.map((hq) => ({ kind: "hq" as const, hq })),
            ...flowState.chipItems,
          ]
        : [...buildings], // a new array is fine: globe.gl matches the building objects inside it
    [layers, stage, buildings, flowState.chipItems],
  );

  // In the twist a building's position becomes its projects' spot; globe.gl tweens the change.
  const position = useCallback(
    (d: object) => {
      const i = item(d);
      if (i.kind === "building") return twisting && i.target ? i.target : i.home;
      if (i.kind === "chip") return i.chip.at;
      return i.kind === "pin" ? i.pin : i.hq;
    },
    [twisting],
  );
  const htmlLat = useCallback((d: object) => position(d).lat, [position]);
  const htmlLng = useCallback((d: object) => position(d).lng, [position]);

  // The intro is locked on Munich so the buildings (the drop targets) never move under a dragged hand.
  useEffect(() => {
    const globe = globeRef.current;
    if (!ready || !globe) return;
    const controls = globe.controls();
    controls.enableRotate = stage === "real";
    controls.enableZoom = stage === "real";
    if (stage === "intro") {
      globe.pointOfView({ ...INTRO_CENTER, altitude: introAltitude(width, height) }, 0);
      introLook.current?.aim(globe.camera().position);
    }
    if (stage === "twist") globe.pointOfView(OVERVIEW, reduceMotion ? 0 : GLIDE_MS);
    // "Skip" goes from the intro straight to the real globe: pull back to the overview it would have reached.
    if (stage === "real" && lastStage.current === "intro") globe.pointOfView(OVERVIEW, reduceMotion ? 0 : FLY_MS);
    // After the twist's camera tween the check can lag too; re-run it so edge pins show.
    if (stage === "real") refreshVisibility(globe);
    lastStage.current = stage;
  }, [ready, stage, reduceMotion, width, height]);

  // The toy look: created when the intro starts, faded out during the twist, removed on the real globe.
  useEffect(() => {
    const globe = globeRef.current;
    if (!ready || !globe) return;
    if (stage === "real") {
      introLook.current?.dispose();
      introLook.current = null;
      return;
    }
    if (!introLook.current) {
      introLook.current = createIntroLook({
        scene: globe.scene(),
        radius: globe.getGlobeRadius(),
        lights: globe.lights(),
        ocean: globeMaterial,
        cap: introCap,
        side: introSide,
        palette: introPalette,
      });
      introLook.current.aim(globe.camera().position);
    }
    const look = introLook.current;
    if (stage === "intro") look.mix(0);

    let frame = 0;
    const start = performance.now();
    let last = start;
    const tick = (now: number) => {
      if (!reduceMotion) look.drift(now - last);
      last = now;
      if (stage === "twist") look.mix(reduceMotion ? 1 : (now - start) / GLIDE_MS);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [ready, stage, reduceMotion, globeMaterial, introCap, introSide, introPalette]);

  useEffect(
    () => () => {
      introLook.current?.dispose();
      introLook.current = null;
    },
    [],
  );

  // Stable, so globe.gl only rebuilds the elements when the pins or the allocation change.
  const htmlElement = useCallback(
    (d: object) => {
      const i = item(d);
      if (i.kind === "building" || i.kind === "chip") return i.element;
      if (i.kind === "pin") {
        const key = targetKey({ kind: "project", id: i.pin.id });
        return pinElement(i.pin, allocatedKeys.has(key), isSelected(focus, "project", i.pin.id), landedKeys.has(key));
      }
      const key = targetKey({ kind: "organization", id: i.hq.id });
      return headquartersElement(i.hq, allocatedKeys.has(key), isSelected(focus, "organization", i.hq.id), landedKeys.has(key));
    },
    [allocatedKeys, focus, landedKeys],
  );

  return (
    // `isolate`: globe.gl gives each HTML marker a z-index by depth; without its own stacking context
    // those markers would rise above overlays such as the archetype card.
    <div ref={containerRef} className="isolate size-full">
      {width > 0 && (
        <GlobeGL
          ref={globeRef}
          onGlobeReady={() => {
            // Returning donors skip the intro; start them on the overview instead of 0°/0°.
            const globe = globeRef.current;
            if (stage === "real" && globe) {
              globe.pointOfView(OVERVIEW, 0);
              refreshVisibility(globe);
            }
            setReady(true);
          }}
          width={width}
          height={height}
          backgroundColor={CLEAR_CANVAS}
          globeMaterial={globeMaterial}
          showAtmosphere
          atmosphereColor={colors.ocean}
          polygonsData={land}
          polygonCapColor={() => colors.land}
          polygonSideColor={() => colors.coast}
          polygonStrokeColor={toy ? noStroke : capStroke}
          polygonCapMaterial={toy ? introCap : undefined}
          polygonSideMaterial={toy ? introSide : undefined}
          polygonAltitude={stage === "intro" ? INTRO_LAND_ALTITUDE : LAND_ALTITUDE}
          polygonsTransitionDuration={twisting && !reduceMotion ? GLIDE_MS : 0}
          htmlElementsData={htmlItems}
          htmlLat={htmlLat}
          htmlLng={htmlLng}
          htmlElement={htmlElement}
          htmlTransitionDuration={twisting && !reduceMotion ? GLIDE_MS : 0}
          htmlElementVisibilityModifier={stage === "intro" ? keepVisible : undefined}
          pathsData={pathsData}
          pathPoints={pathPoints}
          pathPointLat={pointLat}
          pathPointLng={pointLng}
          pathPointAlt={pathAltitude}
          pathColor={pathColor}
          pathStroke={pathStroke}
          pathDashLength={pathDashLength}
          pathDashGap={pathDashGap}
          pathDashInitialGap={0}
          pathDashAnimateTime={pathDashAnimateTime}
          pathTransitionDuration={0}
        />
      )}
    </div>
  );
});
