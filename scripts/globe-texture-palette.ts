/** The globe colors the texture script paints with, read from tokens.css so the two can't drift. */
export type GlobePalette = {
  ocean: string;
  oceanDeep: string;
  land: string;
  coast: string;
  sand: string;
  ice: string;
};

const TOKENS: Record<keyof GlobePalette, string> = {
  ocean: "--globe-ocean",
  oceanDeep: "--globe-ocean-deep",
  land: "--globe-land",
  coast: "--globe-coast",
  sand: "--globe-sand",
  ice: "--globe-ice",
};

/** Resolves each globe token to a lowercase #rrggbb, following var() references. */
export function globePalette(css: string): GlobePalette {
  const declarations = new Map<string, string>();
  for (const [, name = "", value = ""] of css.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) {
    declarations.set(name, value.trim());
  }

  const resolve = (name: string): string => {
    const value = declarations.get(name);
    if (value === undefined) throw new Error(`tokens.css has no ${name}`);
    const ref = /^var\((--[\w-]+)\)$/.exec(value);
    return ref?.[1] ? resolve(ref[1]) : value.toLowerCase();
  };

  const entries = Object.entries(TOKENS).map(([key, name]) => {
    const color = resolve(name);
    // The painter mixes channels itself, so anything but plain hex would paint garbage.
    if (!/^#[0-9a-f]{6}$/.test(color)) throw new Error(`${name} must be a #rrggbb color, got ${color}`);
    return [key, color];
  });
  return Object.fromEntries(entries) as GlobePalette;
}

/** Linear mix of two #rrggbb colors: t = 0 gives `from`, t = 1 gives `to`. */
export function mixHex(from: string, to: string, t: number): string {
  const channels = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const a = channels(from);
  const b = channels(to);
  return `#${a.map((v, i) => Math.round(v + ((b[i] ?? v) - v) * t).toString(16).padStart(2, "0")).join("")}`;
}
