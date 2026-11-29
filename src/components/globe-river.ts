import { BufferAttribute, BufferGeometry, Color, DoubleSide, Mesh, ShaderMaterial, Vector3, type PerspectiveCamera, type Scene } from "three";
import { riverAt, type LatLng, type RiverLeg } from "@/lib/flow";

// The golden rivers of the money flow, drawn as soft ribbons on the globe (one mesh per river).
// globe.gl's path lines can't vary their width or fade their edges, and a second wider line for a
// glow striped at the joints; a ribbon with its own shader does all of it in one smooth surface.
// Only imported by Globe.tsx (via useGlobeFlow), so three.js stays in the globe's lazy chunk.

/** Just above the land (0.005). */
const ALTITUDE = 0.008;
/** The ribbon is this many times the river's core width: the rest is its soft, long halo. */
const GLOW_SCALE = 7; // the halo's room; much wider folds over itself in tight bends (rays)
/** The line and its edge were designed on a ribbon of 4.5 × the line width; they keep that size. */
const LINE_SCALE = (GLOW_SCALE / 4.5).toFixed(4);

export const RIBBON_VERTEX_GLSL = /* glsl */ `
  attribute float aU;
  attribute float aV;
  varying float vU;
  varying float vV;
  void main() {
    vU = aU;
    vV = aV;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

// The look follows React Bits' "Web Threads" (reactbits.dev, MIT + Commons Clause): a thread whose
// energy falls off as glow / (distance / width)^falloff, gold turning white-hot where the energy is
// high. Ported to a ribbon that follows the river's course on the globe instead of a flat canvas.
// Shared with the aura wave (globe-aura.ts), so both are the same gold thread.
export const THREAD_GLSL = /* glsl */ `
  uniform vec3 uColor; // the thread's gold (#ffd927)
  uniform vec3 uEdge;  // its dark olive (#373008), as a fine edge so the gold reads on light land
  uniform vec3 uCore;  // white-hot core
  uniform float uTime;
  varying float vU; // along the ribbon, 0..1
  varying float vV; // -1..1 across the ribbon
  vec4 thread() {
    float d = abs(vV);
    // The line and its edge are measured in their own unit, so a wider halo doesn't widen the river.
    float l = d * ${LINE_SCALE};
    // Web Threads' energy: glow / pow(distance / width, falloff), with falloff 0.6.
    float energy = 0.6 * pow(0.12 / max(l, 0.004), 0.6);
    // A strong halo outside the line, still short of a haze where rivers run close together; it
    // fades to nothing before the ribbon's border.
    energy *= mix(1.0, 0.75, smoothstep(0.16, 0.3, l)) * (1.0 - smoothstep(0.45, 1.0, d));
    // Shimmer: a slow light drifting downstream (frozen once the river has landed).
    energy *= 0.92 + 0.08 * sin(vU * 24.0 - uTime * 0.9) * sin(vU * 7.0 - uTime * 0.5 + 1.3);

    // White-hot where the energy is high, as Web Threads blends in its core color.
    vec3 color = mix(uColor, uCore, smoothstep(0.5, 2.2, energy) * 0.65);
    float alpha = clamp(energy, 0.0, 1.0);
    // The fine dark edge just outside the bright line.
    float edge = smoothstep(0.13, 0.16, l) * (1.0 - smoothstep(0.19, 0.23, l));
    color = mix(color, uEdge, edge * 0.7);
    alpha = max(alpha, edge * 0.7);
    return vec4(color, alpha);
  }
`;

const fragmentShader = /* glsl */ `
  ${THREAD_GLSL}
  uniform float uProgress;
  void main() {
    if (uProgress <= 0.0) discard;
    // Grows from the source; a short soft leading edge instead of a hard cut.
    float grown = 1.0 - smoothstep(uProgress - 0.04, uProgress, vU);
    vec4 thread = thread();
    gl_FragColor = vec4(thread.rgb, thread.a * grown);
    // three.js hands uniforms over in linear light; convert back for the screen like its own materials.
    #include <colorspace_fragment>
  }
