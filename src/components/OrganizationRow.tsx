"use client";

import { Search } from "lucide-react";
import { formatPct } from "@/lib/format";
import { targetKey } from "@/lib/allocation";
import { ORGANIZATION_DROP_ATTRIBUTE } from "@/lib/drop-target";
import type { OrganizationTile } from "@/lib/organization-row";
import { CATEGORIES, type Category } from "@/lib/types";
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

const tileClass =
  "flex w-28 shrink-0 snap-start flex-col items-center gap-1 rounded-lg bg-surface p-3 text-center shadow-sm transition-transform duration-200 ease-out";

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
  selectedType: Category | null;
  onTypeChange: (category: Category | null) => void;
  /** `targetKey`s with coins in the allocation; those organizations' tiles keep the gold ring until sent. */
  allocatedKeys: ReadonlySet<string>;
  /** Opens organization search. */
  onShowAll?: () => void;
};

/** The Organization row (GLOSSARY): drop a coin on a tile to give to the whole organization. */
export function OrganizationRow({ tiles, selectedType, onTypeChange, allocatedKeys, onShowAll }: OrganizationRowProps) {
  return (
    <section
      aria-label="Organizations"
      className="max-w-full overflow-x-auto rounded-xl border border-glass-border bg-glass p-2 shadow-md backdrop-blur-xl"
    >
      <label className="mb-2 flex flex-wrap items-center gap-2 text-sm font-medium text-fg">
        Charity type
        <select
          value={selectedType ?? ""}
          onChange={(event) => onTypeChange(CATEGORIES.find((category) => category === event.target.value) ?? null)}
          className="h-11 rounded-md bg-surface px-4 text-fg shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <option value="">All types</option>
          {CATEGORIES.map((category) => (
            <option key={category} value={category}>{CATEGORY_LABEL[category]}</option>
          ))}
        </select>
      </label>
      {tiles.length === 0 && (
        <p role="status" className="p-3 text-sm text-fg-muted">No organizations match these filters. Try All types or turn off recommendations.</p>
      )}
      {/* Phone: a horizontal scroll strip that snaps tile by tile. */}
      <ul className="flex snap-x snap-mandatory gap-2">
        {tiles.map((tile) => (
          <Tile key={tile.id} tile={tile} allocated={allocatedKeys.has(targetKey({ kind: "organization", id: tile.id }))} />
        ))}
        <li className="flex shrink-0 snap-start">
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
