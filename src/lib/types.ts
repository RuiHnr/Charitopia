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
  /** Hollow until the donor has funded the project (GLOSSARY: Pin). */
  funded: boolean;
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

/** The donor's wallet and what they have funded so far. Payload of GET /api/donor. */
export type DonorState = {
  walletEur: number;
  fundedProjectIds: string[];
};

/** What the project card loads on open: the evidence kept out of the compact globe payload. Payload of GET /api/projects/[id]. */
export type ProjectDetails = {
  projectId: string;
  /** The real project page, where the donor can read more or check the facts. */
  projectUrl: Source;
  photos: { src: string; credit: string; source: Source }[];
  /** Null when the organization publishes no progress. Euro amounts are null when only the percentage is known. */
  funding: { progressPct: number; raisedEur: number | null; goalEur: number | null; source: Source } | null;
};
