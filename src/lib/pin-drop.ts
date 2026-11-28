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

/** A project's pin element on the globe, if it is rendered. */
export function findPin(projectId: string): HTMLElement | null {
  return document.querySelector<HTMLElement>(`[${PIN_DROP_ATTRIBUTE}="${CSS.escape(projectId)}"]`);
}
