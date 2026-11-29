// The river's arrival at its final destination: it forks where it meets the marker's rim and both
// arms flow around it until they meet on the far side, in the river's own look (glow, dark edge,
// 3 px gold, white core). Then one bright blink. The ring stays as long as the river does.
// Plain SVG in globe.gl's HTML layer, so it hugs the pin's circle exactly at any zoom.

const SVG = "http://www.w3.org/2000/svg";
/** The default: just outside a headquarters marker or a pin's dot, so the ring runs along its rim. */
const DEFAULT_RADIUS = 11;

/**
 * Layers from back to front, like the river ribbon: glow, dark edge, gold line, white core. A bit
 * thinner than the river's nominal 3 px, because the ribbon's shader softens its edges and crisp SVG
 * strokes of the same number look heavier.
 */
const LAYERS = [
  { className: "fill-none stroke-flow-river opacity-60", width: 8, glow: true },
  { className: "fill-none stroke-flow-edge opacity-70", width: 3.6, glow: false },
  { className: "fill-none stroke-flow-river", width: 2.2, glow: false },
  { className: "fill-none stroke-flow-core opacity-70", width: 0.8, glow: false },
] as const;

let filterSeq = 0;

export type ArrivalRing = {
  element: HTMLElement;
  /** Where the river comes from, as a screen angle (radians, y pointing down): the fork starts there. */
  setEntry(angle: number): void;
  /** 0..1: how far the two arms have flowed around. */
  setProgress(progress: number): void;
  /** 0..1 through the one blink (0 and 1 = no flare). */
  setBlink(t: number): void;
};

function el<K extends keyof SVGElementTagNameMap>(name: K, attributes: Record<string, string | number>) {
  const node = document.createElementNS(SVG, name);
  for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, String(value));
  return node;
}

/** `radius`: the marker's rim in px, so the ring hugs a bigger marker (an aura pin) too. */
export function createArrivalRing(radius = DEFAULT_RADIUS): ArrivalRing {
  const RADIUS = radius;
  const HALF = Math.PI * RADIUS; // each arm runs half way round
  // Room for the ring, its glow and the blink's swell round the marker.
  const SIZE = Math.ceil(2 * RADIUS + 34);
  const CENTER = SIZE / 2;
  const wrapper = document.createElement("div");
  wrapper.className = "pointer-events-none";
  const svg = el("svg", { width: SIZE, height: SIZE, viewBox: `0 0 ${SIZE} ${SIZE}`, "aria-hidden": "true" });
  svg.classList.add("overflow-visible");

  const id = `arrival-glow-${++filterSeq}`;
  const defs = el("defs", {});
  const filter = el("filter", { id, x: "-50%", y: "-50%", width: "200%", height: "200%" });
  filter.append(el("feGaussianBlur", { stdDeviation: 2.5 }));
  defs.append(filter);
  svg.append(defs);

  // The blink: a soft white-gold flare that swells once and fades.
  const flare = el("circle", { cx: CENTER, cy: CENTER, r: RADIUS, opacity: 0, filter: `url(#${id})` });
  flare.classList.add("fill-flow-core");
  svg.append(flare);

  const arms: SVGPathElement[] = [];
  for (const layer of LAYERS) {
    for (let arm = 0; arm < 2; arm++) {
      const path = el("path", {
        "stroke-width": layer.width,
        "stroke-linecap": "round",
        "stroke-dasharray": HALF,
        "stroke-dashoffset": HALF,
        ...(layer.glow ? { filter: `url(#${id})` } : {}),
      });
      path.setAttribute("class", layer.className);
      svg.append(path);
      arms.push(path);
    }
  }
  wrapper.append(svg);

  return {
    element: wrapper,
    setEntry(angle) {
      const ex = CENTER + RADIUS * Math.cos(angle);
      const ey = CENTER + RADIUS * Math.sin(angle);
      const ox = CENTER - RADIUS * Math.cos(angle);
      const oy = CENTER - RADIUS * Math.sin(angle);
      // Even paths run one way round, odd paths the other: the river forks at its entry point.
      arms.forEach((path, i) =>
        path.setAttribute("d", `M ${ex} ${ey} A ${RADIUS} ${RADIUS} 0 0 ${i % 2} ${ox} ${oy}`),
      );
    },
    setProgress(progress) {
      const offset = HALF * (1 - Math.min(1, Math.max(0, progress)));
      for (const path of arms) path.setAttribute("stroke-dashoffset", String(offset));
    },
    setBlink(t) {
      const k = Math.min(1, Math.max(0, t));
      // Up fast, down soft: one bright pulse, no repetition.
      const strength = k <= 0 || k >= 1 ? 0 : Math.sin(Math.PI * Math.sqrt(k));
      flare.setAttribute("opacity", String(0.95 * strength));
      flare.setAttribute("r", String(RADIUS + 9 * strength));
    },
  };
}
