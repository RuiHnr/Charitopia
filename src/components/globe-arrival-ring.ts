// The river's arrival at its final destination: it forks where it meets the marker's rim and both
// arms flow around it until they meet on the far side, in the river's own look (glow, dark edge,
// 3 px gold, white core). Then one bright blink. The ring stays as long as the river does.
// Plain SVG in globe.gl's HTML layer, so it hugs the marker exactly at any zoom.

const SVG = "http://www.w3.org/2000/svg";
/** Room around the ring for its glow and the blink's swell. */
const MARGIN = 16;
/** Before the marker's size is known (the ring is only shown once the river arrives). */
const DEFAULT_RADIUS = 18;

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
  /**
   * Where the river comes from, as a screen angle (radians, y pointing down): the fork starts there.
   * `radiusPx` puts the ring just outside the marker it arrives at (markers differ in size).
   */
  setEntry(angle: number, radiusPx: number): void;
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

export function createArrivalRing(): ArrivalRing {
  const wrapper = document.createElement("div");
  // Hidden until the river arrives (and for good with reduced motion, where no river comes).
  wrapper.className = "pointer-events-none hidden";
  const svg = el("svg", { "aria-hidden": "true" });
  svg.classList.add("overflow-visible");

  const id = `arrival-glow-${++filterSeq}`;
  const defs = el("defs", {});
  const filter = el("filter", { id, x: "-50%", y: "-50%", width: "200%", height: "200%" });
  filter.append(el("feGaussianBlur", { stdDeviation: 2.5 }));
  defs.append(filter);
  svg.append(defs);

  // The blink: a soft white-gold flare that swells once and fades.
  const flare = el("circle", { opacity: 0, filter: `url(#${id})` });
  flare.classList.add("fill-flow-core");
  svg.append(flare);

  const arms: SVGPathElement[] = [];
  for (const layer of LAYERS) {
    for (let arm = 0; arm < 2; arm++) {
      const path = el("path", {
        "stroke-width": layer.width,
        "stroke-linecap": "round",
        ...(layer.glow ? { filter: `url(#${id})` } : {}),
      });
      path.setAttribute("class", layer.className);
      svg.append(path);
      arms.push(path);
    }
  }
  wrapper.append(svg);

  let radius = DEFAULT_RADIUS;
  let half = Math.PI * radius; // each arm runs half way round
  let progress = 0;

  const center = () => radius + MARGIN;
  const applyProgress = () => {
    const offset = half * (1 - Math.min(1, Math.max(0, progress)));
    for (const path of arms) path.setAttribute("stroke-dashoffset", String(offset));
  };

  return {
    element: wrapper,
    setEntry(angle, radiusPx) {
      wrapper.classList.remove("hidden");
      radius = radiusPx;
      half = Math.PI * radius;
      const size = 2 * center();
      svg.setAttribute("width", String(size));
      svg.setAttribute("height", String(size));
      svg.setAttribute("viewBox", `0 0 ${size} ${size}`);
      const c = center();
      flare.setAttribute("cx", String(c));
      flare.setAttribute("cy", String(c));
      flare.setAttribute("r", String(radius));
      const ex = c + radius * Math.cos(angle);
      const ey = c + radius * Math.sin(angle);
      const ox = c - radius * Math.cos(angle);
      const oy = c - radius * Math.sin(angle);
      // Even paths run one way round, odd paths the other: the river forks at its entry point.
      arms.forEach((path, i) => {
        path.setAttribute("d", `M ${ex} ${ey} A ${radius} ${radius} 0 0 ${i % 2} ${ox} ${oy}`);
        path.setAttribute("stroke-dasharray", String(half));
      });
      applyProgress();
    },
    setProgress(next) {
      progress = next;
      applyProgress();
    },
    setBlink(t) {
      const k = Math.min(1, Math.max(0, t));
      // Up fast, down soft: one bright pulse, no repetition. It swells with the marker's size.
      const strength = k <= 0 || k >= 1 ? 0 : Math.sin(Math.PI * Math.sqrt(k));
      flare.setAttribute("opacity", String(0.95 * strength));
      flare.setAttribute("r", String(radius * (1 + 0.6 * strength)));
    },
  };
}
