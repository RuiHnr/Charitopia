import { GraduationCap, HeartPulse, PawPrint, Siren, Trees, Users, type LucideIcon } from "lucide-react";
import type { Category } from "@/lib/types";

/** One icon per category, shared by the project card and the globe's pins so both read the same. */
export const CATEGORY_ICON: Record<Category, LucideIcon> = {
  education: GraduationCap,
  environment: Trees,
  animals: PawPrint,
  health: HeartPulse,
  community: Users,
  emergency: Siren,
};
