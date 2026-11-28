/**
 * Globe marker size from the euros the donor gave. Logarithmic, so each doubling of the amount adds
 * the same step and a big top-up can't blow a marker up over its neighbours; capped on top of that.
 * €5 (the smallest coin) is the first full step.
 */
function grow(givenEur: number, basePx: number, stepPx: number, maxPx: number): number {
  const size = basePx + stepPx * Math.log2(1 + Math.max(0, givenEur) / 5);
  return Math.round(Math.min(maxPx, size));
}

/** A project pin: 28px with nothing given, +6px per doubling, at most 56px. */
export function pinSizePx(givenEur: number): number {
  return grow(givenEur, 28, 6, 56);
}

/** A headquarters marker: 12px with nothing given, +3px per doubling, at most 24px. */
export function headquartersSizePx(givenEur: number): number {
  return grow(givenEur, 12, 3, 24);
}
