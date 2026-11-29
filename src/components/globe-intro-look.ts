import {
  CanvasTexture,
  Color,
  DirectionalLight,
  Mesh,
  MeshLambertMaterial,
  type MeshPhongMaterial,
  type Light,
  type Scene,
  SphereGeometry,
  Sprite,
  SpriteMaterial,
  SRGBColorSpace,
  Vector3,
} from "three";
import { cloudBlobs, viewBasis } from "@/lib/globe-intro";

// The utopia intro's toy-globe look (references: a glossy model globe). Only imported by Globe.tsx,
// so three.js stays in the globe's lazy chunk.

export type IntroPalette = {
  intro: { ocean: string; land: string; coast: string; cloud: string; shadow: string };
  real: { ocean: string; land: string; coast: string };
};

const CLOUD_ALTITUDE = 0.03; // above the raised intro land (0.012)
const CLOUD_OPACITY = 0.9;
const SHADOW_OPACITY = 0.22;
const OCEAN_SHININESS = 110;
const OCEAN_SPECULAR = 0.15;
const CLOUD_TURN_S = 240; // one slow lap around the globe

/** White puffs on a transparent equirectangular canvas; repeated across the seam so it wraps. */
function cloudTexture(color: string): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 2048;
  canvas.height = 1024;
  const ctx = canvas.getContext("2d");
  const { r, g, b } = new Color(color);
  const rgba = (a: number) => `rgba(${Math.round(r * 255)}, ${Math.round(g * 255)}, ${Math.round(b * 255)}, ${a})`;
  if (ctx) {
    for (const blob of cloudBlobs()) {
      const radius = blob.r * canvas.height;
      for (const shift of [-1, 0, 1]) {
        const x = (blob.x + shift) * canvas.width;
        const y = blob.y * canvas.height;
        const fill = ctx.createRadialGradient(x, y, 0, x, y, radius);
        // Mostly solid with a short soft edge: reads as a cotton puff, not a smudge.
        fill.addColorStop(0, rgba(0.95));
        fill.addColorStop(0.7, rgba(0.85));
        fill.addColorStop(1, rgba(0));
        ctx.fillStyle = fill;
        // Equirectangular: stretch horizontally so puffs look round on the sphere.
        ctx.beginPath();
        ctx.ellipse(x, y, radius * 1.6, radius, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

/** A soft dark ellipse; as a camera-facing sprite under the globe it reads as a ground shadow. */
function shadowTexture(): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const fill = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
    fill.addColorStop(0, "rgba(255, 255, 255, 1)");
    fill.addColorStop(1, "rgba(255, 255, 255, 0)");
    ctx.fillStyle = fill;
    ctx.fillRect(0, 0, 256, 256);
  }
  return new CanvasTexture(canvas); // tinted by the sprite material's color
}

type Saved = { light: Light; intensity: number; position: Vector3 };

export type IntroLook = {
  /** Points the highlight light and the shadow at the current camera; call after camera moves. */
  aim(camera: Vector3): void;
  /** 0 = toy globe, 1 = exactly the real globe's original values. */
  mix(t: number): void;
  /** Drifts the clouds; `dtMs` since the last frame. */
  drift(dtMs: number): void;
  /** Restores the real globe and removes the clouds and the shadow. */
  dispose(): void;
};

export function createIntroLook(options: {
  scene: Scene;
  radius: number;
  lights: Light[];
  ocean: MeshPhongMaterial;
  cap: MeshLambertMaterial;
  side: MeshLambertMaterial;
  palette: IntroPalette;
}): IntroLook {
  const { scene, radius, lights, ocean, cap, side, palette } = options;
  const color = {
    introOcean: new Color(palette.intro.ocean),
    introLand: new Color(palette.intro.land),
    introCoast: new Color(palette.intro.coast),
    realOcean: new Color(palette.real.ocean),
    realLand: new Color(palette.real.land),
    realCoast: new Color(palette.real.coast),
  };

  // A retaken intro (demo reset) inherits the real globe's ocean: globe.gl never clears the old texture
  // or our self-light, and when the texture URL goes away it paints the material's color black. So
  // the intro takes both off and blends from the real ocean color, not from whatever is left over.
  // The real globe's self-light, so dispose() can put it back if the texture is already on again.
  const selfLight = { color: ocean.emissive.clone(), intensity: ocean.emissiveIntensity, on: ocean.emissiveMap !== null };
  ocean.map?.dispose(); // no longer drawn; globe.gl loads a fresh one when the real globe returns
  ocean.map = null;
  ocean.emissiveMap = null;
  ocean.emissive.set(0x000000);
  ocean.color = color.realOcean.clone();
  ocean.needsUpdate = true;
  // The type says Color, but globe.gl sets it to null when a texture lands, which can happen while
  // this look is still on screen, so every write below re-checks first.
  const oceanColor = (): Color => {
    if (!(ocean.color as Color | null)) ocean.color = color.realOcean.clone();
    return ocean.color;
  };

  // Everything the intro changes on shared objects, so mix(1) and dispose() put it back exactly.
  const original = {
    oceanColor: oceanColor().clone(),
    shininess: ocean.shininess,
    specular: ocean.specular.clone(),
    lights: lights.map<Saved>((light) => ({ light, intensity: light.intensity, position: light.position.clone() })),
  };
  const introSpecular = new Color().setScalar(OCEAN_SPECULAR);
  const highlight = new Vector3();

  const clouds = new Mesh(
    new SphereGeometry(radius * (1 + CLOUD_ALTITUDE), 64, 32),
    new MeshLambertMaterial({
      map: cloudTexture(palette.intro.cloud),
      transparent: true,
      depthWrite: false,
      opacity: CLOUD_OPACITY,
    }),
  );
  const shadow = new Sprite(
    new SpriteMaterial({
      map: shadowTexture(),
      color: new Color(palette.intro.shadow),
      transparent: true,
      depthWrite: false,
      opacity: SHADOW_OPACITY,
    }),
  );
  shadow.scale.set(radius * 1.7, radius * 0.34, 1);
  scene.add(clouds, shadow);

  function mix(t: number) {
    const k = Math.min(1, Math.max(0, t));
    oceanColor().lerpColors(color.introOcean, original.oceanColor, k);
    ocean.specular.lerpColors(introSpecular, original.specular, k);
    ocean.shininess = OCEAN_SHININESS + (original.shininess - OCEAN_SHININESS) * k;
    cap.color.lerpColors(color.introLand, color.realLand, k);
    side.color.lerpColors(color.introCoast, color.realCoast, k);
    clouds.material.opacity = CLOUD_OPACITY * (1 - k);
    // The shadow is pinned to the intro camera, so it leaves early, before the pull-back shows that.
    shadow.material.opacity = SHADOW_OPACITY * Math.max(0, 1 - 2 * k);
    for (const saved of original.lights) {
      const directional = saved.light instanceof DirectionalLight;
      // Intro: softer fill, stronger key light from the upper left for the glossy spot.
      const introIntensity = saved.intensity * (directional ? 1.6 : 0.8);
      saved.light.intensity = introIntensity + (saved.intensity - introIntensity) * k;
      if (directional) saved.light.position.lerpVectors(highlight, saved.position, k);
    }
  }

  return {
    aim(camera) {
      const { back, up, right } = viewBasis([camera.x, camera.y, camera.z]);
      const v = (a: number[], s: number) => new Vector3(a[0], a[1], a[2]).multiplyScalar(s);
      highlight.copy(v(back, 0.8).add(v(up, 1)).add(v(right, -0.9)).normalize());
      shadow.position.copy(v(up, -radius * 1.06));
    },
    mix,
    drift(dtMs) {
      clouds.rotation.y += (dtMs / 1000) * ((Math.PI * 2) / CLOUD_TURN_S);
    },
    dispose() {
      mix(1);
      for (const saved of original.lights) {
        saved.light.intensity = saved.intensity;
        saved.light.position.copy(saved.position);
      }
      // A texture already back on (a cached one lands while the clouds are still up): show its own
      // colors with white. Not null like globe.gl does: three.js then keeps the last color it drew,
      // the intro blend, and tints the whole map. Otherwise the plain real ocean shows until the
      // texture lands; globe.gl's null then comes with a fresh shader, so it starts untinted.
      if (ocean.map) {
        oceanColor().set(0xffffff);
        if (selfLight.on) {
          ocean.emissiveMap = ocean.map;
          ocean.emissive.copy(selfLight.color);
          ocean.emissiveIntensity = selfLight.intensity;
        }
      } else oceanColor().copy(original.oceanColor);
      ocean.needsUpdate = true;
      ocean.specular.copy(original.specular);
      ocean.shininess = original.shininess;
      scene.remove(clouds, shadow);
      clouds.geometry.dispose();
      clouds.material.map?.dispose();
      clouds.material.dispose();
      shadow.material.map?.dispose();
      shadow.material.dispose();
    },
  };
}
