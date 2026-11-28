"use client";

import { useCallback, useEffect, useState } from "react";
import type { DonorProfile, DonorStore } from "@/lib/types";
import { localDonorStore } from "@/mocks/donor-store";

// The one place that picks the store. Swap for the API-backed store once /api/donor exists.
const store: DonorStore = localDonorStore;

type DonorState = { status: "loading" } | { status: "ready"; profile: DonorProfile | null };

export function useDonor(): DonorState & {
  saveProfile: (profile: DonorProfile) => void;
  clearProfile: () => void;
} {
  const [state, setState] = useState<DonorState>({ status: "loading" });

  useEffect(() => {
    let cancelled = false;
    store.load().then((profile) => {
      if (!cancelled) setState({ status: "ready", profile });
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // Optimistic: the UI moves on at once, the store catches up (and logs its own failures).
  const saveProfile = useCallback((profile: DonorProfile) => {
    setState({ status: "ready", profile });
    void store.save(profile);
  }, []);

  const clearProfile = useCallback(() => {
    setState({ status: "ready", profile: null });
    void store.clear();
  }, []);

  return { ...state, saveProfile, clearProfile };
}
