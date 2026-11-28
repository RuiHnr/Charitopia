// Paints the globe texture (public/globe/earth.jpg) from the country shapes and the globe tokens.
// Run once after changing a --globe-* token or the shapes: pnpm globe:texture. The JPG is committed,
// because WebGL can't read CSS variables and the build doesn't run this.
import { readFileSync, writeFileSync } from "node:fs";
import { createCanvas, type Canvas, type SKRSContext2D } from "@napi-rs/canvas";
import { geoArea, geoEquirectangular, geoPath, type ExtendedFeatureCollection } from "d3-geo";
import { z } from "zod";
import { globePalette, mixHex } from "./globe-texture-palette.ts";

const TOKENS_FILE = "src/styles/tokens.css";
const SHAPES_FILE = "public/globe/countries.geojson";
const OUTPUT_FILE = "public/globe/earth.jpg";
// 4096 wide is the largest texture every mobile GPU takes; equirectangular means exactly 2:1.
const W = 4096;
const H = W / 2;
const JPEG_QUALITY = 85;

const tokens = globePalette(readFileSync(TOKENS_FILE, "utf8"));
const WHITE = "#ffffff";
const C = {
  ...tokens,
  shallow: mixHex(tokens.ocean, WHITE, 0.45),
  landLight: mixHex(tokens.land, WHITE, 0.3),
  landDark: mixHex(tokens.land, tokens.coast, 0.4),
  sandLight: mixHex(tokens.sand, WHITE, 0.3),
  tundra: mixHex(tokens.land, tokens.ice, 0.45),
};

// Only polygons: the script rewinds their rings below, so the coordinates are validated too.
const ring = z.array(z.array(z.number()).min(2));
const shapesSchema = z.object({
  type: z.literal("FeatureCollection"),
  features: z.array(
    z.object({
      type: z.literal("Feature"),
      properties: z.record(z.unknown()).nullable(),
      geometry: z.discriminatedUnion("type", [
        z.object({ type: z.literal("Polygon"), coordinates: z.array(ring) }),
        z.object({ type: z.literal("MultiPolygon"), coordinates: z.array(z.array(ring)) }),
      ]),
    }),
  ),
});
const shapes: ExtendedFeatureCollection = shapesSchema.parse(JSON.parse(readFileSync(SHAPES_FILE, "utf8")));

// d3-geo is spherical and wants clockwise outer rings; a ring wound the other way would cover the
// rest of the sphere instead of the country, so flip those.
for (const feature of shapes.features) {
  if (geoArea(feature) <= 2 * Math.PI) continue;
  const geometry = feature.geometry;
  const polygons =
    geometry?.type === "Polygon" ? [geometry.coordinates] : geometry?.type === "MultiPolygon" ? geometry.coordinates : [];
  for (const polygon of polygons) for (const ring of polygon) ring.reverse();
}

// Seeded, so rerunning the script gives the same image and the diff stays reviewable.
let seed = 7;
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

const canvas = createCanvas(W, H);
const ctx = canvas.getContext("2d");
const path = geoPath(geoEquirectangular().scale(W / (2 * Math.PI)).translate([W / 2, H / 2]), ctx);
const lngToX = (lng: number) => ((lng + 180) / 360) * W;
const latToY = (lat: number) => ((90 - lat) / 180) * H;
const transparent = (hex: string) => `${hex}00`;

function traceLand(): void {
  ctx.beginPath();
  for (const feature of shapes.features) path(feature);
}

/** Strokes every coastline (and, inside the land, every border: only call it before the land fill). */
function strokeCoasts(color: string, width: number, alpha: number, blur: number): void {
  ctx.save();
  ctx.filter = `blur(${blur}px)`;
  ctx.strokeStyle = color;
  ctx.globalAlpha = alpha;
  ctx.lineWidth = width;
  ctx.lineJoin = "round";
  traceLand();
  ctx.stroke();
  ctx.restore();
}

/** Smooth value noise: random pixels on a tiny canvas, scaled up and blurred over the whole map. */
function paintNoise(cells: number, colorA: string, colorB: string, alpha: number): void {
  const rows = Math.max(2, Math.round(cells / 2));
  const noise: Canvas = createCanvas(cells, rows);
  const n: SKRSContext2D = noise.getContext("2d");
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < cells; x++) {
      n.fillStyle = rand() < 0.5 ? colorA : colorB;
      n.globalAlpha = rand();
      n.fillRect(x, y, 1, 1);
    }
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.filter = `blur(${Math.round(W / cells / 3)}px)`;
  ctx.drawImage(noise, 0, 0, W, H);
  ctx.restore();
}

