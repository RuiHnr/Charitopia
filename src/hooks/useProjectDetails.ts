"use client";

import { useCallback, useEffect, useState } from "react";
import { z } from "zod";
import type { ProjectDetails } from "@/lib/types";

const TIMEOUT_MS = 8000;

const detailsSchema: z.ZodType<ProjectDetails> = z.object({
  projectId: z.string(),
  projectUrl: z.string().url(),
  photos: z.array(z.object({ src: z.string().min(1), credit: z.string(), source: z.string().url() })),
  funding: z
    .object({
      progressPct: z.number().min(0).max(100),
      raisedEur: z.number().nullable(),
      goalEur: z.number().nullable(),
      source: z.string().url(),
    })
    .nullable(),
});
const responseSchema = z.object({ data: detailsSchema });

// Details don't change during a session, so reopening a card is instant.
const cache = new Map<string, ProjectDetails>();

type ProjectDetailsState = { status: "loading" } | { status: "error" } | { status: "ready"; details: ProjectDetails };

export function useProjectDetails(projectId: string): ProjectDetailsState & { retry: () => void } {
  const [state, setState] = useState<ProjectDetailsState>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const cached = cache.get(projectId);
    if (cached) return setState({ status: "ready", details: cached });

    let cancelled = false;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);
    setState({ status: "loading" });

    fetch(`/api/projects/${encodeURIComponent(projectId)}`, { signal: controller.signal })
      .then(async (res) => {
        if (!res.ok) throw new Error(`GET /api/projects/${projectId} returned ${res.status}`);
        const { data } = responseSchema.parse(await res.json());
        cache.set(projectId, data);
        if (!cancelled) setState({ status: "ready", details: data });
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        console.error("Loading project details failed", err);
        setState({ status: "error" });
      })
      .finally(() => clearTimeout(timeout));

    return () => {
      cancelled = true;
      clearTimeout(timeout);
      controller.abort();
    };
  }, [projectId, attempt]);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);

  return { ...state, retry };
}
