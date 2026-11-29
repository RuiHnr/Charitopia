"use client";

import { useEffect, useState } from "react";

/**
 * Width of a resizable floating panel, as one of a fixed list of Tailwind width classes, so resizing
 * stays on the design scale. Class i is `minPx + i * stepPx` wide. The widest allowed shrinks to fit
 * the viewport (minus the 16px gutters on both sides); the chosen width comes back when it grows again.
 */
export function usePanelWidth({
  widths,
  minPx,
  stepPx,
  initialPx = minPx + (widths.length - 1) * stepPx,
}: {
  widths: readonly string[];
  minPx: number;
  stepPx: number;
  initialPx?: number;
}) {
  const last = widths.length - 1;
  const [chosen, setChosen] = useState(Math.round((initialPx - minPx) / stepPx));
  const [maxIndex, setMaxIndex] = useState(last);
  useEffect(() => {
    function fitViewport() {
      setMaxIndex(Math.max(0, Math.min(last, Math.floor((window.innerWidth - 32 - minPx) / stepPx))));
    }
    fitViewport();
    window.addEventListener("resize", fitViewport);
    return () => window.removeEventListener("resize", fitViewport);
  }, [last, minPx, stepPx]);

  const index = Math.max(0, Math.min(chosen, maxIndex));
  return {
    widthClass: widths[index] ?? "",
    /** Spread onto `PanelResizeHandle`. */
    handleProps: {
      index,
      maxIndex,
      minPx,
      stepPx,
      onResize: (next: number) => setChosen(Math.max(0, Math.min(maxIndex, next))),
    },
  };
}
