// Shared by the globe (which marks pins) and the coins (which find them). Kept out of Globe.tsx so
// importing it doesn't pull react-globe.gl out of its lazy, browser-only chunk.

/** Attribute on a pin's element holding its project ID. */
export const PIN_DROP_ATTRIBUTE = "data-project-id";

/** The project pin under a viewport point, if any. Pins on the far side are hidden, so never match. */
export function pinAt(clientX: number, clientY: number): HTMLElement | null {
  for (const el of document.elementsFromPoint(clientX, clientY)) {
    const pin = el.closest(`[${PIN_DROP_ATTRIBUTE}]`);
    if (pin instanceof HTMLElement) return pin;
  }
  return null;
}