/** A soft elliptical patch of color centered on a place, sized in degrees. */
function paintPatch(lng: number, lat: number, radiusLng: number, radiusLat: number, alpha: number, color: string): void {
  ctx.save();
  ctx.translate(lngToX(lng), latToY(lat));
  ctx.scale((radiusLng / 360) * W, (radiusLat / 180) * H);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  g.addColorStop(0, color);
  g.addColorStop(0.25, color);
  g.addColorStop(1, transparent(color));
  ctx.globalAlpha = alpha;
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, 1, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

type Patch = [lng: number, lat: number, radiusLng: number, radiusLat: number, alpha: number];

// Hand-placed so the map reads as Earth without satellite detail.
const RAINFOREST: Patch[] = [[-62, -5, 18, 10, 0.8], [20, 0, 12, 7, 0.7], [110, 2, 18, 8, 0.6]];
const TUNDRA: Patch[] = [[-100, 64, 45, 8, 0.6], [90, 66, 70, 8, 0.6], [10, 68, 15, 5, 0.4]];
const DESERTS: Patch[] = [
  [12, 23, 34, 11, 1], [28, 21, 12, 8, 1], [-8, 21, 12, 8, 1], [15, 30, 18, 4, 0.6], // Sahara
  [47, 23, 14, 10, 1], [40, 30, 8, 5, 0.6], // Arabia
  [58, 32, 8, 5, 0.7], [65, 40, 12, 5, 0.6], // Iran, Central Asia
  [100, 42, 18, 5, 0.75], [85, 40, 8, 3, 0.7], // Gobi, Taklamakan
  [72, 27, 5, 3, 0.6], // Thar
  [132, -25, 18, 10, 1], [121, -25, 8, 8, 0.9], // Australia
  [20, -24, 6, 6, 0.7], [15, -22, 3, 6, 0.7], // Kalahari, Namib
  [-112, 33, 9, 6, 0.75], [-105, 38, 5, 6, 0.4], // US Southwest, Great Plains
  [-69, -23, 3, 8, 0.8], [-68, -44, 5, 7, 0.55], // Atacama, Patagonia
];

// 1. Ocean: a little deeper across the tropics, paler toward the poles, with soft painterly variation.
const ocean = ctx.createLinearGradient(0, 0, 0, H);
ocean.addColorStop(0, C.ocean);
ocean.addColorStop(0.3, C.oceanDeep);
ocean.addColorStop(0.7, C.oceanDeep);
ocean.addColorStop(1, C.ocean);
ctx.fillStyle = ocean;
ctx.fillRect(0, 0, W, H);
paintNoise(48, C.shallow, C.oceanDeep, 0.35);

// 2. Shallow water: wide blurred strokes along every coast.
strokeCoasts(C.shallow, W / 140, 0.5, W / 280);
strokeCoasts(C.shallow, W / 320, 0.7, W / 640);

// 3. Coastline, drawn before the land fill: only its outer half stays visible, so the borders
// between countries never show.
strokeCoasts(C.coast, W / 1024, 0.35, W / 4096);

// 4. Land and everything on it, clipped to the coastline.
ctx.save();
traceLand();
ctx.clip();
ctx.fillStyle = C.land;
ctx.fillRect(0, 0, W, H);
paintNoise(64, C.landLight, C.landDark, 0.55);
paintNoise(220, C.landLight, C.landDark, 0.25);
for (const p of RAINFOREST) paintPatch(...p, C.landDark);
for (const p of TUNDRA) paintPatch(...p, C.tundra);
for (const p of DESERTS) paintPatch(...p, C.sand);
paintNoise(140, C.sandLight, C.land, 0.12);

// 5. Ice: Antarctica fades to white below 58°S, and Greenland's interior is an ice sheet.
const ice = ctx.createLinearGradient(0, 0, 0, H);
ice.addColorStop(0, transparent(C.ice));
ice.addColorStop(latToY(-58) / H, transparent(C.ice));
ice.addColorStop(latToY(-64) / H, C.ice);
ice.addColorStop(1, C.ice);
ctx.fillStyle = ice;
ctx.fillRect(0, 0, W, H);
paintPatch(-41, 72, 26, 18, 1, C.ice);
ctx.restore();

writeFileSync(OUTPUT_FILE, canvas.toBuffer("image/jpeg", JPEG_QUALITY));
console.info(`Wrote ${OUTPUT_FILE} (${W}x${H})`);
