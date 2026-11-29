// Rules of the utopia intro's buildings, kept free of React so node tests run them.
import { BUILDINGS_PER_INTRO, MAX_PER_CATEGORY } from "./archetype.ts";
import { angleBetween, type LatLng } from "./flow.ts";
import type { Category } from "./types.ts";

/** How many more buildings of `category` the tray can give: none at 5 in total or 3 of the type. */
export function buildingsLeft(placed: readonly { category: Category }[], category: Category): number {
  const ofType = placed.filter((b) => b.category === category).length;
  return Math.max(0, Math.min(MAX_PER_CATEGORY - ofType, BUILDINGS_PER_INTRO - placed.length));
}

/**
 * The project of the building's type closest to where it stands (great circle), or null if that type
 * has none. The twist glides each building there.
 */
// TODO(hackathon): the temporary twist target; the recommended-project ticket (#77) replaces it.
export function nearestProject<P extends LatLng & { category: Category }>(
  building: LatLng & { category: Category },
  projects: readonly P[],
): P | null {
  let best: P | null = null;
  let bestAngle = Infinity;
  for (const p of projects) {
    if (p.category !== building.category) continue;
    const angle = angleBetween(building, p);
    if (angle < bestAngle) {
      best = p;
      bestAngle = angle;
    }
  }
  return best;
}
