// Where the project card sits next to its pin. Pure, so the card only measures and applies.

export type Placement = "above" | "below" | "left" | "right";

type Size = { width: number; height: number };

export type CalloutInput = {
  /** The pin's center, relative to the area the card lives in. */
  anchor: { x: number; y: number };
  card: Size;
  area: Size;
  /** Space the card must leave free: the header on top, the wallet and tabs at the bottom. */
  insets: { top: number; bottom: number };
  /** Tried in order; the first that fits wins, else the first is used, clamped into the area. */
  placements: readonly Placement[];
  /** Distance between the pin and the card. */
  gap: number;
  /** Minimum distance to the area's sides. */
  margin: number;
};

export type CalloutPosition = {
  left: number;
  top: number;
  placement: Placement;
  /** Where along the card's facing edge the arrow points at the pin. */
  arrowOffset: number;
};

const ARROW_INSET = 20;

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), Math.max(min, max));

export function placeCallout({ anchor, card, area, insets, placements, gap, margin }: CalloutInput): CalloutPosition {
  const minLeft = margin;
  const maxLeft = area.width - margin - card.width;
  const minTop = insets.top;
  const maxTop = area.height - insets.bottom - card.height;

  const at = (placement: Placement) => {
    const vertical = placement === "above" || placement === "below";
    const rawLeft = placement === "left" ? anchor.x - gap - card.width : placement === "right" ? anchor.x + gap : anchor.x - card.width / 2;
    const rawTop = placement === "above" ? anchor.y - gap - card.height : placement === "below" ? anchor.y + gap : anchor.y - card.height / 2;
    // Along the facing edge the card may slide to stay inside; across it, it must fit as is.
    const fits = vertical ? rawTop >= minTop && rawTop <= maxTop : rawLeft >= minLeft && rawLeft <= maxLeft;
    const left = clamp(rawLeft, minLeft, maxLeft);
    const top = clamp(rawTop, minTop, maxTop);
    const arrowOffset = vertical
      ? clamp(anchor.x - left, ARROW_INSET, card.width - ARROW_INSET)
      : clamp(anchor.y - top, ARROW_INSET, card.height - ARROW_INSET);
    return { fits, position: { left, top, placement, arrowOffset } };
  };

  const options = placements.map(at);
  const chosen = options.find((o) => o.fits) ?? options[0];
  if (!chosen) throw new Error("placeCallout needs at least one placement");
  return chosen.position;
}
