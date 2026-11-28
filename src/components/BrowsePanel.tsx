"use client";

import { ArrowDownAZ, Building2, Check, ChevronDown, CircleCheck, Globe, Hand, MapPin, Percent, Search, Sparkles } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { targetKey } from "@/lib/allocation";
import type { BrowseSort, BrowseView } from "@/lib/browse";
import { formatPct } from "@/lib/format";
import { ORGANIZATION_DROP_ATTRIBUTE, PROJECT_DROP_ATTRIBUTE } from "@/lib/drop-target";
import type { OrganizationTile } from "@/lib/organization-row";
import type { ProjectTile } from "@/lib/project-row";
import { type Category } from "@/lib/types";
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
// so they fit a narrow tile; the full names are in GLOSSARY.md.
const CATEGORY_LABEL: Record<Category, string> = {
  education: "Education",
  environment: "Climate",
  animals: "Animals",
  health: "Health",
  community: "Community",
  emergency: "Emergency aid",
};

const CATEGORY_ICON = new Map(BUILDINGS.map((b) => [b.category, b]));

const SORT_OPTIONS: { sort: BrowseSort; label: string; icon: typeof Hand }[] = [
  { sort: "recommended", label: "Your hands first", icon: Hand },
  { sort: "name", label: "Name A–Z", icon: ArrowDownAZ },
  { sort: "admin-share", label: "Lowest admin share", icon: Percent },
];

// Projects first: it is the default tab, the one the twist lands on.
const VIEWS: { view: BrowseView; label: string; icon: typeof Hand }[] = [
  { view: "projects", label: "Projects", icon: MapPin },
  { view: "organizations", label: "Organizations", icon: Building2 },
];

// Discrete Tailwind widths keep resize styling in the design scale (160–320px).
const PANEL_WIDTHS = ["w-40", "w-44", "w-48", "w-52", "w-56", "w-60", "w-64", "w-68", "w-72", "w-76", "w-80"] as const;
const MIN_WIDTH = 160;
const WIDTH_STEP = 16;

const tileClass =
  "flex h-32 w-full shrink-0 snap-start justify-center flex-col items-center gap-1 rounded-lg bg-surface px-3 py-1 text-center shadow-sm transition-transform duration-200 ease-out";
// The coin finds a tile by attribute and sets data-active while it hovers (see CoinWallet).
const dropTargetClass = "data-active:scale-105 data-active:ring-2 data-active:ring-accent";
const tileButtonClass =
  "flex w-full flex-col items-center gap-1 rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";

/** Selected (blue: what the donor is looking at) wins over allocated (gold: coins waiting), as on pins. */
function markClass(selected: boolean, allocated: boolean): string {
  return selected ? "ring-2 ring-primary" : allocated ? "ring-2 ring-accent" : "";
}

