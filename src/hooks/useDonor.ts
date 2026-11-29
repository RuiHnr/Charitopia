"use client";

import { useCallback, useEffect, useState } from "react";
import { z } from "zod";
import type { DonationRequest } from "@/lib/donations";
import { toppedUp } from "@/lib/given";
import { createVisitCache } from "@/lib/visit-cache";
import type { DonorState } from "@/lib/types";

const TIMEOUT_MS = 8000;

const donorStateSchema: z.ZodType<DonorState> = z.object({
  walletEur: z.number(),
  givenByProjectEur: z.record(z.string(), z.number()),
  givenByOrganizationEur: z.record(z.string(), z.number()),
});
const okSchema = z.object({ data: donorStateSchema });
const errorSchema = z.object({ error: z.object({ code: z.string(), message: z.string() }) });

type DonorStatus = { status: "loading" } | { status: "error" } | { status: "ready"; donor: DonorState };

export type ActionResult = { ok: true } | { ok: false; message: string };

/** Calls one of the /api/donor* routes and returns the new donor state or a friendly message. */
async function call(url: string, init: RequestInit = {}): Promise<DonorState | { message: string }> {
  try {
    const res = await fetch(url, { ...init, signal: AbortSignal.timeout(TIMEOUT_MS) });
    const json: unknown = await res.json();
    if (res.ok) return okSchema.parse(json).data;
    const error = errorSchema.safeParse(json);
    console.error(`${init.method ?? "GET"} ${url} returned ${res.status}`, json);
    return { message: error.success ? error.data.error.message : "Something went wrong." };
  } catch (err) {
    console.error(`${init.method ?? "GET"} ${url} failed`, err);
    return { message: "We couldn't reach the server. Check your connection and try again." };
  }
}

/**
 * The last known donor state, kept for the whole page visit: returning to the globe shows the wallet
 * at once (no skeleton) while a fresh copy loads quietly in the background.
 */
const cache = createVisitCache<DonorState>();

/** The anonymous donor's wallet and funded projects, plus the actions that change them. */
export function useDonor() {
  const [state, setState] = useState<DonorStatus>(() => {
    const cached = cache.get();
    return cached ? { status: "ready", donor: cached } : { status: "loading" };
  });
  const [attempt, setAttempt] = useState(0);

  const settle = useCallback((donor: DonorState) => {
    cache.set(donor);
    setState({ status: "ready", donor });
  }, []);

  useEffect(() => {
    let cancelled = false;
    // With a cached copy on screen, refresh quietly instead of flashing the skeleton.
    if (!cache.get()) setState({ status: "loading" });
    void call("/api/donor").then((result) => {
      if (cancelled) return;
      if ("message" in result) {
        if (!cache.get()) setState({ status: "error" });
      } else settle(result);
    });
    return () => {
      cancelled = true;
    };
  }, [attempt, settle]);

  const run = useCallback(
    async (url: string, init: RequestInit): Promise<ActionResult> => {
      const result = await call(url, init);
      if ("message" in result) return { ok: false, message: result.message };
      settle(result);
      return { ok: true };
    },
    [settle],
  );

  const send = useCallback(
    (request: DonationRequest) =>
      run("/api/donations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(request),
      }),
    [run],
  );
  // Optimistic: the demo money is in the wallet the moment the button is pressed; the server's answer
  // replaces it, and a failure puts the old balance back.
  const topUp = useCallback(async () => {
    const before = cache.get();
    if (before) settle(toppedUp(before));
    const result = await run("/api/donor/top-up", { method: "POST" });
    if (!result.ok && before) settle(before);
    return result;
  }, [run, settle]);
  const reset = useCallback(() => run("/api/donor", { method: "DELETE" }), [run]);
  const retry = useCallback(() => setAttempt((n) => n + 1), []);

  return { ...state, send, topUp, reset, retry };
}
