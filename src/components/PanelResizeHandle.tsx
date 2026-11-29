"use client";

import { useRef } from "react";

/**
 * The grip on a floating panel's inner edge: drag it, or focus it and use the arrow keys, Home and
 * End. `edge` is the side it sits on; moving away from the panel widens it.
 */
export function PanelResizeHandle({
  edge,
  label,
  index,
  maxIndex,
  minPx,
  stepPx,
  onResize,
  className = "",
}: {
  edge: "left" | "right";
  label: string;
  index: number;
  maxIndex: number;
  minPx: number;
  stepPx: number;
  onResize: (index: number) => void;
  className?: string;
}) {
  const drag = useRef<{ x: number; index: number } | null>(null);
  // Left edge: dragging left widens. Right edge: dragging right widens.
  const outward = edge === "left" ? -1 : 1;
  const widenKey = edge === "left" ? "ArrowLeft" : "ArrowRight";
  return (
    <div
      role="separator"
      tabIndex={0}
      aria-label={label}
      aria-orientation="vertical"
      aria-valuemin={minPx}
      aria-valuemax={minPx + maxIndex * stepPx}
      aria-valuenow={minPx + index * stepPx}
      title="Drag to resize, or use Left and Right arrow keys"
      onPointerDown={(event) => {
        if (event.button !== 0) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        drag.current = { x: event.clientX, index };
      }}
      onPointerMove={(event) => {
        if (drag.current) onResize(drag.current.index + Math.round((outward * (event.clientX - drag.current.x)) / stepPx));
      }}
      onPointerUp={(event) => {
        drag.current = null;
        event.currentTarget.releasePointerCapture(event.pointerId);
      }}
      onPointerCancel={() => { drag.current = null; }}
      onLostPointerCapture={() => { drag.current = null; }}
      onKeyDown={(event) => {
        if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
        event.preventDefault();
        onResize(event.key === "Home" ? 0 : event.key === "End" ? maxIndex : index + (event.key === widenKey ? 1 : -1));
      }}
      className={`group absolute top-1/2 z-10 flex h-12 w-6 -translate-y-1/2 touch-none cursor-ew-resize items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${edge === "left" ? "-left-3" : "-right-3"} ${className}`}
    >
      <span aria-hidden className="h-6 w-1 rounded-full bg-fg-subtle opacity-50 transition-colors group-hover:bg-primary group-hover:opacity-100 group-focus-visible:bg-primary group-focus-visible:opacity-100" />
    </div>
  );
}