function OrganizationTileItem({ tile, allocated }: { tile: OrganizationTile; allocated: boolean }) {
  const categoryLabel = tile.category && CATEGORY_LABEL[tile.category];
  const category = categoryLabel ? `, mostly ${categoryLabel}` : "";
  return (
    <li
      {...{ [ORGANIZATION_DROP_ATTRIBUTE]: tile.id }}
      aria-label={`${tile.name}${category}, ${formatPct(tile.adminSharePct)} admin share. Drop a coin here to give to the whole organization.`}
      title={`${tile.name}: drop a coin to give to the whole organization`}
      className={[tileClass, dropTargetClass, markClass(false, allocated)].join(" ")}
    >
      <button type="button" aria-label={`Open ${tile.name}`} className={tileButtonClass}>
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

function ProjectTileItem({ tile, allocated, selected }: { tile: ProjectTile; allocated: boolean; selected: boolean }) {
  const ref = useRef<HTMLLIElement>(null);
  // Picked on the globe or in search: bring its tile into view so panel and globe agree.
  useEffect(() => {
    if (selected) ref.current?.scrollIntoView({ block: "nearest" });
  }, [selected]);
  const building = CATEGORY_ICON.get(tile.category);
  const Icon = building?.icon ?? MapPin;
  return (
    <li
      ref={ref}
      {...{ [PROJECT_DROP_ATTRIBUTE]: tile.id }}
      aria-label={`${tile.title} by ${tile.organizationName}, ${CATEGORY_LABEL[tile.category]}, ${tile.country}, ${formatPct(tile.adminSharePct)} admin share${tile.funded ? ", funded by you" : ""}. Drop a coin here to give to this project.`}
      title={`${tile.title} · ${tile.organizationName}: drop a coin to give to this project`}
      className={[tileClass, "relative", dropTargetClass, markClass(selected, allocated)].join(" ")}
    >
      {tile.funded && <CircleCheck aria-hidden className="absolute right-2 top-2 size-4 text-success" />}
      <button type="button" aria-label={`Open ${tile.title}`} aria-current={selected || undefined} className={tileButtonClass}>
        {/* Round, like the project's pin, so a tile reads as a project and not an organization. */}
        <span aria-hidden className={`flex size-10 items-center justify-center rounded-full bg-surface ring-2 ${CATEGORY_RING[tile.category]}`}>
          <Icon className={`size-5 ${building?.iconClass ?? "text-fg-muted"}`} />
        </span>
        <span className="line-clamp-2 text-sm font-semibold text-fg">{tile.title}</span>
        <span className="line-clamp-1 text-xs text-fg-muted tabular-nums">
          {tile.country} · {formatPct(tile.adminSharePct)} admin
        </span>
      </button>
    </li>
  );
}

type BrowsePanelProps = {
  view: BrowseView;
  onViewChange: (view: BrowseView) => void;
  organizationTiles: OrganizationTile[];
  projectTiles: ProjectTile[];
  selectedTypes: Category[];
  recommendationOn: boolean;
  onFilterChange: (mode: "all" | "recommended" | "categories", categories: Category[]) => void;
  sort: BrowseSort;
  onSortChange: (sort: BrowseSort) => void;
  /** `targetKey`s with coins in the allocation; those tiles keep the gold ring until sent. */
  allocatedKeys: ReadonlySet<string>;
  /** The project whose card is open; its tile is marked in blue. */
  selectedProjectId: string | null;
  /** Opens search. */
  onShowAll?: () => void;
};

/**
 * The side panel: organization tiles (Organization row, GLOSSARY) or project tiles, sharing one
 * filter and sort. Dropping a coin on a tile adds an organization or project donation.
 */
export function BrowsePanel({
  view,
  onViewChange,
  organizationTiles,
  projectTiles,
  selectedTypes,
  recommendationOn,
  onFilterChange,
  sort,
  onSortChange,
  allocatedKeys,
  selectedProjectId,
  onShowAll,
}: BrowsePanelProps) {
  const [open, setOpen] = useState(false);
  // w-52: the narrowest width where "Organizations" fits its tab without truncating.
  const [widthIndex, setWidthIndex] = useState(3);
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
  const sortLabel = SORT_OPTIONS.find((option) => option.sort === sort)?.label ?? "";
  function toggleCategory(category: Category) {
    const next = selectedTypes.includes(category) ? selectedTypes.filter((value) => value !== category) : [...selectedTypes, category];
    onFilterChange(next.length ? "categories" : "all", next);
  }
  const projects = view === "projects";
  const empty = projects ? projectTiles.length === 0 : organizationTiles.length === 0;
  return (
    <section
      ref={root}
      id="organization-panel"
      aria-label={projects ? "Projects" : "Organizations"}
      onKeyDown={(event) => {
        // preventDefault: the open card skips this Escape, so only the popover closes.
        if (event.key === "Escape" && open) { event.preventDefault(); setOpen(false); trigger.current?.focus(); }
      }}
      onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false); }}
      className={`relative flex max-h-full min-h-0 flex-col rounded-xl border border-glass-border bg-glass p-2 shadow-md backdrop-blur-xl ${PANEL_WIDTHS[widthIndex]}`}
    >
      <div
        role="separator"
        tabIndex={0}
        aria-label="Resize side panel"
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
      <div role="tablist" aria-label="Browse" className="mb-2 flex shrink-0 rounded-xl bg-surface p-1 shadow-sm">
        {VIEWS.map(({ view: option, label: viewLabel, icon: Icon }) => {
          const selected = option === view;
          return (
            <button
              key={option}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-controls="browse-tiles"
              title={viewLabel}
              onClick={() => onViewChange(option)}
              className={[
                "flex h-12 min-w-0 flex-1 flex-col items-center justify-center rounded-lg px-1 text-xs font-medium transition-colors duration-200 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                selected ? "bg-linear-to-b from-primary-soft-start to-primary-soft text-primary shadow-depth-soft" : "text-fg-muted hover:text-fg",
              ].join(" ")}
            >
              <Icon aria-hidden className={`size-4 shrink-0 ${selected ? "drop-shadow-depth-icon" : ""}`} />
              <span className="truncate">{viewLabel}</span>
            </button>
          );
        })}
      </div>
      <button
        ref={trigger}
        type="button"
        aria-label={`Filter: ${label}. Sort: ${sortLabel}`}
        aria-expanded={open}
        aria-controls="organization-filters"
        onClick={() => setOpen(!open)}
        className="mb-2 flex min-h-11 shrink-0 items-center gap-2 rounded-lg bg-surface px-3 py-2 text-sm font-medium text-fg shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <span className="flex min-w-0 flex-1 flex-col text-left">
          <span className="truncate">{label}</span>
          <span className="truncate text-xs font-medium text-fg-muted">{sortLabel}</span>
        </span>
        <ChevronDown aria-hidden className="size-4 shrink-0 text-primary" />
      </button>
      {open && (
        <div id="organization-filters" role="group" aria-label="Filter and sort" className="absolute right-0 top-36 z-20 flex max-h-96 w-64 flex-col gap-1 overflow-y-auto rounded-xl bg-surface p-2 shadow-lg">
          {[{mode: "all" as const, label: "All", icon: Globe}, {mode: "recommended" as const, label: "Recommended", icon: Sparkles}].map(({mode, label: option, icon: Icon}) => {
            const selected = mode === "recommended" ? recommendationOn : !recommendationOn && selectedTypes.length === 0;
            return <button key={mode} type="button" aria-pressed={selected} onClick={() => { onFilterChange(mode, []); setOpen(false); trigger.current?.focus(); }} className="flex min-h-11 items-center gap-3 rounded-lg px-3 text-left text-sm text-fg hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
              <Icon aria-hidden className="size-5 text-primary" /><span className="flex-1">{option}</span>{selected && <Check aria-hidden className="size-4 text-primary" />}
            </button>;
          })}
          <p className="border-t border-border px-3 pt-2 text-xs text-fg-muted">Or choose categories</p>
          {BUILDINGS.map(({category, icon: Icon, iconClass}) => (
            <label key={category} className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg px-3 text-sm text-fg hover:bg-muted focus-within:ring-2 focus-within:ring-ring">
              <Icon aria-hidden className={`size-5 ${iconClass}`} />
              <span className="flex-1">{CATEGORY_LABEL[category]}</span>
              <input type="checkbox" checked={!recommendationOn && selectedTypes.includes(category)} onChange={() => toggleCategory(category)} className="size-4 accent-primary" />
            </label>
          ))}
          <p id="browse-sort-label" className="border-t border-border px-3 pt-2 text-xs text-fg-muted">Sort by</p>
          <div role="radiogroup" aria-labelledby="browse-sort-label" className="flex flex-col gap-1">
            {SORT_OPTIONS.map(({ sort: option, label: optionLabel, icon: Icon }) => {
              const selected = option === sort;
              return (
                <button key={option} type="button" role="radio" aria-checked={selected} onClick={() => { onSortChange(option); setOpen(false); trigger.current?.focus(); }} className="flex min-h-11 items-center gap-3 rounded-lg px-3 text-left text-sm text-fg hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                  <Icon aria-hidden className="size-5 text-primary" /><span className="flex-1">{optionLabel}</span>{selected && <Check aria-hidden className="size-4 text-primary" />}
                </button>
              );
            })}
          </div>
        </div>
      )}
      {empty && (
        <p role="status" className="p-3 text-sm text-fg-muted">No {projects ? "projects" : "organizations"} match. Choose All to see more.</p>
      )}
      <ul id="browse-tiles" role="tabpanel" aria-label={projects ? "Project tiles" : "Organization tiles"} className="flex min-h-0 flex-col items-center gap-2 overflow-y-auto p-1">
        {projects
          ? projectTiles.map((tile) => (
              <ProjectTileItem
                key={tile.id}
                tile={tile}
                allocated={allocatedKeys.has(targetKey({ kind: "project", id: tile.id }))}
                selected={tile.id === selectedProjectId}
              />
            ))
          : organizationTiles.map((tile) => (
              <OrganizationTileItem key={tile.id} tile={tile} allocated={allocatedKeys.has(targetKey({ kind: "organization", id: tile.id }))} />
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
            {projects ? "Search projects" : "All organizations"}
          </button>
        </li>
      </ul>
    </section>
  );
}
