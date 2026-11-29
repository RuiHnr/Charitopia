/**
 * Globe marker size: a base size, and one fixed, visibly bigger size once the donor gave anything.
 * The amount doesn't matter: the size says "I gave here", and growing with the dollars made big
 * markers crowd their neighbours.
 */
function size(givenEur: number, basePx: number, givenPx: number): number {
  return givenEur > 0 ? givenPx : basePx;
}

/** A project pin: 28px with nothing given, 36px once the donor made a project donation to it. */
export function pinSizePx(givenEur: number): number {
  return size(givenEur, 28, 36);
}

/**
 * A headquarters marker: 20px with nothing given, 24px once the donor sent anything through it. Big
 * enough to hold a legible building icon, still clearly smaller than a project pin.
 */
export function headquartersSizePx(givenEur: number): number {
  return size(givenEur, 20, 24);
}
