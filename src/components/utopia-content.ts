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

export type Building = {
  category: Category;
  label: string;
  icon: LucideIcon;
  /** Disc behind the icon. */
  discClass: string;
  /** Highlight while a hand is dragged over the building. */
  ringClass: string;
};

export const BUILDINGS: Building[] = [
  { category: "education", label: "School", icon: School, discClass: "bg-cat-education", ringClass: "ring-cat-education" },
  { category: "environment", label: "Forest", icon: Trees, discClass: "bg-cat-environment", ringClass: "ring-cat-environment" },
  { category: "animals", label: "Animal shelter", icon: PawPrint, discClass: "bg-cat-animals", ringClass: "ring-cat-animals" },
  { category: "health", label: "Hospital", icon: Hospital, discClass: "bg-cat-health", ringClass: "ring-cat-health" },
  { category: "community", label: "Community center", icon: Users, discClass: "bg-cat-community", ringClass: "ring-cat-community" },
  { category: "emergency", label: "Harbor", icon: Anchor, discClass: "bg-cat-emergency", ringClass: "ring-cat-emergency" },
];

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
