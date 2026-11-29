// The donor origin (GLOSSARY): where the donor's money starts. Munich until the browser shares a
// live location (ADR 0006). Pure, apart from the geolocation call, which takes the API as an
// argument so tests can stand in for the browser.
import { z } from "zod";
import { MUNICH, type LatLng, type View } from "./flow.ts";

export type DonorOrigin = LatLng & { source: "munich" | "live" };

export const MUNICH_ORIGIN: DonorOrigin = { ...MUNICH, source: "munich" };

/**
 * How far south of the origin the real globe's start view sits. Munich + 18° south keeps Munich just
 * above the center and the projects in Africa in view (ADR 0005).
 */
export const OVERVIEW_SOUTH_DEG = 18;
const OVERVIEW_ALTITUDE = 2.3;
/** Past this the camera looks over a pole and most pins sit on the far side. */
const OVERVIEW_MAX_LAT = 60;

/** Where the real globe starts for this origin: on its meridian, a little south, pulled back. */
export function overviewFor(origin: LatLng): View {
  const lat = Math.max(-OVERVIEW_MAX_LAT, Math.min(OVERVIEW_MAX_LAT, origin.lat - OVERVIEW_SOUTH_DEG));
  return { lat, lng: origin.lng, altitude: OVERVIEW_ALTITUDE };
}

export type OriginMarker = LatLng & {
  /** Short visible label under the beacon. */
  label: string;
  /** Tooltip and screen-reader text. */
  description: string;
};

/** The marker the globe shows where every flight starts. */
export function originMarker(origin: DonorOrigin): OriginMarker {
  return origin.source === "live"
    ? { lat: origin.lat, lng: origin.lng, label: "You", description: "Your location: every donation starts here" }
    : { lat: origin.lat, lng: origin.lng, label: "Munich", description: "Munich: every donation starts here" };
}

/**
 * Two decimals (about 1 km): enough for the globe, and the session never keeps a precise address.
 * The location never leaves the browser.
 */
const round = (deg: number) => Math.round(deg * 100) / 100;

const coordsSchema = z.object({ latitude: z.number().min(-90).max(90), longitude: z.number().min(-180).max(180) });

export type OriginResult = { origin: DonorOrigin; outcome: "granted" | "denied" | "unavailable" | "failed" };

/** The slice of `navigator.geolocation` this needs. */
export type GeolocationLike = Pick<Geolocation, "getCurrentPosition">;

/** How long the browser may take to find the position once the donor allowed it. */
export const GEOLOCATION_TIMEOUT_MS = 10_000;
/** A position from the last 10 minutes is close enough for a globe. */
const GEOLOCATION_MAX_AGE_MS = 600_000;
/** GeolocationPositionError.PERMISSION_DENIED; the constant isn't on the error object in every runtime. */
const PERMISSION_DENIED = 1;

/**
 * Asks the browser for the donor's position. Never rejects: denied, missing or failing geolocation
 * all give Munich, so nothing waits on the answer. The browser's timeout only starts once the donor
 * answers the permission prompt; until then the globe simply keeps Munich.
 */
export function resolveOrigin(geolocation: GeolocationLike | undefined): Promise<OriginResult> {
  if (!geolocation) return Promise.resolve({ origin: MUNICH_ORIGIN, outcome: "unavailable" });
  return new Promise((resolve) => {
    try {
      geolocation.getCurrentPosition(
        (position) => {
          const parsed = coordsSchema.safeParse(position.coords);
          if (!parsed.success) {
            console.error("Geolocation returned unusable coordinates; staying in Munich", parsed.error);
            resolve({ origin: MUNICH_ORIGIN, outcome: "failed" });
            return;
          }
          const { latitude, longitude } = parsed.data;
          resolve({ origin: { lat: round(latitude), lng: round(longitude), source: "live" }, outcome: "granted" });
        },
        (error) => {
          // Denied is the donor's choice, not an error worth logging.
          if (error.code === PERMISSION_DENIED) return resolve({ origin: MUNICH_ORIGIN, outcome: "denied" });
          console.error("Geolocation failed; staying in Munich", error.message);
          resolve({ origin: MUNICH_ORIGIN, outcome: "failed" });
        },
        { enableHighAccuracy: false, timeout: GEOLOCATION_TIMEOUT_MS, maximumAge: GEOLOCATION_MAX_AGE_MS },
      );
    } catch (err: unknown) {
      // Some embedded browsers throw instead of calling the error callback.
      console.error("Geolocation threw; staying in Munich", err);
      resolve({ origin: MUNICH_ORIGIN, outcome: "failed" });
    }
  });
}

const storedSchema = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  source: z.enum(["munich", "live"]),
});

/** The origin kept for this visit, or null if there is none (or it can't be read). */
export function parseStoredOrigin(raw: string | null): DonorOrigin | null {
  if (!raw) return null;
  try {
    const parsed = storedSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}
