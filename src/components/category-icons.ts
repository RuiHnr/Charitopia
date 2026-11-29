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

// Full class names so Tailwind sees them in the source. Labels are short forms of the GLOSSARY names
// ("Environment & Climate", "Emergency aid") so they fit a pill in the narrowest side panel.
/**
 * Label, icon and colour per category: the project card, the side panel's tiles and filters, and the
 * My Impact donut read the same. `fill` is the colour as a CSS value, for chart marks.
 */
export const CATEGORY: Record<Category, { label: string; icon: LucideIcon; text: string; fill: string }> = {
  education: { label: "Education", icon: CATEGORY_ICON.education, text: "text-cat-education", fill: "var(--cat-education)" },
  environment: { label: "Environment", icon: CATEGORY_ICON.environment, text: "text-cat-environment", fill: "var(--cat-environment)" },
  animals: { label: "Animals", icon: CATEGORY_ICON.animals, text: "text-cat-animals", fill: "var(--cat-animals)" },
  health: { label: "Health", icon: CATEGORY_ICON.health, text: "text-cat-health", fill: "var(--cat-health)" },
  community: { label: "Community", icon: CATEGORY_ICON.community, text: "text-cat-community", fill: "var(--cat-community)" },
  emergency: { label: "Emergency", icon: CATEGORY_ICON.emergency, text: "text-cat-emergency", fill: "var(--cat-emergency)" },
};
