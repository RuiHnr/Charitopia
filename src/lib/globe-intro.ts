// Math for the utopia intro's toy-globe look, kept free of three.js so it runs in node tests.

type Vec3 = [number, number, number];

/** One soft cloud puff on the equirectangular cloud texture; x and y in 0..1, r relative to height. */
export type CloudBlob = { x: number; y: number; r: number };

/** Small seeded PRNG (mulberry32): the clouds look the same on every load. */
function random(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Clusters of puffs between about 54°N and 54°S: an equirectangular texture smears towards the
 * poles, and the intro camera looks at the mid-latitudes anyway.
 */
export function cloudBlobs(seed = 7, clusters = 38): CloudBlob[] {
  const next = random(seed);
  const blobs: CloudBlob[] = [];
  for (let c = 0; c < clusters; c++) {
    const cx = next();
    const cy = 0.2 + next() * 0.6;
    // A row of overlapping puffs, biggest in the middle, like a cartoon cumulus.
    const puffs = 4 + Math.floor(next() * 4);
    const span = 0.02 + next() * 0.03;
    for (let p = 0; p < puffs; p++) {
      const along = puffs === 1 ? 0 : p / (puffs - 1) - 0.5;
      blobs.push({
        x: (cx + along * span + (next() - 0.5) * 0.006 + 1) % 1,
        y: Math.min(0.8, Math.max(0.2, cy + (next() - 0.5) * 0.012)),
        r: (0.008 + next() * 0.008) * (1.4 - Math.abs(along)),
      });
    }
  }
  return blobs;
}

const length = (v: Vec3) => Math.hypot(v[0], v[1], v[2]);
const scale = (v: Vec3, s: number): Vec3 => [v[0] * s, v[1] * s, v[2] * s];
const normalize = (v: Vec3): Vec3 => scale(v, 1 / length(v));
const cross = (a: Vec3, b: Vec3): Vec3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];

/**
 * Screen directions in world space for a camera at `camera` looking at the globe's center with
 * world-up y (globe.gl's orbit camera): `back` toward the camera, `up` and `right` along the screen.
 * The shadow sits along -up; the highlight light comes from up-left.
 */
export function viewBasis(camera: Vec3): { back: Vec3; up: Vec3; right: Vec3 } {
  const back = normalize(camera);
  const worldUp: Vec3 = [0, 1, 0];
  const along = back[1];
  const up = normalize([worldUp[0] - back[0] * along, worldUp[1] - back[1] * along, worldUp[2] - back[2] * along]);
  const right = normalize(cross(up, back));
  return { back, up, right };
}

/** three.js's default PerspectiveCamera, which globe.gl uses: the vertical field of view in degrees. */
export const CAMERA_FOV_DEG = 50;

const RAD = Math.PI / 180;
const add = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** globe.gl's lat/lng → world direction (three-globe's polar2Cartesian on a unit sphere). */
function toVector(lat: number, lng: number): Vec3 {
  const phi = (90 - lat) * RAD;
  const theta = (90 - lng) * RAD;
  return [Math.sin(phi) * Math.cos(theta), Math.cos(phi), Math.sin(phi) * Math.sin(theta)];
}

/**
 * The globe spot under a screen point, for globe.gl's orbit camera at `camera` (pointOfView: lat, lng
 * and altitude in globe radii) looking at the center. Null when the point is beside the globe. Pure
 * math, so the intro can turn a drop into a place without a handle on the globe; it only holds while
 * the camera stands still, which the intro's does.
 */
export function screenToLatLng(
  point: { x: number; y: number },
  size: { width: number; height: number },
  camera: { lat: number; lng: number; altitude: number },
  fovDeg = CAMERA_FOV_DEG,
): { lat: number; lng: number } | null {
  const position = scale(toVector(camera.lat, camera.lng), 1 + camera.altitude);
  const { back, up, right } = viewBasis(position);
  const halfHeight = size.height / 2;
  const tanHalf = Math.tan((fovDeg / 2) * RAD);
  const u = (tanHalf * (point.x - size.width / 2)) / halfHeight;
  const v = (tanHalf * (halfHeight - point.y)) / halfHeight;
  const ray = add(add(scale(back, -1), scale(right, u)), scale(up, v));

  // |position + t·ray| = 1 (the unit globe); the smaller root is the side facing the camera.
  const a = dot(ray, ray);
  const b = 2 * dot(position, ray);
  const c = dot(position, position) - 1;
  const discriminant = b * b - 4 * a * c;
  if (discriminant < 0) return null;
  const hit = add(position, scale(ray, (-b - Math.sqrt(discriminant)) / (2 * a)));

  // three-globe's cartesian2Polar, longitude kept within -180..180.
  const theta = Math.atan2(hit[2], hit[0]);
  const lat = 90 - Math.acos(Math.max(-1, Math.min(1, hit[1]))) / RAD;
  const lng = 90 - theta / RAD - (theta < -Math.PI / 2 ? 360 : 0);
  return { lat, lng };
}
