"use client";

import { useEffect, useState } from "react";

/**
 * Width of a resizable floating panel, as one of a fixed list of Tailwind width classes, so resizing
 * stays on the design scale. Class i is `minPx + i * stepPx` wide. The widest allowed shrinks to fit
 * the viewport (minus the 16px gutters on both sides).
 */
export function usePanelWidth({
  widths,
  minPx,
  stepPx,
  initialIndex = widths.length - 1,
}: {
  widths: readonly string[];
  minPx: number;
  stepPx: number;
  initialIndex?: number;
}) {
  const last = widths.length - 1;
  const [index, setIndex] = useState(initialIndex);
  const [maxIndex, setMaxIndex] = useState(last);
  useEffect(() => {
    function fitViewport() {
      const max = Math.max(0, Math.min(last, Math.floor((window.innerWidth - 32 - minPx) / stepPx)));
      setMaxIndex(max);
      setIndex((current) => Math.min(current, max));
    }
    fitViewport();
    window.addEventListener("resize", fitViewport);
    return () => window.removeEventListener("resize", fitViewport);
  }, [last, minPx, stepPx]);

  return {
    widthClass: widths[index] ?? widths[last] ?? "",
    index,
    maxIndex,
    resize: (next: number) => setIndex(Math.max(0, Math.min(maxIndex, next))),
  };
}
