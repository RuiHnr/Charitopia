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
  /** Bundled official asset; omitted when unavailable. */
  logo?: { src: string; source: Source };
  headquarters: {
    city: string; country: string; lat: number; lng: number;
    /** Qualifies a representative routing office rather than claiming a single physical headquarters. */
    basis?: { kind: "distributed-office" | "mailing-address"; source: Source };
  };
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
  /** e.g. { amountEur: 25, label: "school desk" } reads "$25 = 1 school desk". */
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
  /** The donor has made a project donation to it, so its pin is bigger and in full colour (GLOSSARY: Pin). */
  funded: boolean;
  /** Dollars the donor earmarked for this project; any amount makes the pin bigger. */
  givenEur: number;
};

export type HeadquartersMarker = {
  id: string;
  lat: number;
  lng: number;
  label: string;
  /** Dollars the donor sent through this organization; any amount makes the marker bigger. */
  givenEur: number;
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

/** What the donor has given so far (no balance: they pay at send). Payload of GET /api/donor. */
export type DonorState = {
  /** All dollars the donor has sent, for the wallet's "Given so far". */
  givenTotalEur: number;
  /** Dollars the donor earmarked per project id; a project with an entry is funded. */
  givenByProjectEur: Record<string, number>;
  /** Dollars the donor sent through each organization id: its project donations plus organization donations. */
  givenByOrganizationEur: Record<string, number>;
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

/** A building the donor dropped on the utopia globe. Building types map 1:1 to categories. */
export type PlacedBuilding = { category: Category; lat: number; lng: number; placedAt: number };

/** A building as a stored profile holds it: profiles saved before buildings had a place (helping hands) have no lat/lng. */
export type ProfileBuilding = Omit<PlacedBuilding, "lat" | "lng"> & Partial<Pick<PlacedBuilding, "lat" | "lng">>;

/** Payload of GET/PUT /api/donor/profile. */
export type DonorProfile = {
  archetype: ArchetypeId;
  buildings: ProfileBuilding[];
};

/** What the project card loads on open: the evidence kept out of the compact globe payload. Payload of GET /api/projects/[id]. */
export type ProjectDetails = {
  projectId: string;
  photos: { src: string; credit: string; source: Source }[];
  /** Null when the organization publishes no progress. Dollar amounts are null when only the percentage is known. */
  funding: { progressPct: number; raisedEur: number | null; goalEur: number | null; source: Source } | null;
};

/** Donor-scoped dashboard. Monetary totals include administration; units use the net project share. */
export type ImpactData = {
  totals: { givenEur: number; projects: number; organizations: number; countries: number; adminEur: number; projectEur: number };
  byCategory: { category: Category | null; amountEur: number }[];
  byOrganization: { name: string; amountEur: number }[];
  overTime: { date: string; amountEur: number }[];
  units: { label: string; quantity: number; source: Source }[];
};
