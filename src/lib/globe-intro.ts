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
