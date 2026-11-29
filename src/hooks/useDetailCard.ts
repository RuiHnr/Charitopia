"use client";

import { useEffect, type RefObject } from "react";
import { placeCallout, type Placement } from "@/lib/callout";
import type { DonationTarget } from "@/lib/allocation";
import { findDetailMarker } from "@/lib/drop-target";

/** Below this width the card sits above the pin in its compact form (DESIGN: Phone < 640 px). */
const PHONE_MAX_WIDTH = 640;
const DESKTOP_PLACEMENTS: Placement[] = ["right", "left", "above", "below"];
const PHONE_PLACEMENTS: Placement[] = ["above", "below"];
/** The header row: top-4 plus the 44 px round buttons, plus breathing room. */
const HEADER_INSET = 76;
const GAP = 16;
const MARGIN = 16;
const ARROW_HALF = 6;

/**
 * Glues the card to its pin every frame. globe.gl moves pins with the camera (drag, zoom, fly-to)
 * and hides the ones on the far side; reading the pin's own element follows all of that for free.
 * Position is written straight to the DOM: it changes every frame, and React state would re-render
 * the card 60 times a second. Inline styles are the only way to apply a per-frame pixel position.
 */
export function usePinAnchor(
  target: DonationTarget,
  positionerRef: RefObject<HTMLDivElement | null>,
  arrowRef: RefObject<HTMLDivElement | null>,
  avoidRef: RefObject<HTMLElement | null>,
  sideAvoidRef?: RefObject<HTMLElement | null>,
) {
  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = requestAnimationFrame(update);
      const positioner = positionerRef.current;
      const arrow = arrowRef.current;
      const parent = positioner?.offsetParent;
      if (!positioner || !arrow || !parent) return;

      const pin = findDetailMarker({ kind: target.kind, id: target.id });
      const visible = pin?.checkVisibility() ?? false;
      positioner.toggleAttribute("data-hidden", !visible);
      if (!pin || !visible) return;

      const area = parent.getBoundingClientRect();
      const pinRect = pin.getBoundingClientRect();
      const avoid = avoidRef.current?.getBoundingClientRect();
      const anchor = { x: pinRect.left + pinRect.width / 2 - area.left, y: pinRect.top + pinRect.height / 2 - area.top };

      const phone = area.width < PHONE_MAX_WIDTH;
      // The wallet: a sheet at the bottom on phones, a full-height column on the left on desktop.
      const hasWallet = avoid !== undefined && avoid.height > 0;
      const bottomInset = phone && hasWallet ? area.bottom - avoid.top + GAP : MARGIN;
      const leftInset = !phone && hasWallet ? avoid.right - area.left + GAP : 0;
      // Phone wallets cover the globe's center. Keep details in the free space above them,
      // with the arrow pointing toward the covered marker; desktop cards follow exposed pins.
      const pinInView =
        anchor.y >= HEADER_INSET && anchor.y <= area.height - (phone ? MARGIN : bottomInset) && anchor.x >= leftInset;
      positioner.toggleAttribute("data-hidden", !pinInView);
      if (!pinInView) return;

      if (phone) anchor.y = Math.min(anchor.y, area.height - bottomInset);

      // Never taller than the free space, so it can't cover the bottom UI or its own pin; it scrolls instead.
      // Phone stacks the card above or below the pin, so only the bigger of those two gaps counts.
      const freeHeight = phone
        ? Math.max(anchor.y - GAP - HEADER_INSET, area.height - bottomInset - anchor.y - GAP)
        : area.height - HEADER_INSET - bottomInset;
      const card = positioner.firstElementChild?.querySelector<HTMLElement>("[role=dialog]");
      if (card) card.style.maxHeight = `${Math.max(0, Math.floor(freeHeight))}px`;

      const rail = sideAvoidRef?.current?.getBoundingClientRect();
      const availableWidth = !phone && rail && rail.width > 0 ? rail.left - area.left - GAP : area.width;
      // Placed in the free strip between the wallet column and the browse panel, then shifted back.
      const placed = placeCallout({
        anchor: { x: anchor.x - leftInset, y: anchor.y },
        card: { width: positioner.offsetWidth, height: positioner.offsetHeight },
        area: { width: availableWidth - leftInset, height: area.height },
        insets: { top: HEADER_INSET, bottom: bottomInset },
        placements: phone ? PHONE_PLACEMENTS : DESKTOP_PLACEMENTS,
        gap: GAP,
        margin: MARGIN,
      });
      const { top, placement, arrowOffset } = placed;
      const left = placed.left + leftInset;

      positioner.style.transform = `translate3d(${Math.round(left)}px, ${Math.round(top)}px, 0)`;
      // The arrow sits on the edge facing the pin.
      const vertical = placement === "above" || placement === "below";
      const along = `${arrowOffset - ARROW_HALF}px`;
      const edge = `${-ARROW_HALF}px`;
      arrow.style.left = vertical ? along : placement === "right" ? edge : "";
      arrow.style.right = placement === "left" ? edge : "";
      arrow.style.top = vertical ? (placement === "below" ? edge : "") : along;
      arrow.style.bottom = placement === "above" ? edge : "";
    };
    update();
    return () => cancelAnimationFrame(frame);
  }, [target.id, target.kind, positionerRef, arrowRef, avoidRef, sideAvoidRef]);
}

/** Escape closes; focus moves into the card on open and back to where it came from on close. */
export function useCardFocus(target: DonationTarget, cardRef: RefObject<HTMLElement | null>, onClose: () => void) {
  useEffect(() => {
    const previous = document.activeElement;
    const card = cardRef.current;
    card?.focus({ preventScroll: true });
    return () => {
      // Hand focus back only if it is still ours: switching pins already focused the next card.
      const active = document.activeElement;
      if (active && active !== document.body && !card?.contains(active)) return;
      // The pin's element is rebuilt when the allocation changes, so the one that had focus may be gone.
      const focusTarget = previous instanceof HTMLElement && previous.isConnected && previous !== document.body ? previous : findDetailMarker({ kind: target.kind, id: target.id });
      focusTarget?.focus({ preventScroll: true });
    };
  }, [target.id, target.kind, cardRef]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      // Search and the review dialog handle their own Escape first.
      if (e.key !== "Escape" || e.defaultPrevented || document.querySelector("dialog[open]")) return;
      onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [onClose]);
}
