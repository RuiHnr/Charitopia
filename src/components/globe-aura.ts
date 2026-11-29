import type { PerspectiveCamera, Scene } from "three";
import { auraFront, type LatLng } from "@/lib/flow";
import { createRibbon, disposeRibbon, ribbonPlacer, THREAD_GLSL, type ThreadColors, type ToXYZ } from "./globe-river";

// The aura of an organization donation: a ring of the rivers' gold thread (same shader, same width,
// same glow) spreading from the headquarters across the globe and fading as it goes, like a ripple.
// Only imported by Globe.tsx (via useGlobeFlow), so three.js stays in the globe's lazy chunk.

/** The same 3 px line as a river: the wave is the money spreading on, not something new. */
const WAVE_WIDTH_PX = 3;
const SEGMENTS = 160;

const fragmentShader = /* glsl */ `
  ${THREAD_GLSL}
  uniform float uOpacity;
  void main() {
    if (uOpacity <= 0.0) discard;
    vec4 thread = thread();
    gl_FragColor = vec4(thread.rgb, thread.a * uOpacity);
    #include <colorspace_fragment>
  }
`;

export type AuraWave = {
  /** Draws the front `angleDeg` from the headquarters at `opacity` (0 hides it). */
  update(angleDeg: number, opacity: number, timeS: number): void;
  dispose(): void;
};

export function createAuraWave({
  scene,
  center,
  colors,
  toXYZ,
  camera,
  viewHeight,
}: {
  scene: Scene;
  center: LatLng;
  colors: ThreadColors;
  toXYZ: ToXYZ;
  camera: PerspectiveCamera;
  viewHeight: () => number;
}): AuraWave {
  const ribbon = createRibbon(scene, SEGMENTS + 1, fragmentShader, colors, { uOpacity: { value: 0 } });
  const place = ribbonPlacer({ toXYZ, camera, viewHeight });
  const uniforms = ribbon.mesh.material.uniforms as { uOpacity: { value: number }; uTime: { value: number } };
  return {
    update(angleDeg, opacity, timeS) {
      uniforms.uOpacity.value = opacity;
      uniforms.uTime.value = timeS;
      if (opacity > 0) place(ribbon, auraFront(center, angleDeg, SEGMENTS), WAVE_WIDTH_PX, true);
    },
    dispose() {
      disposeRibbon(scene, ribbon);
    },
  };
}
