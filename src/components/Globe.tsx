"use client";

import { Building2, type LucideIcon } from "lucide-react";
import { animate, useMotionValue, useMotionValueEvent, useReducedMotion } from "motion/react";
import { createElement, memo, useCallback, useEffect, useMemo, useRef, useState, type MutableRefObject } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import GlobeGL, { type GlobeMethods } from "react-globe.gl";
import { Color, MeshLambertMaterial, MeshPhongMaterial, PerspectiveCamera, type Texture } from "three";
import { useElementSize } from "@/hooks/useElementSize";
import { useGlobeFlow, type OverlayItem } from "@/hooks/useGlobeFlow";
import { useLand, type LandFeature } from "@/hooks/useLand";
import { targetKey } from "@/lib/allocation";
import { ORGANIZATION_DROP_ATTRIBUTE, PIN_ATTRIBUTE, PROJECT_DROP_ATTRIBUTE } from "@/lib/drop-target";
import { headquartersSizePx, pinSizePx } from "@/lib/pin-size";
import type { FlowPlan, Landing } from "@/lib/flow";
import { spreadView, type SpreadView } from "@/lib/marker-spread";
import { MUNICH_ORIGIN, originMarker, overviewFor, type DonorOrigin, type OriginMarker } from "@/lib/origin";
import type { GlobeLayers, HeadquartersMarker, ProjectPin } from "@/lib/types";
import { CATEGORY_ICON } from "./category-icons";
import { createIntroLook, type IntroLook } from "./globe-intro-look";
import { GLIDE_MS, INTRO_CENTER, introAltitude, type IntroBuilding } from "./utopia-content";

