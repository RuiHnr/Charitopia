// Shared by the globe and side panel (which mark drop targets) and the coins (which find them).
// Kept out of Globe.tsx so importing it doesn't pull react-globe.gl out of its lazy, browser-only chunk.
import type { DonationTarget } from "./allocation.ts";

/** On a project pin's element, project tile or project card: its project ID. */
export const PROJECT_DROP_ATTRIBUTE = "data-project-id";
/** On a headquarters marker, organization tile or organization card: the organization ID (an organization donation). */
export const ORGANIZATION_DROP_ATTRIBUTE = "data-organization-id";

/** The drop target under a viewport point, if any. Markers on the far side are hidden, so never match. */
export function dropTargetAt(clientX: number, clientY: number): { element: HTMLElement; target: DonationTarget } | null {
  const selector = `[${PROJECT_DROP_ATTRIBUTE}], [${ORGANIZATION_DROP_ATTRIBUTE}]`;
  for (const el of document.elementsFromPoint(clientX, clientY)) {
    const element = el.closest(selector);
    if (!(element instanceof HTMLElement)) continue;
    const projectId = element.getAttribute(PROJECT_DROP_ATTRIBUTE);
    const organizationId = element.getAttribute(ORGANIZATION_DROP_ATTRIBUTE);
    const target: DonationTarget | null = projectId
      ? { kind: "project", id: projectId }
      : organizationId
        ? { kind: "organization", id: organizationId }
        : null;
    return target && { element, target };
  }
  return null;
}

/**
 * On the project and organization cards. They are coin drop targets too, but a click inside one must
 * not pick its target again: the globe's click delegation skips them (the close button would reopen it).
 */
export const DETAIL_CARD_ATTRIBUTE = "data-detail-card";

/** Only on globe pins: project tiles in the side panel carry the same drop attribute. */
export const PIN_ATTRIBUTE = "data-pin-id";

/** A project's pin element on the globe, if it is rendered. */
export function findPin(projectId: string): HTMLElement | null {
  return document.querySelector<HTMLElement>(`[${PIN_ATTRIBUTE}="${CSS.escape(projectId)}"]`);
}

/** Pin and HQ lookups exclude the side panel's tiles, which carry the same donation target IDs. */
export function findDetailMarker(target: DonationTarget): HTMLElement | null {
  return target.kind === "project" ? findPin(target.id)
    : document.querySelector<HTMLElement>(`[data-hq-id="${CSS.escape(target.id)}"]`);
}
