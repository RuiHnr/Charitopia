import { Globe as GlobeIcon, Sparkles } from "lucide-react";
import { depthLook } from "./ui/button-classes";

const focusRing =
  "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-surface focus-visible:outline-none";

const OPTIONS = [
  { on: true, label: "Recommended", icon: Sparkles },
  { on: false, label: "All", icon: GlobeIcon },
] as const;

/**
 * Recommended | All, styled like the tab panel (DESIGN.md §Tab panel) so the selected half reads as
 * pressed. Two toggle buttons (aria-pressed), not radios: plain Tab and Enter work without arrow keys.
 */
export function RecommendationToggle({ on, onChange }: { on: boolean; onChange: (on: boolean) => void }) {
  return (
    <div role="group" aria-label="Which projects to show" className="flex rounded-full bg-surface p-1 shadow-md">
      {OPTIONS.map(({ on: value, label, icon: Icon }) => {
        const selected = value === on;
        return (
          <button
            key={label}
            type="button"
            aria-pressed={selected}
            onClick={() => onChange(value)}
            className={[
              "flex h-11 items-center justify-center gap-2 rounded-full px-4 text-sm font-medium transition-colors ease-out",
              focusRing,
              selected ? depthLook.soft : "text-fg-muted hover:text-fg",
            ].join(" ")}
          >
            <Icon className={selected ? "size-5 drop-shadow-depth-icon" : "size-5"} aria-hidden />
            {label}
          </button>
        );
      })}
    </div>
  );
}
