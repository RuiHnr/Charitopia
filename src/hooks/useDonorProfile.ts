"use client";

import { useCallback, useEffect, useState } from "react";
import { z } from "zod";
import { ARCHETYPES, CATEGORIES, type DonorProfile } from "@/lib/types";

const TIMEOUT_MS = 8000;

const profileSchema = z.object({
  archetype: z.enum(ARCHETYPES),
  // Profiles saved before buildings had a place (helping hands) come back without lat/lng.
  buildings: z.array(
    z.object({ category: z.enum(CATEGORIES), placedAt: z.number(), lat: z.number().optional(), lng: z.number().optional() }),
  ),
});
const responseSchema = z.object({ data: profileSchema.nullable() });

type ProfileState = { status: "loading" } | { status: "ready"; profile: DonorProfile | null };

async function request(init?: RequestInit): Promise<DonorProfile | null> {
  const res = await fetch("/api/donor/profile", { ...init, signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (!res.ok) throw new Error(`${init?.method ?? "GET"} /api/donor/profile returned ${res.status}`);
  return responseSchema.parse(await res.json()).data;
}

/**
 * The donor's archetype (GLOSSARY: Archetype). A failed load counts as "no profile yet", so the
 * donor simply sees the intro; a failed save keeps the local result, so the demo never blocks.
 */
export function useDonorProfile() {
  const [state, setState] = useState<ProfileState>({ status: "loading" });

  useEffect(() => {
    let cancelled = false;
    request()
      .catch((err: unknown) => {
        console.error("Loading the donor profile failed", err);
        return null;
      })
      .then((profile) => {
        if (!cancelled) setState({ status: "ready", profile });
      });
    return () => {
      cancelled = true;
    };
  }, []);

  /** Optimistic: `profile` is what the intro showed; the server's derived copy replaces it when it lands. */
  const save = useCallback((profile: DonorProfile) => {
    setState({ status: "ready", profile });
    request({ method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ buildings: profile.buildings }) })
      .then((saved) => setState({ status: "ready", profile: saved }))
      .catch((err: unknown) => console.error("Saving the donor profile failed", err));
  }, []);

  /** After the hidden demo reset the server has forgotten the profile; mirror that locally. */
  const forget = useCallback(() => setState({ status: "ready", profile: null }), []);

  return { ...state, save, forget };
}
