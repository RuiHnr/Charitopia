"use client";

import { useEffect, useRef, useState } from "react";
import { MUNICH_ORIGIN, parseStoredOrigin, resolveOrigin, type DonorOrigin } from "@/lib/origin";

const STORAGE_KEY = "charitopia:donor-origin";

// Storage can throw (private mode, blocked site data); the origin then just isn't remembered.
function read(): DonorOrigin | null {
  try {
    return parseStoredOrigin(window.sessionStorage.getItem(STORAGE_KEY));
  } catch {
    return null;
  }
}

function write(origin: DonorOrigin) {
  try {
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(origin));
  } catch (err: unknown) {
    console.error("Saving the donor origin failed", err);
  }
}

/**
 * The donor origin (ADR 0006): Munich until the browser shares a live location. Asks once per visit,
 * when `ask` first turns true (the donor reached the real globe), so the permission prompt never
 * covers the intro. The answer, a denial included, is kept for the visit (sessionStorage), so a
 * reload neither asks again nor jumps. Only mounted after the globe data loads in the browser, so
 * reading storage in the initializer can't cause a hydration mismatch.
 */
export function useDonorOrigin(ask: boolean): DonorOrigin {
  const [stored] = useState(read);
  const [origin, setOrigin] = useState<DonorOrigin>(stored ?? MUNICH_ORIGIN);
  // A ref, not state: marking "asked" must not re-run the effect (its cleanup would drop the answer).
  const asked = useRef(stored !== null);

  useEffect(() => {
    if (!ask || asked.current) return;
    asked.current = true;
    void resolveOrigin(typeof navigator === "undefined" ? undefined : navigator.geolocation).then(({ origin: next }) => {
      write(next);
      setOrigin(next);
    });
  }, [ask]);

  return origin;
}
