"use client";

import { useCallback, useState } from "react";

const STORAGE_KEY = "charitopia:recommendation-filter";

// Storage can throw (private mode, blocked site data); the filter then just isn't remembered.
function read(): boolean {
  try {
    return window.localStorage.getItem(STORAGE_KEY) !== "off";
  } catch {
    return true;
  }
}

function write(on: boolean) {
  try {
    window.localStorage.setItem(STORAGE_KEY, on ? "on" : "off");
  } catch (err: unknown) {
    console.error("Saving the recommendation filter failed", err);
  }
}

/**
 * Recommended vs All (GLOSSARY: Recommendation filter). On by default, and the donor's choice
 * survives a reload. Only mounted after the globe data loads in the browser, so reading storage in
 * the initializer can't cause a hydration mismatch.
 */
export function useRecommendationFilter() {
  const [on, setOn] = useState(read);
  const set = useCallback((next: boolean) => {
    setOn(next);
    write(next);
  }, []);
  return { on, set };
}
