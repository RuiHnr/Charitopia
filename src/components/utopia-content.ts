import {
  GraduationCap,
  Globe2,
  HeartPulse,
  Hospital,
  PawPrint,
  School,
  Tent,
  Trees,
  Users,
  type LucideIcon,
} from "lucide-react";
// Relative with .ts, not "@/": node --test (utopia-content.test.ts) loads this file and has no alias.
import { BUILDINGS_PER_INTRO } from "../lib/archetype.ts";
import { MUNICH } from "../lib/flow.ts";
import { CAMERA_FOV_DEG } from "../lib/globe-intro.ts";
import { overviewFor } from "../lib/origin.ts";
import type { PanInfo } from "motion/react";
import type { CSSProperties } from "react";
import type { ArchetypeId, Category } from "@/lib/types";

// Tailwind only ships classes it can see written out in full, so category classes are spelled out here.
// No react-globe.gl import here: GlobeScreen imports this file, and the globe must stay in its lazy chunk.

export type LatLng = { lat: number; lng: number };

/** How long the buildings glide to their projects in the twist. */
export const GLIDE_MS = 1800;

/** The intro camera looks at Europe, centered near Munich, where every donation's flight starts. */
export const INTRO_CENTER = { lat: 40, lng: 14 };
/** Space the intro's header panel (top) and building tray (bottom) each take; the globe fits between. */
export const INTRO_CHROME_PX = 128;

/**
 * The camera altitude (in globe radii) at which the globe's outline fits between header and tray.
 * The globe's apparent angular radius θ satisfies sin θ = 1 / (1 + altitude), and a sphere edge at
 * angle θ lands tan θ / tan(fov / 2) of the half-height away from the center.
 */
export function introAltitude(width: number, height: number): number {
  const radiusPx = introGlobeRadiusPx(width, height);
  const tanTheta = (radiusPx / (height / 2)) * Math.tan(((CAMERA_FOV_DEG / 2) * Math.PI) / 180);
  return 1 / Math.sin(Math.atan(tanTheta)) - 1;
}

/** The globe's on-screen radius in the intro; the walkthrough box hugs this outline. */
export function introGlobeRadiusPx(width: number, height: number): number {
  // On phones the height allows a globe wider than the screen; a little side overflow is fine.
  return Math.max(80, Math.min(height / 2 - INTRO_CHROME_PX, width * 0.6));
}

/** Gap between the utopia box's arrow and the globe's outline. */
const BOX_GAP_PX = 24;
/** CoachMark's width from sm up (its sm:w-80 class); change both together. */
const COACH_MARK_WIDTH_PX = 320;
const SCREEN_MARGIN_PX = 16;

/**
 * Where the utopia box goes: left of the globe's outline, vertically centered, when there's room;
 * otherwise (phones) at the top, above it. Null until the screen has a size.
 */
export function utopiaBoxPlacement(width: number, height: number): { pointing: "right" | "down"; style: CSSProperties } | null {
  if (width <= 0 || height <= 0) return null;
  const radius = introGlobeRadiusPx(width, height);
  const leftOfGlobe = width / 2 - radius - BOX_GAP_PX;
  if (leftOfGlobe >= COACH_MARK_WIDTH_PX + SCREEN_MARGIN_PX) {
    return { pointing: "right", style: { right: width - leftOfGlobe, top: "50%", translate: "0 -50%" } };
  }
  // On phones the header and the globe leave no gap tall enough, so it sits at the top, over the
  // header it stands in for, pointing down at the globe.
  return { pointing: "down", style: { top: SCREEN_MARGIN_PX, left: "50%", translate: "-50% 0" } };
}

/**
 * Where the real globe starts (after the twist, a skip or a reload) for the default origin, Munich:
 * on its meridian, pulled back and a little south so the demo projects in Africa and the Middle East
 * stay in view (ADR 0005). A live origin moves it with `overviewFor` (ADR 0006).
 */
export const OVERVIEW = overviewFor(MUNICH);

export type Building = {
  category: Category;
  label: string;
  icon: LucideIcon;
  /** Category color for the outline icon (DESIGN.md: colored outline icons on white). */
  iconClass: string;
  /** The category ring a building turns into in the twist (same look as the project's pin). */
  borderClass: string;
};

