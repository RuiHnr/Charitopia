"use client";

import { Check, ChevronDown, Globe, Search, Sparkles } from "lucide-react";
import { formatPct } from "@/lib/format";
import { targetKey } from "@/lib/allocation";
import { ORGANIZATION_DROP_ATTRIBUTE } from "@/lib/drop-target";
import type { OrganizationTile } from "@/lib/organization-row";
import { type Category } from "@/lib/types";
import { useEffect, useRef, useState } from "react";
import { BUILDINGS } from "./utopia-content";
import { OrganizationLogo } from "./OrganizationLogo";

// Full class names (not built from the category) so Tailwind sees them in the source.
const CATEGORY_RING: Record<Category, string> = {
  education: "ring-cat-education",
  environment: "ring-cat-environment",
  animals: "ring-cat-animals",
  health: "ring-cat-health",
  community: "ring-cat-community",
  emergency: "ring-cat-emergency",
};

// The ring is never the only signal (DESIGN.md), so the tile also names the category. Short forms
// so they fit a w-28 tile; the full names are in GLOSSARY.md.
const CATEGORY_LABEL: Record<Category, string> = {
  education: "Education",
  environment: "Climate",
  animals: "Animals",
  health: "Health",
  community: "Community",
  emergency: "Emergency aid",
};

// Discrete Tailwind widths keep resize styling in the design scale (160–320px).
const PANEL_WIDTHS = ["w-40", "w-44", "w-48", "w-52", "w-56", "w-60", "w-64", "w-68", "w-72", "w-76", "w-80"] as const;
const MIN_WIDTH = 160;
const WIDTH_STEP = 16;

const tileClass =
  "flex h-32 w-full shrink-0 snap-start justify-center flex-col items-center gap-1 rounded-lg bg-surface px-3 py-1 text-center shadow-sm transition-transform duration-200 ease-out";

function Tile({ tile, allocated }: { tile: OrganizationTile; allocated: boolean }) {
  const categoryLabel = tile.category && CATEGORY_LABEL[tile.category];
  const category = categoryLabel ? `, mostly ${categoryLabel}` : "";
  return (
    <li
      // The coin finds this by attribute and sets data-active while it hovers (see CoinWallet).
      {...{ [ORGANIZATION_DROP_ATTRIBUTE]: tile.id }}
      aria-label={`${tile.name}${category}, ${formatPct(tile.adminSharePct)} admin share. Drop a coin here to give to the whole organization.`}
      title={`${tile.name}: drop a coin to give to the whole organization`}
      className={[
        tileClass,
        "data-active:scale-105 data-active:ring-2 data-active:ring-accent",
        allocated ? "ring-2 ring-accent" : "",
      ].join(" ")}
    >
      <button type="button" aria-label={`Open ${tile.name}`} className="flex w-full flex-col items-center gap-1 rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
        <span
          aria-hidden
          className={[
            "flex size-10 items-center justify-center rounded-md bg-surface font-semibold text-fg",
            tile.category ? `ring-2 ${CATEGORY_RING[tile.category]}` : "",
          ].join(" ")}
        >
          <OrganizationLogo logo={tile.logo} initials={tile.initials} />
        </span>
        <span className="line-clamp-2 text-sm font-semibold text-fg">{tile.name}</span>
        <span className="text-xs text-fg-muted tabular-nums">
          {categoryLabel && `${categoryLabel} · `}
          {formatPct(tile.adminSharePct)} admin
        </span>
      </button>
    </li>
  );
}

type OrganizationRowProps = {
  tiles: OrganizationTile[];
  selectedTypes: Category[];
  recommendationOn: boolean;
  onFilterChange: (mode: "all" | "recommended" | "categories", categories: Category[]) => void;
  /** `targetKey`s with coins in the allocation; those organizations' tiles keep the gold ring until sent. */
  allocatedKeys: ReadonlySet<string>;
  /** Opens organization search. */
  onShowAll?: () => void;
};

