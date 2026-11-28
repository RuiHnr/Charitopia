# Globe assets

Served locally so the globe works without a network.

- `earth.jpg`: the globe texture (4096x2048, equirectangular). Painted by `pnpm globe:texture`
  (`scripts/generate-globe-texture.ts`) from the `--globe-*` tokens in `src/styles/tokens.css` and
  `countries.geojson`. Rerun it after changing either; the output is deterministic. If the file is
  missing, the globe falls back to a plain ocean sphere.
- `countries.geojson`: country shapes, the texture script's input. Natural Earth 1:110m admin-0
  countries (public domain), taken from the react-globe.gl example datasets.
