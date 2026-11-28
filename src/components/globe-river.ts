import { BufferAttribute, BufferGeometry, Color, DoubleSide, Mesh, ShaderMaterial, Vector3, type PerspectiveCamera, type Scene } from "three";
import { riverAt, type RiverLeg } from "@/lib/flow";

// The golden rivers of the money flow, drawn as soft ribbons on the globe (one mesh per river).
// globe.gl's path lines can't vary their width or fade their edges, and a second wider line for a
// glow striped at the joints; a ribbon with its own shader does all of it in one smooth surface.
// Only imported by Globe.tsx (via useGlobeFlow), so three.js stays in the globe's lazy chunk.

/** Just above the land (0.005). */
const ALTITUDE = 0.008;
/** The ribbon is this many times the river's core width: the rest is its soft, long halo. */
const GLOW_SCALE = 4.5; // wider folds over itself in tight bends, which shows as rays

const vertexShader = /* glsl */ `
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
const fragmentShader = /* glsl */ `
  uniform vec3 uColor; // the thread's gold (#ffd927)
  uniform vec3 uEdge;  // its dark olive (#373008), as a fine edge so the gold reads on light land
  uniform vec3 uCore;  // white-hot core
  uniform float uProgress;
  uniform float uTime;
  varying float vU; // 0 at the source, 1 at the destination
  varying float vV; // -1..1 across the ribbon
  void main() {
    if (uProgress <= 0.0) discard;
    // Grows from the source; a short soft leading edge instead of a hard cut.
    float grown = 1.0 - smoothstep(uProgress - 0.04, uProgress, vU);
    float d = abs(vV);
    // Web Threads' energy: glow / pow(distance / width, falloff), with falloff 0.6.
    float energy = 0.6 * pow(0.12 / max(d, 0.004), 0.6);
    // The halo outside the line stays faint, so rivers running close together don't add up to a haze,
    // and it fades to nothing before the ribbon's border.
    energy *= mix(1.0, 0.45, smoothstep(0.16, 0.3, d)) * (1.0 - smoothstep(0.5, 1.0, d));
    // Shimmer: a slow light drifting downstream (frozen once the river has landed).
    energy *= 0.92 + 0.08 * sin(vU * 24.0 - uTime * 0.9) * sin(vU * 7.0 - uTime * 0.5 + 1.3);
    // Softly running out towards the end, like the thread's faded tips.
    energy *= mix(1.0, 0.7, smoothstep(0.85, 1.0, vU));

    // White-hot where the energy is high, as Web Threads blends in its core color.
    vec3 color = mix(uColor, uCore, smoothstep(0.5, 2.2, energy) * 0.65);
    float alpha = clamp(energy, 0.0, 1.0);
    // The fine dark edge just outside the bright line.
    float edge = smoothstep(0.13, 0.16, d) * (1.0 - smoothstep(0.19, 0.23, d));
    color = mix(color, uEdge, edge * 0.7);
    alpha = max(alpha, edge * 0.7);
    gl_FragColor = vec4(color, alpha * grown);
    // three.js hands uniforms over in linear light; convert back for the screen like its own materials.
    #include <colorspace_fragment>
  }
`;

type ToXYZ = (lat: number, lng: number, altitude: number) => { x: number; y: number; z: number };

type River = { leg: RiverLeg; mesh: Mesh<BufferGeometry, ShaderMaterial>; positions: Float32Array };

export type Rivers = {
  /** Redraws every river at `timeS` (its slow drift) with `progressOf` (how far it has grown, 0..1). */
  update(timeS: number, progressOf: (leg: RiverLeg) => number): void;
  dispose(): void;
};

const smoothstep = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

export function createRivers({
  scene,
  legs,
  color,
  edgeColor,
  coreColor,
  toXYZ,
  camera,
  viewHeight,
}: {
  scene: Scene;
  legs: RiverLeg[];
  color: string;
  /** A dark tone for the river's fine edge. */
  edgeColor: string;
  /** The white-hot centre of the line. */
  coreColor: string;
  toXYZ: ToXYZ;
  /** To keep the river the same width on screen at any zoom. */
  camera: PerspectiveCamera;
  /** The canvas height in CSS pixels. */
  viewHeight: () => number;
}): Rivers {
  const rivers: River[] = legs.map((leg) => {
    const n = riverAt(leg.shape, 0).length;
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
      vertexShader,
      fragmentShader,
      uniforms: {
        uColor: { value: new Color(color) },
        uEdge: { value: new Color(edgeColor) },
        uCore: { value: new Color(coreColor) },
        uProgress: { value: 0 },
        uTime: { value: 0 },
      },
      transparent: true,
      depthWrite: false,
      side: DoubleSide,
    });
    const mesh = new Mesh(geometry, material);
    mesh.frustumCulled = false; // its vertices move every frame; the bounds would go stale
    scene.add(mesh);
    return { leg, mesh, positions };
  });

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

  return {
    update(timeS, progressOf) {
      for (const { leg, mesh, positions } of rivers) {
        const pts = riverAt(leg.shape, timeS);
        const n = pts.length;
        // Globe units per screen pixel at distance 1; times the distance to each point, the river keeps
        // the same on-screen width whether the camera is close (following it) or far.
        const unitsPerPx = (2 * Math.tan(((camera.fov / 2) * Math.PI) / 180)) / Math.max(1, viewHeight());
        for (let i = 0; i < n; i++) {
          const p = pts[i];
          const a = pts[Math.max(0, i - 1)];
          const b = pts[Math.min(n - 1, i + 1)];
          if (!p || !a || !b) continue;
          xyz(p.lat, p.lng, point);
          tangent.subVectors(xyz(b.lat, b.lng, next), xyz(a.lat, a.lng, prev)).normalize();
          up.copy(point).normalize();
          side.crossVectors(tangent, up).normalize();
          // Narrower at the source, opening up as it flows (the waterfall: thin above, fuller below).
          const t = i / (n - 1);
          const core = leg.widthPx * unitsPerPx * point.distanceTo(camera.position);
          const half = (core * GLOW_SCALE * (0.6 + 0.4 * smoothstep(0, 0.35, t))) / 2;
          positions.set([point.x + side.x * half, point.y + side.y * half, point.z + side.z * half], i * 6);
          positions.set([point.x - side.x * half, point.y - side.y * half, point.z - side.z * half], i * 6 + 3);
        }
        mesh.geometry.getAttribute("position").needsUpdate = true;
        const uniforms = mesh.material.uniforms as { uProgress: { value: number }; uTime: { value: number } };
        uniforms.uProgress.value = progressOf(leg);
        uniforms.uTime.value = timeS;
      }
    },
    dispose() {
      for (const { mesh } of rivers) {
        scene.remove(mesh);
        mesh.geometry.dispose();
        mesh.material.dispose();
      }
    },
  };
}
