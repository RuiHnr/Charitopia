// Recolors Natural Earth II into the globe texture (public/globe/earth.jpg).
// Tune the settings below, then run: pnpm globe:texture. The JPG is committed, because the build
// doesn't run this. Same settings and source give the same image.
//
// Source: Natural Earth II with shaded relief and water, 1:50m (public domain, by Tom Patterson),
// naturalearthdata.com/downloads/50m-raster-data/50m-natural-earth-2/, downscaled to 4096x2048.
import { writeFileSync } from "node:fs";
import { createCanvas, loadImage } from "@napi-rs/canvas";

// ===== Settings =====

/** Softens the source first: NE2 is more detailed than the globe needs. 0 = off. */
const SOURCE_BLUR_PX = 0.5;

/** Land saturation: 1 = as in NE2, higher = more colorful, lower = greyer. */
const LAND_SATURATION = 2;
/** Land brightness multiplier: 1 = as in NE2, lower = darker. */
const LAND_BRIGHTNESS = 1.7;
/** Land highlights above this channel value (0-255) get compressed, so deserts don't blow out. */
const HIGHLIGHT_KNEE = 50;
/** How much of the brightness above the knee is kept: 1 = all, 0 = clipped flat at the knee. */
const HIGHLIGHT_KEEP = 0.45;

/** Ocean ramp from deep sea through open ocean to the shallow shelf along the coasts. */
const OCEAN_DEEP = "#19468f";
const OCEAN = "#1c4e9e";
const OCEAN_SHALLOW = "#356fcd";
/** NE2 water brightness (0-255) that maps to the deep and the shallow end of the ramp. */
const SOURCE_DEEPEST = 100;
const SOURCE_SHALLOWEST = 180;
/** A pixel counts as water when its blue exceeds its red by more than this. */
const WATER_BLUENESS = 35;

const JPEG_QUALITY = 100;

// ===== Recolor =====

const SOURCE_FILE = "scripts/globe-texture/natural-earth-2.jpg";
const OUTPUT_FILE = "public/globe/earth.jpg";

type Rgb = [number, number, number];

const rgb = (hex: string): Rgb => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as Rgb;
const mix = (a: Rgb, b: Rgb, t: number): Rgb => [0, 1, 2].map((i) => a[i]! + (b[i]! - a[i]!) * t) as Rgb;
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

const deep = rgb(OCEAN_DEEP);
const ocean = rgb(OCEAN);
const shallow = rgb(OCEAN_SHALLOW);

function recolorWater(luminance: number): Rgb {
  const t = clamp01((luminance - SOURCE_DEEPEST) / (SOURCE_SHALLOWEST - SOURCE_DEEPEST));
  return t < 0.5 ? mix(deep, ocean, t * 2) : mix(ocean, shallow, (t - 0.5) * 2);
}

function recolorLand(pixel: Rgb, luminance: number): Rgb {
  return pixel.map((channel) => {
    const saturated = luminance + (channel - luminance) * LAND_SATURATION;
    const darkened = saturated * LAND_BRIGHTNESS;
    return darkened > HIGHLIGHT_KNEE ? HIGHLIGHT_KNEE + (darkened - HIGHLIGHT_KNEE) * HIGHLIGHT_KEEP : darkened;
  }) as Rgb;
}

const source = await loadImage(SOURCE_FILE);
const canvas = createCanvas(source.width, source.height);
const ctx = canvas.getContext("2d");
if (SOURCE_BLUR_PX > 0) ctx.filter = `blur(${SOURCE_BLUR_PX}px)`;
ctx.drawImage(source, 0, 0);
ctx.filter = "none";

const image = ctx.getImageData(0, 0, canvas.width, canvas.height);
const px = image.data;
for (let i = 0; i < px.length; i += 4) {
  const pixel: Rgb = [px[i]!, px[i + 1]!, px[i + 2]!];
  const [r, g, b] = pixel;
  const luminance = 0.3 * r + 0.59 * g + 0.11 * b;
  // NE2 water is clearly blue; land, ice and snow are not.
  const isWater = b - r > WATER_BLUENESS && b > g;
  const [nr, ng, nb] = isWater ? recolorWater(luminance) : recolorLand(pixel, luminance);
  px[i] = nr;
  px[i + 1] = ng;
  px[i + 2] = nb;
}
ctx.putImageData(image, 0, 0);

writeFileSync(OUTPUT_FILE, canvas.toBuffer("image/jpeg", JPEG_QUALITY));
console.info(`Wrote ${OUTPUT_FILE} (${canvas.width}x${canvas.height})`);
