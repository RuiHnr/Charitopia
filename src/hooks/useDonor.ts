"use client";

import { useCallback, useEffect, useState } from "react";
import { z } from "zod";
import type { DonationRequest } from "@/lib/donations";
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

/** The anonymous donor's wallet and funded projects, plus the actions that change them. */
export function useDonor() {
  const [state, setState] = useState<DonorStatus>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setState({ status: "loading" });
    void call("/api/donor").then((result) => {
      if (cancelled) return;
      setState("message" in result ? { status: "error" } : { status: "ready", donor: result });
    });
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  const run = useCallback(async (url: string, init: RequestInit): Promise<ActionResult> => {
    const result = await call(url, init);
    if ("message" in result) return { ok: false, message: result.message };
    setState({ status: "ready", donor: result });
    return { ok: true };
  }, []);

  const send = useCallback(
    (request: DonationRequest) =>
      run("/api/donations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(request),
      }),
    [run],
  );
  const topUp = useCallback(() => run("/api/donor/top-up", { method: "POST" }), [run]);
  const reset = useCallback(() => run("/api/donor", { method: "DELETE" }), [run]);
  const retry = useCallback(() => setAttempt((n) => n + 1), []);

  return { ...state, send, topUp, reset, retry };
}