export const BUILDINGS: Building[] = [
  { category: "education", label: "School", icon: School, iconClass: "text-cat-education", borderClass: "border-cat-education" },
  { category: "environment", label: "Forest", icon: Trees, iconClass: "text-cat-environment", borderClass: "border-cat-environment" },
  { category: "animals", label: "Animal shelter", icon: PawPrint, iconClass: "text-cat-animals", borderClass: "border-cat-animals" },
  { category: "health", label: "Hospital", icon: Hospital, iconClass: "text-cat-health", borderClass: "border-cat-health" },
  { category: "community", label: "Community center", icon: Users, iconClass: "text-cat-community", borderClass: "border-cat-community" },
  { category: "emergency", label: "Aid station", icon: Tent, iconClass: "text-cat-emergency", borderClass: "border-cat-emergency" },
];

/** What screen readers hear when a building is placed; the hearts that rise from it are silent. */
export function placementAnnouncement(label: string, placedCount: number): string {
  const left = BUILDINGS_PER_INTRO - placedCount;
  return left > 0
    ? `${label} placed. ${left} of ${BUILDINGS_PER_INTRO} left.`
    : `${label} placed. All ${BUILDINGS_PER_INTRO} placed: see who you are.`;
}

/**
 * A building the donor dropped on the utopia globe, as an item on the globe's HTML layer. `element` is
 * created once and React renders into it through a portal, so globe.gl keeps one DOM node per building
 * and can tween it from `home` to `target` in the twist. globe.gl matches items by object identity, so
 * a move changes `home` on the same object rather than making a new one.
 */
export type IntroBuilding = {
  kind: "building";
  id: number;
  category: Category;
  /** Where the donor put it: any spot, ocean included. */
  home: LatLng;
  placedAt: number;
  /** Where the twist takes it; null stays at home (and fades). */
  target: LatLng | null;
  element: HTMLElement;
};

export type ArchetypeCopy = { name: string; description: string; icon: LucideIcon; iconClass: string };

export const ARCHETYPE_COPY: Record<ArchetypeId, ArchetypeCopy> = {
  educator: {
    name: "Bookworm",
    description: "You believe every child deserves a classroom and a chance.",
    icon: GraduationCap,
    iconClass: "text-cat-education",
  },
  guardian: {
    name: "Forest Friend",
    description: "You give for forests, climate and the planet we share.",
    icon: Trees,
    iconClass: "text-cat-environment",
  },
  protector: {
    name: "Paw Pal",
    description: "You stand up for animals that can't speak for themselves.",
    icon: PawPrint,
    iconClass: "text-cat-animals",
  },
  healer: {
    name: "Care Giver",
    description: "You want everyone to have care, medicine and clean water.",
    icon: HeartPulse,
    iconClass: "text-cat-health",
  },
  neighbor: {
    name: "Kind Neighbor",
    description: "You start close to home: food, shelter and strong communities.",
    icon: Users,
    iconClass: "text-cat-community",
  },
  "first-responder": {
    name: "Humanitarian Hero",
    description: "You stand by people when disaster or war turns their lives upside down.",
    icon: Tent,
    iconClass: "text-cat-emergency",
  },
  "all-rounder": {
    name: "World Hugger",
    description: "You care about it all, and you spread your help widely.",
    icon: Globe2,
    iconClass: "text-primary",
  },
};

/** On the building tray: a placed building dropped here is removed. */
export const BUILDING_TRAY_ATTRIBUTE = "data-building-tray";

/**
 * Whether a viewport point is over the building tray. Its box, not elementsFromPoint: a building
 * dragged out of the tray is still inside it in the DOM, so the element on top would always match.
 */
export function isOverBuildingTray(clientX: number, clientY: number): boolean {
  const box = document.querySelector(`[${BUILDING_TRAY_ATTRIBUTE}]`)?.getBoundingClientRect();
  return !!box && clientX >= box.left && clientX <= box.right && clientY >= box.top && clientY <= box.bottom;
}

/** Motion reports a drag's page coordinates; the tray's box and the globe want viewport ones. */
export function clientPoint(info: PanInfo): { x: number; y: number } {
  return { x: info.point.x - window.scrollX, y: info.point.y - window.scrollY };
}
