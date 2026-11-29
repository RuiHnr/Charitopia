"use client";

import type { LucideIcon } from "lucide-react";

export type PanelTab<T extends string> = { id: T; label: string; icon: LucideIcon; badge?: number };

/**
 * The tab bar of the floating glass panels (side panel, wallet): a white card, icon above label,
 * the selected tab soft blue with depth (ADR 0002).
 */
export function PanelTabs<T extends string>({
  tabs,
  selected,
  onSelect,
  label,
  controls,
}: {
  tabs: PanelTab<T>[];
  selected: T;
  onSelect: (id: T) => void;
  label: string;
  /** id of the tab panel, when there is one element they all control. */
  controls?: string;
}) {
  return (
    <div role="tablist" aria-label={label} className="flex shrink-0 rounded-xl bg-surface p-1 shadow-sm">
      {tabs.map(({ id, label: tabLabel, icon: Icon, badge }) => {
        const isSelected = id === selected;
        return (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={isSelected}
            aria-controls={controls}
            title={tabLabel}
            onClick={() => onSelect(id)}
            className={[
              "flex h-12 min-w-0 flex-1 flex-col items-center justify-center rounded-lg px-1 text-xs font-medium transition-colors duration-200 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              isSelected ? "bg-linear-to-b from-primary-soft-start to-primary-soft text-primary shadow-depth-soft" : "text-fg-muted hover:text-fg",
            ].join(" ")}
          >
            <Icon aria-hidden className={`size-4 shrink-0 ${isSelected ? "drop-shadow-depth-icon" : ""}`} />
            <span className="flex max-w-full items-center gap-1">
              <span className="truncate">{tabLabel}</span>
              {badge !== undefined && badge > 0 && (
                <span className="rounded-full bg-primary-soft px-1.5 text-primary tabular-nums">{badge}</span>
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
}
