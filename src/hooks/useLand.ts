"use client";

import { useEffect, useState } from "react";
import { z } from "zod";
import { createVisitCache } from "@/lib/visit-cache";

// Country shapes, bundled so the globe works offline.
const LAND_GEOJSON_URL = "/globe/countries.geojson";
const TIMEOUT_MS = 8000;

const landSchema = z.object({
  features: z.array(
    z.object({ type: z.literal("Feature"), geometry: z.unknown() }).passthrough(),
  ),
});

export type LandFeature = z.infer<typeof landSchema>["features"][number];

/** Land polygons for the globe; an empty list (plain ocean) when the file is missing or broken. */
/** The parsed shapes, kept for the whole page visit: returning to the globe doesn't parse ~0.5 MB again. */
const cache = createVisitCache<LandFeature[]>();

export function useLand(): LandFeature[] {
  const [land, setLand] = useState<LandFeature[]>(() => cache.get() ?? []);

  useEffect(() => {
    if (cache.get()) return;
    let cancelled = false;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);

    fetch(LAND_GEOJSON_URL, { signal: controller.signal })
      .then(async (res) => {
        if (res.status === 404) return; // file missing: plain ocean is the fallback
        if (!res.ok) throw new Error(`GET ${LAND_GEOJSON_URL} returned ${res.status}`);
        const { features } = landSchema.parse(await res.json());
        cache.set(features);
        if (!cancelled) setLand(features);
      })
      .catch((err: unknown) => {
        if (!cancelled) console.error("Loading land shapes failed", err);
      })
      .finally(() => clearTimeout(timeout));

    return () => {
      cancelled = true;
      clearTimeout(timeout);
      controller.abort();
    };
  }, []);

  return land;
}
