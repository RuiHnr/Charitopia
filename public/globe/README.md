# Globe assets

Served locally so the globe works without a network.

- `earth.jpg`: the globe texture (4096x2048, equirectangular). Natural Earth II (public domain, by
  Tom Patterson) recolored by `pnpm globe:texture` (`scripts/recolor-globe-texture.ts`): tune the
  settings at the top of that script and rerun. If the file is missing, the globe falls back to a
  plain ocean sphere.
- `countries.geojson`: Natural Earth 1:110m admin-0 country shapes (public domain), taken from the
  react-globe.gl example datasets.