`;

export type ToXYZ = (lat: number, lng: number, altitude: number) => { x: number; y: number; z: number };

/** The thread's three token colors (resolved from CSS, since WebGL can't read variables). */
export type ThreadColors = { color: string; edgeColor: string; coreColor: string };

type Ribbon = { mesh: Mesh<BufferGeometry, ShaderMaterial>; positions: Float32Array };

/** A ribbon mesh of `n` points along its length, drawn by `fragment` (which includes THREAD_GLSL). */
export function createRibbon(
  scene: Scene,
  n: number,
  fragment: string,
  { color, edgeColor, coreColor }: ThreadColors,
  extraUniforms: Record<string, { value: number }>,
): Ribbon {
  const geometry = new BufferGeometry();
  const positions = new Float32Array(n * 2 * 3);
  const u = new Float32Array(n * 2);
  const v = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) {
    u[i * 2] = u[i * 2 + 1] = i / (n - 1);
    v[i * 2] = -1;
    v[i * 2 + 1] = 1;
  }
  const index: number[] = [];
  for (let i = 0; i < n - 1; i++) {
    const a = i * 2;
    index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
  }
  geometry.setAttribute("position", new BufferAttribute(positions, 3));
  geometry.setAttribute("aU", new BufferAttribute(u, 1));
  geometry.setAttribute("aV", new BufferAttribute(v, 1));
  geometry.setIndex(index);
  const material = new ShaderMaterial({
    vertexShader: RIBBON_VERTEX_GLSL,
    fragmentShader: fragment,
    uniforms: {
      uColor: { value: new Color(color) },
      uEdge: { value: new Color(edgeColor) },
      uCore: { value: new Color(coreColor) },
      uTime: { value: 0 },
      ...extraUniforms,
    },
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
  });
  const mesh = new Mesh(geometry, material);
  mesh.frustumCulled = false; // its vertices move every frame; the bounds would go stale
  scene.add(mesh);
  return { mesh, positions };
}

export function disposeRibbon(scene: Scene, { mesh }: Ribbon) {
  scene.remove(mesh);
  mesh.geometry.dispose();
  mesh.material.dispose();
}

/**
 * Lays a ribbon along `pts` with a line `widthPx` wide on screen, at any zoom. Points the ribbon
 * runs through in order; for a closed loop the last point repeats the first.
 */
export function ribbonPlacer({ toXYZ, camera, viewHeight }: { toXYZ: ToXYZ; camera: PerspectiveCamera; viewHeight: () => number }) {
  const point = new Vector3();
  const prev = new Vector3();
  const next = new Vector3();
  const tangent = new Vector3();
  const up = new Vector3();
  const side = new Vector3();
  const xyz = (lat: number, lng: number, out: Vector3) => {
    const c = toXYZ(lat, lng, ALTITUDE);
    return out.set(c.x, c.y, c.z);
  };
  return ({ mesh, positions }: Ribbon, pts: LatLng[], widthPx: number, closed = false) => {
    const n = pts.length;
    // Globe units per screen pixel at distance 1; times the distance to each point, the river keeps
    // the same on-screen width whether the camera is close (following it) or far.
    const unitsPerPx = (2 * Math.tan(((camera.fov / 2) * Math.PI) / 180)) / Math.max(1, viewHeight());
    for (let i = 0; i < n; i++) {
      const p = pts[i];
      // A closed loop wraps round its seam (the last point is the first), so the seam stays smooth.
      const a = closed && i === 0 ? pts[n - 2] : pts[Math.max(0, i - 1)];
      const b = closed && i === n - 1 ? pts[1] : pts[Math.min(n - 1, i + 1)];
      if (!p || !a || !b) continue;
      xyz(p.lat, p.lng, point);
      tangent.subVectors(xyz(b.lat, b.lng, next), xyz(a.lat, a.lng, prev)).normalize();
      up.copy(point).normalize();
      side.crossVectors(tangent, up).normalize();
      // The same width along the whole ribbon.
      const core = widthPx * unitsPerPx * point.distanceTo(camera.position);
      const half = (core * GLOW_SCALE) / 2;
      positions.set([point.x + side.x * half, point.y + side.y * half, point.z + side.z * half], i * 6);
      positions.set([point.x - side.x * half, point.y - side.y * half, point.z - side.z * half], i * 6 + 3);
    }
    mesh.geometry.getAttribute("position").needsUpdate = true;
  };
}

export type Rivers = {
  /** Redraws every river at `timeS` (its slow drift) with `progressOf` (how far it has grown, 0..1). */
  update(timeS: number, progressOf: (leg: RiverLeg) => number): void;
  dispose(): void;
};

export function createRivers({
  scene,
  legs,
  colors,
  toXYZ,
  camera,
  viewHeight,
}: {
  scene: Scene;
  legs: RiverLeg[];
  colors: ThreadColors;
  toXYZ: ToXYZ;
  /** To keep the river the same width on screen at any zoom. */
  camera: PerspectiveCamera;
  /** The canvas height in CSS pixels. */
  viewHeight: () => number;
}): Rivers {
  const rivers = legs.map((leg) => ({
    leg,
    ribbon: createRibbon(scene, riverAt(leg.shape, 0).length, fragmentShader, colors, { uProgress: { value: 0 } }),
  }));
  const place = ribbonPlacer({ toXYZ, camera, viewHeight });

  return {
    update(timeS, progressOf) {
      for (const { leg, ribbon } of rivers) {
        place(ribbon, riverAt(leg.shape, timeS), leg.widthPx);
        const uniforms = ribbon.mesh.material.uniforms as { uProgress: { value: number }; uTime: { value: number } };
        uniforms.uProgress.value = progressOf(leg);
        uniforms.uTime.value = timeS;
      }
    },
    dispose() {
      for (const { ribbon } of rivers) disposeRibbon(scene, ribbon);
    },
  };
}
