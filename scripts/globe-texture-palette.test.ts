import assert from "node:assert/strict";
import { test } from "node:test";
import { globePalette, mixHex } from "./globe-texture-palette.ts";

const css = `
:root {
  --sky-200: #BFE3F3;
  --leaf-300: #84C199;
}
:root {
  --globe-ocean:      var(--sky-200);
  --globe-ocean-deep: #AED8ED;
  --globe-land:       var(--leaf-300);
  --globe-coast:      #5e9e75;
  --globe-sand:       #E0D2A6;
  --globe-ice:        #F5F9FB;
}
`;

test("reads every globe token, following var() to the primitive", () => {
  assert.deepEqual(globePalette(css), {
    ocean: "#bfe3f3",
    oceanDeep: "#aed8ed",
    land: "#84c199",
    coast: "#5e9e75",
    sand: "#e0d2a6",
    ice: "#f5f9fb",
  });
});

test("names the token when one is missing", () => {
  assert.throws(() => globePalette(css.replace(/--globe-ice:.*\n/, "")), /--globe-ice/);
});

test("rejects a token that isn't a #rrggbb color", () => {
  assert.throws(() => globePalette(css.replace("#AED8ED", "rgb(1 2 3)")), /--globe-ocean-deep/);
});

test("mixes two colors per channel", () => {
  assert.equal(mixHex("#000000", "#ffffff", 0), "#000000");
  assert.equal(mixHex("#000000", "#ffffff", 1), "#ffffff");
  // Halfway between 0x00 and 0xff rounds to 0x80; 25% from #84c199 to white: 0x84->0xa3, 0xc1->0xd1, 0x99->0xb3.
  assert.equal(mixHex("#000000", "#ffffff", 0.5), "#808080");
  assert.equal(mixHex("#84c199", "#ffffff", 0.25), "#a3d1b3");
});
