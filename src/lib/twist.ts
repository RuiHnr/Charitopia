import type { Category } from "./types.ts";

type Located = { category: Category; lat: number; lng: number };
type LatLng = { lat: number; lng: number };

const RAD = Math.PI / 180;

/**
 * Where each utopia building flies during the twist: the middle of its category's projects.
 * Averaged as 3D unit vectors, so projects either side of the date line meet at ±180°, not at 0°.
 */
export function categoryCentroids(projects: Located[]): Partial<Record<Category, LatLng>> {
  const sums = new Map<Category, { x: number; y: number; z: number }>();
  for (const { category, lat, lng } of projects) {
    const s = sums.get(category) ?? { x: 0, y: 0, z: 0 };
    s.x += Math.cos(lat * RAD) * Math.cos(lng * RAD);
    s.y += Math.cos(lat * RAD) * Math.sin(lng * RAD);
    s.z += Math.sin(lat * RAD);
    sums.set(category, s);
  }

  const result: Partial<Record<Category, LatLng>> = {};
  for (const [category, { x, y, z }] of sums) {
    result[category] = {
      lat: Math.atan2(z, Math.hypot(x, y)) / RAD,
      lng: Math.atan2(y, x) / RAD,
    };
  }
  return result;
}
