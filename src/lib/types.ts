// Shared domain types. Terms follow GLOSSARY.md.

export const CATEGORIES = [
  "education",
  "environment",
  "animals",
  "health",
  "community",
  "emergency",
] as const;

export type Category = (typeof CATEGORIES)[number];

/** A URL a stored fact was taken from (GLOSSARY: Source). */
export type Source = string;

export type Organization = {
  id: string;
  name: string;
  websiteUrl: string;
  headquarters: { city: string; country: string; lat: number; lng: number };
  /** Percentage (0–100) kept for administration and fundraising. */
  adminSharePct: number;
  adminShareSource: Source;
};

export type Project = {
  id: string;
  organizationId: string;
  title: string;
  country: string;
  lat: number;
  lng: number;
  category: Category;
  /** e.g. { amountEur: 25, label: "school desk" } reads "€25 = 1 school desk". */
  impactUnit: { amountEur: number; label: string; source: Source };
  source: Source;
};

/** A project's marker on the globe (GLOSSARY: Pin). */
export type ProjectPin = {
  id: string;
  lat: number;
  lng: number;
  label: string;
  /** CSS custom property from tokens.css; the globe resolves it at render time (WebGL can't read CSS vars). */
  colorToken: `--cat-${Category}`;
};

export type HeadquartersMarker = {
  id: string;
  lat: number;
  lng: number;
  label: string;
};

export type GlobeLayers = {
  pins: ProjectPin[];
  headquarters: HeadquartersMarker[];
};

/** Payload of GET /api/globe. */
export type GlobeData = {
  organizations: Organization[];
  projects: Project[];
};

/** The donor profile derived in the utopia intro (GLOSSARY: Archetype). */
export const ARCHETYPES = [
  "educator",
  "guardian",
  "protector",
  "healer",
  "neighbor",
  "first-responder",
  "all-rounder",
] as const;

export type ArchetypeId = (typeof ARCHETYPES)[number];

/** One helping hand on a building. Buildings map 1:1 to categories. */
export type PlacedHand = { category: Category; placedAt: number };

export type DonorProfile = {
  archetype: ArchetypeId;
  hands: PlacedHand[];
};

/**
 * Where the donor profile lives. The intro only talks to this interface, so the localStorage mock
 * can be swapped for the cookie-backed API store without touching the UI.
 */
export interface DonorStore {
  load(): Promise<DonorProfile | null>;
  save(profile: DonorProfile): Promise<void>;
  clear(): Promise<void>;
}
