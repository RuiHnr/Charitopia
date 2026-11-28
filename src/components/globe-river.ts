import { BufferAttribute, BufferGeometry, Color, DoubleSide, Mesh, ShaderMaterial, Vector3, type Scene } from "three";
import { riverAt, type RiverLeg } from "@/lib/flow";

// The golden rivers of the money flow, drawn as soft ribbons on the globe (one mesh per river).
// globe.gl's path lines can't vary their width or fade their edges, and a second wider line for a
// glow striped at the joints; a ribbon with its own shader does all of it in one smooth surface.
// Only imported by Globe.tsx (via useGlobeFlow), so three.js stays in the globe's lazy chunk.

/** Just above the land (0.005). */
const ALTITUDE = 0.008;
/** The ribbon is this many times the river's core width: the rest is its soft glow. */
const GLOW_SCALE = 3.4;
/** Screen pixels to globe units at the usual viewing distance (globe radius 100, altitude ~2). */
const PX_TO_WORLD = 0.32;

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

const fragmentShader = /* glsl */ `
  uniform vec3 uColor;
  uniform vec3 uEdge;
  uniform float uProgress;
  uniform float uTime;
  varying float vU; // 0 at the source, 1 at the destination
  varying float vV; // -1..1 across the ribbon
  void main() {
    if (uProgress <= 0.0) discard;
    // Grows from the source; a short soft leading edge instead of a hard cut.
    float grown = 1.0 - smoothstep(uProgress - 0.05, uProgress, vU);
    float d = abs(vV);
    float core = 1.0 - smoothstep(0.2, 0.32, d);
    // A fine, deeper gold edge around the core: keeps the light river readable on light land.
    float edge = smoothstep(0.14, 0.24, d) * (1.0 - smoothstep(0.26, 0.38, d));
    float glow = exp(-d * d * 5.0) * 0.35;
    // Water: light drifting slowly downstream, two slow waves so it never visibly repeats.
    float shimmer = 0.93 + 0.07 * sin(vU * 26.0 - uTime * 0.8) * sin(vU * 9.0 - uTime * 0.47 + 1.3);
    // Brighter near the source, softly running out towards the end.
    float tail = mix(1.0, 0.6, smoothstep(0.8, 1.0, vU));
    // The glow is paler than the core: translucent gold over green land would turn ochre.
    vec3 glowColor = mix(uColor, vec3(1.0), 0.55);
    vec3 coreColor = mix(uColor, vec3(1.0), 0.06 + 0.14 * (1.0 - vU));
    vec3 color = mix(mix(glowColor, coreColor, core), uEdge, edge * 0.7) * shimmer;
    gl_FragColor = vec4(color, max(max(core, edge * 0.85), glow) * grown * tail);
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
  toXYZ,
}: {
  scene: Scene;
  legs: RiverLeg[];
  color: string;
  /** A deeper gold for the river's fine edge. */
  edgeColor: string;
  toXYZ: ToXYZ;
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
        const core = leg.widthPx * PX_TO_WORLD;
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
