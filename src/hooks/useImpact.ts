"use client";

import { useEffect, useState } from "react";
import { z } from "zod";
import { impactSchema } from "@/lib/impact";
import type { ImpactData } from "@/lib/types";

type State = { status: "loading" } | { status: "error" } | { status: "ready"; data: ImpactData };
const responseSchema = z.object({ data: impactSchema });

export function useImpact(refreshKey = 0) {
  const [state, setState] = useState<State>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setState({ status: "loading" });
    async function load() {
      try {
        const response = await fetch("/api/impact", {
          cache: "no-store",
          signal: AbortSignal.any([controller.signal, AbortSignal.timeout(8000)]),
        });
        if (!response.ok) throw new Error(`Impact returned ${response.status}`);
        const json: unknown = await response.json();
        const { data } = responseSchema.parse(json);
        if (!controller.signal.aborted) setState({ status: "ready", data });
      } catch (error) {
        if (controller.signal.aborted) return;
        console.error("Could not load impact", error);
        setState({ status: "error" });
      }
    }
    void load();
    return () => controller.abort();
  }, [attempt, refreshKey]);
  return { ...state, retry: () => setAttempt((value) => value + 1) };
}
