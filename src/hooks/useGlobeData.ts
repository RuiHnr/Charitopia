"use client";

import { useCallback, useEffect, useState } from "react";
import { z } from "zod";
import { globeDataSchema } from "@/lib/globe-data";
import type { GlobeData } from "@/lib/types";

const TIMEOUT_MS = 8000;

const responseSchema = z.object({ data: globeDataSchema });

type GlobeDataState =
  | { status: "loading" }
  | { status: "error" }
  | { status: "ready"; data: GlobeData };

export function useGlobeData(): GlobeDataState & { retry: () => void } {
  const [state, setState] = useState<GlobeDataState>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    // Set on unmount/retry so a stale request never overwrites newer state.
    let cancelled = false;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);
    setState({ status: "loading" });

    fetch("/api/globe", { signal: controller.signal })
      .then(async (res) => {
        if (!res.ok) throw new Error(`GET /api/globe returned ${res.status}`);
        const { data } = responseSchema.parse(await res.json());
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
