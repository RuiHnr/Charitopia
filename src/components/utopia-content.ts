import {
  Anchor,
  GraduationCap,
  Globe2,
  HeartPulse,
  Hospital,
  PawPrint,
  School,
  Trees,
  Users,
  type LucideIcon,
} from "lucide-react";
import type { ArchetypeId, Category } from "@/lib/types";

// Tailwind only ships classes it can see written out in full, so category classes are spelled out here.
// No react-globe.gl import here: GlobeScreen imports this file, and the globe must stay in its lazy chunk.

export type LatLng = { lat: number; lng: number };

/** How long the buildings glide to their projects (and the camera pulls back) in the twist. */
export const GLIDE_MS = 1800;

/** The intro camera: Europe, centered near Munich, where every donation's flight starts. */
export const INTRO_VIEW = { lat: 40, lng: 12, altitude: 1.75 };
/** Phones are narrow: pull back so all six buildings fit across. */
export const INTRO_VIEW_PHONE = { lat: 38, lng: 16, altitude: 3 };
/** After the twist: pulled back so the demo projects (Europe, Africa, Middle East) are all in view. */
export const OVERVIEW = { lat: 28, lng: 25, altitude: 2.3 };

export type Building = {
  category: Category;
  label: string;
  icon: LucideIcon;
  /** Disc behind the icon. */
  discClass: string;
  /** Where the building stands in the utopia, spread around Munich (see references_pics/Intro_MockUp.png). */
  home: LatLng;
};

export const BUILDINGS: Building[] = [
  { category: "education", label: "School", icon: School, discClass: "bg-cat-education", home: { lat: 14, lng: 15 } },
  { category: "environment", label: "Forest", icon: Trees, discClass: "bg-cat-environment", home: { lat: 61, lng: -40 } },
  { category: "animals", label: "Animal shelter", icon: PawPrint, discClass: "bg-cat-animals", home: { lat: 18, lng: 47 } },
  { category: "health", label: "Hospital", icon: Hospital, discClass: "bg-cat-health", home: { lat: 57, lng: 42 } },
  { category: "community", label: "Community center", icon: Users, discClass: "bg-cat-community", home: { lat: 51, lng: 8 } },
  { category: "emergency", label: "Harbor", icon: Anchor, discClass: "bg-cat-emergency", home: { lat: 38, lng: -8.5 } },
];

/**
 * A building on the globe's HTML layer. `element` is created once and React renders into it through a
 * portal, so globe.gl keeps one DOM node per building and can tween it from `home` to `target`.
 */
export type IntroBuilding = {
  kind: "building";
  category: Category;
  home: LatLng;
  /** The middle of the category's real projects; null (no projects) means it stays and fades. */
  target: LatLng | null;
  element: HTMLElement;
};

export type ArchetypeCopy = { name: string; description: string; icon: LucideIcon; discClass: string };

export const ARCHETYPE_COPY: Record<ArchetypeId, ArchetypeCopy> = {
  educator: {
    name: "The Educator",
    description: "You believe every child deserves a classroom and a chance.",
    icon: GraduationCap,
    discClass: "bg-cat-education",
  },
  guardian: {
    name: "The Guardian",
    description: "You give for forests, climate and the planet we share.",
    icon: Trees,
    discClass: "bg-cat-environment",
  },
  protector: {
    name: "The Protector",
    description: "You stand up for animals that can't speak for themselves.",
    icon: PawPrint,
    discClass: "bg-cat-animals",
  },
  healer: {
    name: "The Healer",
    description: "You want everyone to have care, medicine and clean water.",
    icon: HeartPulse,
    discClass: "bg-cat-health",
  },
  neighbor: {
    name: "The Neighbor",
    description: "You start close to home: food, shelter and strong communities.",
    icon: Users,
    discClass: "bg-cat-community",
  },
  "first-responder": {
    name: "The First Responder",
    description: "You're there first when disaster strikes.",
    icon: Anchor,
    discClass: "bg-cat-emergency",
  },
  "all-rounder": {
    name: "The All-Rounder",
    description: "You care about it all, and you spread your help widely.",
    icon: Globe2,
    discClass: "bg-primary",
  },
};