/** WebGL can't read CSS variables, so token colors are resolved once at mount. */
function readToken(name: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

// Pins are plain DOM built by globe.gl, not React, so each category's lucide icon (the same one the
// project card shows) is rendered to SVG markup once.
const iconSvg = (icon: LucideIcon) => renderToStaticMarkup(createElement(icon, { className: "size-full", "aria-hidden": true }));

// Full class names (not built from the category) so Tailwind sees them in the source.
// The same building the Browse panel's Organizations tab shows.
const HEADQUARTERS_SVG = iconSvg(Building2);

const PIN_CATEGORY: Record<ProjectPin["colorToken"], { border: string; text: string; svg: string }> = {
  "--cat-education": { border: "border-cat-education", text: "text-cat-education", svg: iconSvg(CATEGORY_ICON.education) },
  "--cat-environment": { border: "border-cat-environment", text: "text-cat-environment", svg: iconSvg(CATEGORY_ICON.environment) },
  "--cat-animals": { border: "border-cat-animals", text: "text-cat-animals", svg: iconSvg(CATEGORY_ICON.animals) },
  "--cat-health": { border: "border-cat-health", text: "text-cat-health", svg: iconSvg(CATEGORY_ICON.health) },
  "--cat-community": { border: "border-cat-community", text: "text-cat-community", svg: iconSvg(CATEGORY_ICON.community) },
  "--cat-emergency": { border: "border-cat-emergency", text: "text-cat-emergency", svg: iconSvg(CATEGORY_ICON.emergency) },
};

/** A steady, soft gold halo around a marker the money just reached (the flow's "light up"; no blinking). */
function landedPulse(): HTMLElement {
  const halo = document.createElement("span");
  halo.className = "absolute -inset-1.5 -z-10 rounded-full bg-accent opacity-50 shadow-md";
  return halo;
}

function pinElement(pin: ProjectPin, allocated: boolean, selected: boolean, landed = false): HTMLElement {
  // HTML instead of WebGL points: unfunded vs funded is plain CSS, and a coin drop can find the pin
  // with elementsFromPoint (globe.gl hides elements on the far side, so only visible pins match).
  // The transparent padding is a bigger drop area than the pin itself.
  const { border, text, svg } = PIN_CATEGORY[pin.colorToken];
  const wrapper = document.createElement("div");
  wrapper.className = "group pointer-events-auto cursor-pointer p-2 outline-none";
  wrapper.setAttribute(PROJECT_DROP_ATTRIBUTE, pin.id);
  wrapper.setAttribute(PIN_ATTRIBUTE, pin.id);
  wrapper.title = pin.label;
  // A real button for keyboards and screen readers; GlobeScreen opens the project card on activation.
  wrapper.tabIndex = 0;
  wrapper.setAttribute("role", "button");
  wrapper.setAttribute("aria-label", `Open ${pin.label}`);
  // Both states are a white disc with a ring and the category icon. Unfunded is all grey (the icon's
  // shape still names the category); funded has ring and icon in the category colour and one fixed,
  // bigger size (pinSizePx), whatever the amount: the donor gave here, but one donation doesn't finish
  // the project. A funded pin is already bigger, so it grows less when selected or hovered by a coin. The
  // unfunded 28px is mirrored by ProjectDisc's PIN_SCALE.
  const look = pin.funded
    ? { marker: `${border} group-data-active:scale-125`, selected: "scale-125", icon: text }
    : { marker: "border-fg-muted/60 group-data-active:scale-150", selected: "scale-150", icon: "text-fg-muted opacity-60" };
  const sizePx = pinSizePx(pin.givenEur);
  const marker = document.createElement("div");
  // The size is continuous, so it can't be a Tailwind class.
  marker.style.width = marker.style.height = `${sizePx}px`;
  marker.className = [
    "relative flex items-center justify-center rounded-full border-2 bg-surface shadow-sm transition-transform duration-200 ease-out group-focus-visible:outline-2 group-focus-visible:outline-offset-2 group-focus-visible:outline-ring",
    look.marker,
    // Selected (picked in search) wins over allocated: blue marks what the donor is looking at.
    // Otherwise the gold ring while a coin hovers is the DESIGN.md drop-target cue, as on headquarters.
    selected
      ? `${look.selected} ring-2 ring-primary ring-offset-1 ring-offset-surface`
      : allocated
        ? "ring-2 ring-accent ring-offset-1 ring-offset-surface"
        : "group-data-active:ring-2 group-data-active:ring-accent group-data-active:ring-offset-1 group-data-active:ring-offset-surface",
  ].join(" ");
  const icon = document.createElement("span");
  icon.className = `flex ${look.icon}`;
  // The icon keeps 4/7 of the pin (16px in the 28px base pin).
  icon.style.width = icon.style.height = `${Math.round((sizePx * 4) / 7)}px`;
  icon.innerHTML = svg;
  marker.append(icon);
  if (landed) marker.append(landedPulse());
  wrapper.append(marker);
  return wrapper;
}

function headquartersElement(hq: HeadquartersMarker, allocated: boolean, selected: boolean, landed = false): HTMLElement {
  // Squares, so headquarters read differently from round project pins. A coin dropped here is an
  // organization donation; like pins, the padded wrapper is the drop area. globe.gl positions the
  // wrapper with `transform`, so the scale lives on the inner square: scaling the positioned
  // element itself would scale its screen offset too.
  const wrapper = document.createElement("div");
  wrapper.className = "group pointer-events-auto cursor-pointer p-2 outline-none";
  wrapper.dataset.hqId = hq.id;
  wrapper.tabIndex = 0;
  wrapper.setAttribute("role", "button");
  wrapper.setAttribute("aria-label", `Open ${hq.label}`);
  wrapper.setAttribute(ORGANIZATION_DROP_ATTRIBUTE, hq.id);
  wrapper.title = hq.label;
  const square = document.createElement("div");
  // Bigger once the donor sent anything through this organization (headquartersSizePx).
  const sizePx = headquartersSizePx(hq.givenEur);
  square.style.width = square.style.height = `${sizePx}px`;
  square.className = [
    "relative flex items-center justify-center rounded-sm border-2 border-surface bg-fg text-surface group-focus-visible:outline-2 group-focus-visible:outline-offset-2 group-focus-visible:outline-ring transition-transform duration-200 ease-out group-data-active:scale-150",
    // Selected (picked in search) wins over allocated, as on pins. Otherwise the gold ring while a
    // coin hovers is the DESIGN.md drop-target cue: money goes here, it isn't a click.
    selected
      ? "scale-150 ring-2 ring-primary ring-offset-1 ring-offset-surface"
      : allocated
        ? "ring-2 ring-accent ring-offset-1 ring-offset-surface"
        : "group-data-active:ring-2 group-data-active:ring-accent group-data-active:ring-offset-1 group-data-active:ring-offset-surface",
  ].join(" ");
  const icon = document.createElement("span");
  icon.className = "flex";
  // Same 4/7 share as the pin icons: 12px in the 20px base marker.
  icon.style.width = icon.style.height = `${Math.round((sizePx * 4) / 7)}px`;
  icon.innerHTML = HEADQUARTERS_SVG;
  square.append(icon);
  if (landed) square.append(landedPulse());
  wrapper.append(square);
  return wrapper;
}

/**
 * Where every flight starts (ADR 0006): a gold beacon, because the money sets off from here (DESIGN.md:
 * gold is money), with a pulsing halo and a label. Round and dotless, so it never reads as a project
 * pin or a headquarters square. It takes no pointer events, so it never blocks a pin or a coin drop
 * underneath. A new element (the origin moved) fades and grows in.
 */
function originElement(marker: OriginMarker): HTMLElement {
  const wrapper = document.createElement("div");
  wrapper.className = "pointer-events-none relative flex size-6 items-center justify-center";
  wrapper.dataset.origin = marker.label;
  wrapper.setAttribute("role", "img");
  wrapper.setAttribute("aria-label", marker.description);
  wrapper.title = marker.description;
  const beacon = document.createElement("div");
  beacon.className =
    "relative flex size-6 scale-50 items-center justify-center opacity-0 transition duration-300 ease-out motion-reduce:transition-none";
  const halo = document.createElement("span");
  halo.className = "absolute inset-0 rounded-full bg-accent opacity-60 motion-safe:animate-ping";
  const core = document.createElement("span");
  core.className = "relative size-3.5 rounded-full border-2 border-surface bg-accent shadow-md";
  const label = document.createElement("span");
  // Below the beacon and out of the layout, so the beacon itself stays centered on the origin.
  label.className = "absolute left-1/2 top-full mt-1 -translate-x-1/2 whitespace-nowrap rounded-full bg-surface px-2 py-0.5 text-xs font-medium text-fg shadow-sm";
  label.textContent = marker.label;
  beacon.append(halo, core);
  wrapper.append(beacon, label);
  // Next frame, so the browser has painted the start state and the transition runs.
  requestAnimationFrame(() => beacon.classList.remove("scale-50", "opacity-0"));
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
 * `intro`: the utopia. Buildings instead of pins, camera starts on Munich; the donor can turn it (no zoom).
 * `covered`: behind the twist's clouds. The real look and the overview, buildings still where they were dropped.
 * `twist`: the buildings glide to their real projects; the camera holds still.
 * `real`: project pins and headquarters, free to rotate.
 */
export type GlobeStage = "intro" | "covered" | "twist" | "real";

type GlobeProps = {
  layers: GlobeLayers;
  /** Reuse this scene as the cropped, rotating backdrop of My Impact. */
  impactView?: boolean;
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
  /** The rivers have reached their destinations: the pins can fill and grow. */
  onFlowArrived?: () => void;
  /** The gold has reached every destination and blinked (immediately with reduced motion). */
  onFlowLanded?: () => void;
  /** A destination marker's on-screen size once the donation counts, so its arrival ring fits. */
  markerSizeOf?: (landing: Landing) => number;
  /** `targetKey`s of pins and headquarters the money just reached; they pulse gold. */
  landedKeys?: ReadonlySet<string>;
  /** The donor origin (ADR 0006): its marker, and where the real globe's camera starts. */
  origin?: DonorOrigin;
  /** In the `covered` stage: the real globe is drawn (texture on, or given up on), so the clouds can part. */
  onRealLookReady?: () => void;
  /** The spread's view (`spreadView`) changed: the camera crossed a zoom step or turned a good way (ADR 0007). */
  onSpreadViewChange?: (view: SpreadView | null) => void;
  /** Filled with a lookup of the globe spot under a viewport point (null beside the globe). The
   *  donor can turn the intro globe, so only the globe's own camera knows where a drop lands. */
  spotFinderRef?: MutableRefObject<SpotFinder | null>;
};

/** The globe spot under a viewport point, or null when the point is beside the globe. */
export type SpotFinder = (clientX: number, clientY: number) => { lat: number; lng: number } | null;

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
/** How long the camera must rest before markers re-spread, and how long they take to glide there. */
const SPREAD_SETTLE_MS = 250;
const SPREAD_GLIDE_MS = 300;
/** Camera movement per frame that still counts as resting: about a tenth of a pixel at overview. */
const REST_DEG_PER_ALTITUDE = 0.005;
const REST_ZOOM_SHARE = 0.0005;

function isSelected(focus: GlobeFocus | null, kind: GlobeFocus["selected"]["kind"], id: string): boolean {
  return focus?.selected.kind === kind && focus.selected.id === id;
}

type HtmlItem =
  | { kind: "pin"; pin: ProjectPin }
  | { kind: "hq"; hq: HeadquartersMarker }
  | { kind: "origin"; marker: OriginMarker }
  | IntroBuilding
  | OverlayItem;

// react-globe.gl types layer accessors as `(obj: object) => …`; this narrows to our data.
const item = (d: object) => d as HtmlItem;
type TextureStatus = "loading" | "ok" | "missing";
/** Whether the globe texture loaded, remembered for the page visit. */
let textureStatus: Exclude<TextureStatus, "loading"> | null = null;
// The flow's overlays (admin chips, arrival rings) sit a hair above the markers they belong to:
// globe.gl stacks its HTML by distance to the camera, so the ring is drawn over the pin, not under
// it. Only a hair: any real height shows as parallax, the ring sliding off the pin's centre.
const htmlAltitude = (d: object) => (item(d).kind === "overlay" ? 0.001 : 0);
const NO_BUILDINGS: readonly IntroBuilding[] = [];
const NO_KEYS: ReadonlySet<string> = new Set();
// The texture already paints the land, so the real globe drops the shapes.
const NO_LAND: LandFeature[] = [];
// The intro raises the land like a model globe; the real globe keeps it flat.
const INTRO_LAND_ALTITUDE = 0.012;
const LAND_ALTITUDE = 0.005;
// Country borders would break the toy look; without the texture the real globe draws them again.
const noStroke = () => null;

// Memoized: the screen re-renders on every coin drop, and each new accessor makes globe.gl rebuild its layers.
export const Globe = memo(function Globe({
  layers,
  impactView = false,
  allocatedKeys,
  focus,
  stage = "real",
  buildings = NO_BUILDINGS,
  flow = null,
  onFlowArrived,
  onFlowLanded,
  markerSizeOf,
  landedKeys = NO_KEYS,
  origin = MUNICH_ORIGIN,
  onRealLookReady,
  onSpreadViewChange,
  spotFinderRef,
}: GlobeProps) {
  const [containerRef, { width, height }] = useElementSize<HTMLDivElement>();
  const land = useLand();
  const globeRef = useRef<GlobeMethods | undefined>(undefined);
  // A pick made while the globe is still mounting would find no ref; `ready` replays it once it can fly.
  const [ready, setReady] = useState(false);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    if (!spotFinderRef) return;
    spotFinderRef.current = (clientX, clientY) => {
      const globe = globeRef.current;
      const box = containerRef.current?.getBoundingClientRect();
      if (!globe || !box) return null;
      return globe.toGlobeCoords(clientX - box.left, clientY - box.top);
    };
    return () => {
      spotFinderRef.current = null;
    };
  }, [spotFinderRef, containerRef]);
  const savedView = useRef<{ lat: number; lng: number; altitude: number } | null>(null);
  const impactTransform = useRef({ x: 0, scale: 1 });
  const impactProgress = useMotionValue(0);
  const twisting = stage === "twist";
  const lastStage = useRef(stage);
  // Keyed on the coordinates, so an equal origin from a new render doesn't move the camera or marker.
  const { lat: originLat, lng: originLng, source: originSource } = origin;
  const overview = useMemo(() => overviewFor({ lat: originLat, lng: originLng }), [originLat, originLng]);
  const originItem = useMemo<HtmlItem>(
    () => ({ kind: "origin", marker: originMarker({ lat: originLat, lng: originLng, source: originSource }) }),
    [originLat, originLng, originSource],
  );
  const flowState = useGlobeFlow({
    globeRef,
    ready,
    plan: flow,
    reduceMotion: !!reduceMotion,
    size: { width, height },
    onArrived: onFlowArrived,
    onLanded: onFlowLanded,
    markerSizeOf,
  });

  useEffect(() => {
    if (!focus || !ready) return;
    globeRef.current?.pointOfView({ lat: focus.lat, lng: focus.lng, altitude: FOCUS_ALTITUDE }, reduceMotion ? 0 : FLY_MS);
  }, [focus, ready, reduceMotion]);

  const updateImpactProjection = useCallback((progress: number) => {
    const camera = globeRef.current?.camera();
    if (!(camera instanceof PerspectiveCamera) || width <= 0 || height <= 0) return;
    if (progress === 0) {
      camera.clearViewOffset();
      return;
    }
    const scale = 1 + (impactTransform.current.scale - 1) * progress;
    const x = impactTransform.current.x * progress;
    // Move the camera's viewing window rather than scaling the canvas: narrow screens
    // must still render the part of the sphere that started outside the viewport.
    camera.setViewOffset(width, height, (width - width / scale) / 2 - x / scale, (height - height / scale) / 2, width / scale, height / scale);
  }, [width, height]);
  useMotionValueEvent(impactProgress, "change", updateImpactProjection);

  useEffect(() => {
    const globe = globeRef.current;
    if (!globe || !ready) return;
    const controls = globe.controls();
    controls.autoRotate = false;
    controls.autoRotateSpeed = 0.25;
    // The donor may turn the intro globe to build anywhere; zoom stays off there, since the
    // intro's layout sizes the globe to fit around the header and tray.
    controls.enableRotate = (stage === "real" || stage === "intro") && !impactView;
    controls.enableZoom = stage === "real" && !impactView;
    if (impactView) {
      savedView.current ??= globe.pointOfView();
      const camera = globe.camera();
      // Project the sphere's silhouette so its right edge lands at 13% of any viewport,
      // including after the donor has zoomed or focused on a project.
      const distance = camera.position.length() / globe.getGlobeRadius();
      const fov = camera instanceof PerspectiveCamera ? camera.fov : 50;
      const radius = height / (2 * Math.tan(fov * Math.PI / 360) * Math.sqrt(Math.max(0.01, distance * distance - 1)));
      const scale = Math.max(2.2, height * 0.72 / radius);
      impactTransform.current = { x: width * 0.13 - width / 2 - radius * scale, scale };
    } else if (savedView.current) {
      globe.pointOfView(savedView.current, reduceMotion ? 0 : 800);
      refreshVisibility(globe);
    }
    updateImpactProjection(impactProgress.get());
    const animation = animate(impactProgress, impactView ? 1 : 0, {
      duration: reduceMotion ? 0 : 0.8,
      ease: [0.4, 0, 0.2, 1],
      onComplete: () => {
        controls.autoRotate = impactView && !reduceMotion;
        if (!impactView) {
          savedView.current = null;
          refreshVisibility(globe);
        }
      },
    });
    return () => { animation.stop(); controls.autoRotate = false; };
  }, [impactView, ready, width, height, stage, reduceMotion, impactProgress, updateImpactProjection]);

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
  // Shared, lit land materials for the intro: the intro look sets their colors without re-processing
  // every country. Afterwards globe.gl's own flat materials take over again, exactly as before.
  const introCap = useMemo(() => new MeshLambertMaterial(), []);
  const introSide = useMemo(() => new MeshLambertMaterial(), []);
  const introLook = useRef<IntroLook | null>(null);
  // Only the intro wears the toy look: the twist's clouds hide the switch to the real one.
  const toy = stage === "intro";
  const capStroke = useCallback(() => colors.coast, [colors.coast]);

  // The real globe wears a painted texture; the intro keeps its land shapes and toy look. Never in
  // the intro: when globe.gl puts a texture on the material it drops the material's color, which the
  // intro look blends. Until it loads (or if it never does) the plain ocean shows.
  const [texture, setTexture] = useState<TextureStatus>(() => textureStatus ?? "loading");
  useEffect(() => {
    if (textureStatus) return; // checked earlier this visit: a return to the globe doesn't wait again
    let settled = false;
    const settle = (result: "ok" | "missing", reason?: string) => {
      if (settled) return;
      settled = true;
      clearTimeout(timeout);
      if (reason) console.error(`Globe texture ${GLOBE_TEXTURE_URL}: ${reason}; showing the plain ocean`);
      textureStatus = result;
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
  const showTexture = !toy && texture === "ok";

  // The default scene lights grey a texture out, so it also lights itself a little. globe.gl puts the
  // texture on the material asynchronously after the URL arrives, so wait for it frame by frame.
  // `appliedMap` is the texture that is on and lit right now; the clouds wait for it (below).
  const appliedMap = useRef<Texture | null>(null);
  useEffect(() => {
    if (!ready || !showTexture) return;
    // globe.gl never clears the old map, so the intro look takes it off (globe-intro-look.ts): any map
    // here is the real one. No "wait for a different map" check: a cached texture can land before
    // this runs, and that check would then wait forever and leave the globe unlit.
    let frame = 0;
    const apply = () => {
      const map = globeMaterial.map;
      if (!map) {
        frame = requestAnimationFrame(apply);
        return;
      }
      // White shows the texture's own colors. globe.gl leaves the color null instead, but then three.js
      // stops updating it and the shader can keep an older color (the ocean blue after a demo reset),
      // which tints and darkens the whole map.
      globeMaterial.color = new Color("#ffffff");
      globeMaterial.emissiveMap = map;
      globeMaterial.emissive.set("#ffffff");
      globeMaterial.emissiveIntensity = TEXTURE_SELF_LIGHT;
      globeMaterial.needsUpdate = true;
      appliedMap.current = map;
    };
    apply();
    return () => {
      cancelAnimationFrame(frame);
      appliedMap.current = null;
    };
  }, [ready, showTexture, globeMaterial]);

  // Behind the clouds: tell the screen once the real globe has actually been drawn, so the clouds
  // never part on a half-loaded globe. A missing texture counts as ready (the plain ocean shows).
  const onRealLookReadyRef = useRef(onRealLookReady);
  useEffect(() => {
    onRealLookReadyRef.current = onRealLookReady;
  }, [onRealLookReady]);
  useEffect(() => {
    if (stage !== "covered" || !ready || texture === "loading") return;
    let frame = 0;
    const check = () => {
      if (texture === "ok" && !appliedMap.current) {
        frame = requestAnimationFrame(check);
        return;
      }
      // One more frame, so the renderer has drawn the texture before the clouds part.
      frame = requestAnimationFrame(() => onRealLookReadyRef.current?.());
    };
    check();
    return () => cancelAnimationFrame(frame);
  }, [stage, ready, texture, globeMaterial]);

  // One item object per marker for as long as its look stays the same: globe.gl matches markers by
  // object identity, so a kept item glides to its new spread spot instead of being rebuilt there.
  const [markerItems] = useState(() => new Map<string, { look: string; item: HtmlItem }>());

  // globe.gl has one HTML layer, so pins and headquarters share it (and the buildings, in the intro).
  const htmlItems = useMemo<HtmlItem[]>(() => {
    if (impactView) return [];
    if (stage !== "real") return [...buildings]; // a new array is fine: globe.gl matches the building objects inside it
    const keep = (key: string, marker: ProjectPin | HeadquartersMarker, fresh: () => HtmlItem): HtmlItem => {
      const look = JSON.stringify({ ...marker, lat: 0, lng: 0 });
      const kept = markerItems.get(key);
      if (kept?.look === look) {
        if (kept.item.kind === "pin") kept.item.pin = marker as ProjectPin;
        if (kept.item.kind === "hq") kept.item.hq = marker as HeadquartersMarker;
        return kept.item;
      }
      const item = fresh();
      markerItems.set(key, { look, item });
      return item;
    };
    return [
      ...layers.pins.map((pin) => keep(`pin:${pin.id}`, pin, () => ({ kind: "pin", pin }))),
      ...layers.headquarters.map((hq) => keep(`hq:${hq.id}`, hq, () => ({ kind: "hq", hq }))),
      originItem,
      ...flowState.overlays,
    ];
  }, [layers, stage, buildings, flowState.overlays, originItem, impactView, markerItems]);

  // The spread follows the camera once it rests (ADR 0007): while the donor turns or zooms, or a flight
  // moves the camera, no marker moves under the cursor; then they glide to their new spots. Polled each
  // frame rather than via globe.gl's onZoom, which only fires for the donor's own zooming, not for the
  // camera flights to a pick or the overview. Only a changed view reaches the screen.
  const onSpreadViewRef = useRef(onSpreadViewChange);
  useEffect(() => {
    onSpreadViewRef.current = onSpreadViewChange;
  }, [onSpreadViewChange]);
  useEffect(() => {
    const globe = globeRef.current;
    if (!globe || !ready || stage !== "real" || impactView) return;
    let last: string | undefined;
    let previous: { lat: number; lng: number; altitude: number } | null = null;
    let stillSince = 0;
    let frame = requestAnimationFrame(function check(now) {
      const pov = globe.pointOfView();
      // Resting means well under a pixel per frame at this zoom: the controls' damping keeps turning
      // the globe by ever tinier amounts for seconds after the donor lets go.
      const moved =
        !previous ||
        Math.abs(pov.lat - previous.lat) + Math.abs(pov.lng - previous.lng) > REST_DEG_PER_ALTITUDE * pov.altitude ||
        Math.abs(pov.altitude - previous.altitude) > REST_ZOOM_SHARE * pov.altitude;
      if (moved) {
        previous = pov;
        stillSince = now;
      } else if (now - stillSince >= SPREAD_SETTLE_MS) {
        const view = spreadView(pov, height);
        const key = JSON.stringify(view);
        if (key !== last) {
          last = key;
          onSpreadViewRef.current?.(view);
        }
      }
      frame = requestAnimationFrame(check);
    });
    return () => cancelAnimationFrame(frame);
  }, [ready, stage, impactView, height]);

  // In the twist a building's position becomes its project's spot; globe.gl tweens the change.
  const position = useCallback(
    (d: object) => {
      const i = item(d);
      if (i.kind === "building") return twisting && i.target ? i.target : i.home;
      if (i.kind === "overlay") return i.at;
      if (i.kind === "origin") return i.marker;
      return i.kind === "pin" ? i.pin : i.hq;
    },
    [twisting],
  );
  const htmlLat = useCallback((d: object) => position(d).lat, [position]);
  const htmlLng = useCallback((d: object) => position(d).lng, [position]);

  // Read through a ref: a new origin must not re-run the stage effect below, which would hand the
  // camera back to the donor in the middle of a flight. Moving to a new origin has its own effect.
  const overviewRef = useRef(overview);
  useEffect(() => {
    overviewRef.current = overview;
  }, [overview]);

  // The intro starts facing Munich; the donor can turn it from there.
  useEffect(() => {
    const globe = globeRef.current;
    if (!ready || !globe) return;
    if (stage === "intro") {
      globe.pointOfView({ ...INTRO_CENTER, altitude: introAltitude(width, height) }, 0);
      introLook.current?.aim(globe.camera().position);
      refreshVisibility(globe);
    }
    // Behind the clouds the camera jumps, so they part on the whole Earth and only the buildings move.
    if (stage === "covered") {
      globe.pointOfView(overviewRef.current, 0);
      refreshVisibility(globe);
    }
    // "Skip" goes from the intro straight to the real globe: pull back to the overview it would have reached.
    if (stage === "real" && lastStage.current === "intro") globe.pointOfView(overviewRef.current, reduceMotion ? 0 : FLY_MS);
    // After a camera jump the check can lag too; re-run it so edge pins show.
    if (stage === "real") refreshVisibility(globe);
    lastStage.current = stage;
  }, [ready, stage, reduceMotion, width, height]);

  // A live origin arriving after the globe started: glide to its overview, unless the donor is
  // looking at something (a picked target) or the money is flying (the flight owns the camera).
  const lastOverview = useRef(overview);
  useEffect(() => {
    if (lastOverview.current === overview) return;
    lastOverview.current = overview;
    const globe = globeRef.current;
    if (!ready || !globe || stage !== "real" || focus || flow) return;
    // Keep the Impact backdrop still; use the new origin when the donor returns to Globe.
    if (impactView) {
      savedView.current = overview;
      return;
    }
    globe.pointOfView(overview, reduceMotion ? 0 : FLY_MS);
  }, [overview, ready, stage, focus, flow, reduceMotion, impactView]);

  // The toy look: created when the intro starts, removed as soon as the twist's clouds cover it.
  useEffect(() => {
    const globe = globeRef.current;
    if (!ready || !globe) return;
    if (stage !== "intro") {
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
    look.mix(0);

    let frame = 0;
    let last = performance.now();
    const tick = (now: number) => {
      // The donor can turn the globe: keep the glossy highlight and the shadow on the side they see.
      look.aim(globe.camera().position);
      if (!reduceMotion) look.drift(now - last);
      last = now;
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
      if (i.kind === "building" || i.kind === "overlay") return i.element;
      if (i.kind === "origin") return originElement(i.marker);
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
    <div ref={containerRef} inert={impactView} aria-hidden={impactView} className="isolate size-full">
      {width > 0 && (
        <GlobeGL
          ref={globeRef}
          onGlobeReady={() => {
            // Returning donors skip the intro; start them on the overview instead of 0°/0°.
            const globe = globeRef.current;
            if (stage === "real" && globe) {
              globe.pointOfView(overview, 0);
              refreshVisibility(globe);
            }
            setReady(true);
          }}
          width={width}
          height={height}
          backgroundColor={CLEAR_CANVAS}
          globeMaterial={globeMaterial}
          globeImageUrl={showTexture ? GLOBE_TEXTURE_URL : undefined}
          showAtmosphere
          atmosphereColor={colors.ocean}
          polygonsData={showTexture ? NO_LAND : land}
          polygonCapColor={() => colors.land}
          polygonSideColor={() => colors.coast}
          polygonStrokeColor={toy ? noStroke : capStroke}
          polygonCapMaterial={toy ? introCap : undefined}
          polygonSideMaterial={toy ? introSide : undefined}
          polygonAltitude={stage === "intro" ? INTRO_LAND_ALTITUDE : LAND_ALTITUDE}
          // Instant: the land changes from toy to real behind the twist's clouds (globe.gl's default is 1 s).
          polygonsTransitionDuration={0}
          htmlElementsData={htmlItems}
          htmlLat={htmlLat}
          htmlLng={htmlLng}
          htmlAltitude={htmlAltitude}
          htmlElement={htmlElement}
          // Instant in the intro: a moved building lands where it was dropped, it doesn't slide there.
          htmlTransitionDuration={reduceMotion || stage === "intro" ? 0 : twisting ? GLIDE_MS : SPREAD_GLIDE_MS}
        />
      )}
    </div>
  );
});