/** The Organization row (GLOSSARY): drop a coin on a tile to give to the whole organization. */
export function OrganizationRow({ tiles, selectedTypes, recommendationOn, onFilterChange, allocatedKeys, onShowAll }: OrganizationRowProps) {
  const [open, setOpen] = useState(false);
  const [widthIndex, setWidthIndex] = useState(2);
  const [maxIndex, setMaxIndex] = useState(PANEL_WIDTHS.length - 1);
  const drag = useRef<{ x: number; index: number } | null>(null);
  useEffect(() => {
    function fitViewport() {
      const max = Math.max(0, Math.min(PANEL_WIDTHS.length - 1, Math.floor((window.innerWidth - 32 - MIN_WIDTH) / WIDTH_STEP)));
      setMaxIndex(max);
      setWidthIndex((index) => Math.min(index, max));
    }
    fitViewport();
    window.addEventListener("resize", fitViewport);
    return () => window.removeEventListener("resize", fitViewport);
  }, []);
  function resize(index: number) {
    setWidthIndex(Math.max(0, Math.min(maxIndex, index)));
  }
  const root = useRef<HTMLElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    function dismiss(event: PointerEvent) {
      if (event.target instanceof Node && !root.current?.contains(event.target)) setOpen(false);
    }
    document.addEventListener("pointerdown", dismiss);
    return () => document.removeEventListener("pointerdown", dismiss);
  }, [open]);
  const label = recommendationOn ? "Recommended" : selectedTypes.length ? selectedTypes.map((category) => CATEGORY_LABEL[category]).join(", ") : "All";
  function toggleCategory(category: Category) {
    const next = selectedTypes.includes(category) ? selectedTypes.filter((value) => value !== category) : [...selectedTypes, category];
    onFilterChange(next.length ? "categories" : "all", next);
  }
  return (
    <section
      ref={root}
      id="organization-panel"
      aria-label="Organizations"
      onKeyDown={(event) => {
        if (event.key === "Escape") { setOpen(false); trigger.current?.focus(); }
      }}
      onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false); }}
      className={`relative flex max-h-full min-h-0 flex-col rounded-xl border border-glass-border bg-glass p-2 shadow-md backdrop-blur-xl ${PANEL_WIDTHS[widthIndex]}`}
    >
      <div
        role="separator"
        tabIndex={0}
        aria-label="Resize organization panel"
        aria-orientation="vertical"
        aria-valuemin={MIN_WIDTH}
        aria-valuemax={MIN_WIDTH + maxIndex * WIDTH_STEP}
        aria-valuenow={MIN_WIDTH + widthIndex * WIDTH_STEP}
        title="Drag to resize, or use Left and Right arrow keys"
        onPointerDown={(event) => {
          if (event.button !== 0) return;
          event.currentTarget.setPointerCapture(event.pointerId);
          drag.current = { x: event.clientX, index: widthIndex };
        }}
        onPointerMove={(event) => {
          if (drag.current) resize(drag.current.index + Math.round((drag.current.x - event.clientX) / WIDTH_STEP));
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
          resize(event.key === "Home" ? 0 : event.key === "End" ? maxIndex : widthIndex + (event.key === "ArrowLeft" ? 1 : -1));
        }}
        className="group absolute -left-3 top-1/2 z-10 flex h-12 w-6 -translate-y-1/2 touch-none cursor-ew-resize items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <span aria-hidden className="h-6 w-1 rounded-full bg-fg-subtle opacity-50 transition-colors group-hover:bg-primary group-hover:opacity-100 group-focus-visible:bg-primary group-focus-visible:opacity-100" />
      </div>
      <button
        ref={trigger}
        type="button"
        aria-label={`Charity filter: ${label}`}
        aria-expanded={open}
        aria-controls="organization-filters"
        onClick={() => setOpen(!open)}
        className="mb-2 flex min-h-11 shrink-0 items-center gap-2 rounded-lg bg-surface px-3 py-2 text-sm font-medium text-fg shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <span className="min-w-0 flex-1 text-left">{label}</span>
        <ChevronDown aria-hidden className="size-4 shrink-0 text-primary" />
      </button>
      {open && (
        <div id="organization-filters" role="group" aria-label="Charity filters" className="absolute right-0 top-14 z-20 flex max-h-80 w-64 flex-col gap-1 overflow-y-auto rounded-xl bg-surface p-2 shadow-lg">
          {[{mode: "all" as const, label: "All", icon: Globe}, {mode: "recommended" as const, label: "Recommended", icon: Sparkles}].map(({mode, label: option, icon: Icon}) => {
            const selected = mode === "recommended" ? recommendationOn : !recommendationOn && selectedTypes.length === 0;
            return <button key={mode} type="button" aria-pressed={selected} onClick={() => { onFilterChange(mode, []); setOpen(false); trigger.current?.focus(); }} className="flex min-h-11 items-center gap-3 rounded-lg px-3 text-left text-sm text-fg hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
              <Icon aria-hidden className="size-5 text-primary" /><span className="flex-1">{option}</span>{selected && <Check aria-hidden className="size-4 text-primary" />}
            </button>;
          })}
          <p className="border-t border-border px-3 pt-2 text-xs text-fg-muted">Or choose multiple types</p>
          {BUILDINGS.map(({category, icon: Icon, iconClass}) => (
            <label key={category} className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg px-3 text-sm text-fg hover:bg-muted focus-within:ring-2 focus-within:ring-ring">
              <Icon aria-hidden className={`size-5 ${iconClass}`} />
              <span className="flex-1">{CATEGORY_LABEL[category]}</span>
              <input type="checkbox" checked={!recommendationOn && selectedTypes.includes(category)} onChange={() => toggleCategory(category)} className="size-4 accent-primary" />
            </label>
          ))}
        </div>
      )}
      {tiles.length === 0 && (
        <p role="status" className="p-3 text-sm text-fg-muted">No organizations match. Choose All to see more.</p>
      )}
      <ul className="flex min-h-0 flex-col items-center gap-2 overflow-y-auto p-1">
        {tiles.map((tile) => (
          <Tile key={tile.id} tile={tile} allocated={allocatedKeys.has(targetKey({ kind: "organization", id: tile.id }))} />
        ))}
        <li className="flex w-full shrink-0 snap-start">
          <button
            type="button"
            onClick={onShowAll}
            disabled={!onShowAll}
            title={onShowAll ? undefined : "Search is coming soon"}
            className={[
              tileClass,
              "justify-center font-semibold text-sm text-fg hover:shadow-md focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-bg disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:shadow-sm",
            ].join(" ")}
          >
            <Search className="size-5 text-primary" aria-hidden />
            All organizations
          </button>
        </li>
      </ul>
    </section>
  );
}
