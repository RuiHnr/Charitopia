"use client";

import { useCallback, useEffect, useState } from "react";
import { z } from "zod";
import { globeDataSchema } from "@/lib/globe-data";
import { createVisitCache } from "@/lib/visit-cache";
import type { GlobeData } from "@/lib/types";

const TIMEOUT_MS = 8000;

const responseSchema = z.object({ data: globeDataSchema });

type GlobeDataState =
  | { status: "loading" }
  | { status: "error" }
  | { status: "ready"; data: GlobeData };

/**
 * The projects and organizations, kept for the whole page visit: they don't change while the app is
 * open, so switching back from My Impact shows the globe at once instead of loading it again.
 */
const cache = createVisitCache<GlobeData>();

export function useGlobeData(): GlobeDataState & { retry: () => void } {
  const [state, setState] = useState<GlobeDataState>(() => {
    const cached = cache.get();
    return cached ? { status: "ready", data: cached } : { status: "loading" };
  });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    // Already loaded this visit (a retry always loads again).
    if (cache.get() && attempt === 0) return;
    // Set on unmount/retry so a stale request never overwrites newer state.
    let cancelled = false;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);
    setState({ status: "loading" });

    fetch("/api/globe", { signal: controller.signal })
      .then(async (res) => {
        if (!res.ok) throw new Error(`GET /api/globe returned ${res.status}`);
        const { data } = responseSchema.parse(await res.json());
        cache.set(data);
        if (!cancelled) setState({ status: "ready", data });
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        console.error("Loading globe data failed", err);
        setState({ status: "error" });
      })
      .finally(() => clearTimeout(timeout));

    return () => {
      cancelled = true;
      clearTimeout(timeout);
      controller.abort();
    };
  }, [attempt]);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);

  return { ...state, retry };
}
