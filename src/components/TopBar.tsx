"use client";

import { ChartPie, PanelRightClose, PanelRightOpen } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useDonorProfile } from "@/hooks/useDonorProfile";
import type { ArchetypeId } from "@/lib/types";
import { ArchetypeAvatar } from "./ArchetypeAvatar";
import { ARCHETYPE_COPY } from "./utopia-content";
import { Button } from "./ui/Button";
import { ImpactDashboard } from "./ImpactDashboard";

const TRIPLE_CLICK_MS = 800;

const focusRing =
  "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-bg focus-visible:outline-none";

const logoClass = `rounded-md px-2 font-display text-xl font-bold sm:text-2xl text-fg select-none ${focusRing}`;

/** The wordmark. With `onTripleClick` it is the hidden demo reset; otherwise it links home. */
function Logo({ onTripleClick }: { onTripleClick?: () => void }) {
  // Clicks are counted by hand: `event.detail` doesn't count taps on many touch browsers.
  const clicks = useRef<number[]>([]);

  if (!onTripleClick) {
    return (
      <Link href="/" className={logoClass}>
        Charitopia
      </Link>
    );
  }

  const onClick = () => {
    const now = Date.now();
    clicks.current = [...clicks.current.filter((t) => now - t < TRIPLE_CLICK_MS), now];
    if (clicks.current.length < 3) return;
    clicks.current = [];
    onTripleClick();
  };

  return (
    <button type="button" onClick={onClick} className={logoClass}>
      Charitopia
    </button>
  );
}

type TopBarProps = {
  impactRefreshKey?: number;
  impactSuspended?: boolean;
  /** Hidden demo reset, fired by a triple-click on the logo; only the globe screen has a donor to reset. */
  onReset?: () => void;
  /** The search control; only the globe screen has something to fly to. */
  search?: ReactNode;
  /** The globe screen passes its live archetype (it changes in the intro); other pages load it here. */
  archetype?: ArchetypeId | null;
  /** Retaking the intro needs the globe, so only the globe screen passes this. */
  onRetake?: () => void;
  sidebarOpen?: boolean;
  onToggleSidebar?: () => void;
};

/** Globe controls and an optional impact view without navigating away from the globe. */
export function TopBar({ impactRefreshKey, impactSuspended = false, onReset, search, archetype, onRetake, sidebarOpen, onToggleSidebar }: TopBarProps) {
  const [impactOpen, setImpactOpen] = useState(false);
  const impactButton = useRef<HTMLButtonElement>(null);
  const closeImpact = () => {
    setImpactOpen(false);
    impactButton.current?.focus();
  };
  useEffect(() => {
    if (!impactOpen || impactSuspended) return;
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") {
        setImpactOpen(false);
        impactButton.current?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [impactOpen, impactSuspended]);
  const profile = useDonorProfile();
  const archetypeId = archetype !== undefined ? archetype : profile.status === "ready" ? (profile.profile?.archetype ?? null) : null;
  const copy = archetypeId ? ARCHETYPE_COPY[archetypeId] : null;
  return (
    <>
      <header className="pointer-events-none absolute inset-x-0 top-0 z-20 flex flex-wrap items-center justify-between gap-2 p-4 sm:flex-nowrap sm:gap-4 sm:px-6">
        <div className="pointer-events-auto w-full sm:w-auto sm:flex-1">
          <Logo onTripleClick={onReset} />
        </div>

        <div className="pointer-events-auto flex w-full items-center justify-end gap-2 sm:w-auto sm:flex-1 sm:gap-3">
          {search}
          <Button ref={impactButton} variant={impactOpen ? "soft" : "raised"} size="md" aria-expanded={impactOpen && !impactSuspended} disabled={impactSuspended} title={impactSuspended ? "Available after your donation receipt" : undefined} aria-controls="impact-dashboard" onClick={() => setImpactOpen((open) => !open)} className="h-11 gap-2 px-3 text-sm">
            <ChartPie className="size-5" aria-hidden /><span>My Impact</span>
          </Button>
          <ArchetypeAvatar
            archetype={copy ? { name: copy.name, initial: copy.name.replace(/^The /, "").charAt(0) } : null}
            onRetake={onRetake}
          />
          {onToggleSidebar && (
            <Button variant="raised" size="icon" aria-label={sidebarOpen ? "Hide side panel" : "Show side panel"} aria-expanded={sidebarOpen} aria-controls="organization-panel" onClick={onToggleSidebar}>
              {sidebarOpen ? <PanelRightClose aria-hidden className="size-5" /> : <PanelRightOpen aria-hidden className="size-5" />}
            </Button>
          )}
        </div>
      </header>
      {impactOpen && !impactSuspended && <div className="pointer-events-none absolute inset-x-4 top-32 bottom-80 z-20 sm:top-20 sm:bottom-72 sm:right-auto sm:left-6 sm:w-88">
        <ImpactDashboard archetype={archetypeId} refreshKey={impactRefreshKey} onClose={closeImpact} />
      </div>}
    </>
  );
}
