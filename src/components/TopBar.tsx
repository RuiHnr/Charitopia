"use client";

import { ChartPie, Globe as GlobeIcon, PanelRightClose, PanelRightOpen } from "lucide-react";
import Link from "next/link";
import { motion } from "motion/react";
import { useRef, type ReactNode } from "react";
import { useDonorProfile } from "@/hooks/useDonorProfile";
import type { ArchetypeId } from "@/lib/types";
import { ArchetypeAvatar } from "./ArchetypeAvatar";
import { ARCHETYPE_COPY } from "./utopia-content";
import { Button } from "./ui/Button";
import { depthLook } from "./ui/button-classes";

const TRIPLE_CLICK_MS = 800;

const focusRing =
  "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-bg focus-visible:outline-none";

const logoClass = `rounded-md px-2 font-display text-xl font-bold sm:text-2xl text-fg select-none ${focusRing}`;

/** The wordmark. With `onTripleClick` it is the hidden demo reset; otherwise it links home. */
function Logo({ onTripleClick, impact = false }: { onTripleClick?: () => void; impact?: boolean }) {
  const className = `${logoClass} transition-colors duration-200 ease-out ${impact ? "bg-surface/80" : "bg-transparent"}`;
  // Clicks are counted by hand: `event.detail` doesn't count taps on many touch browsers.
  const clicks = useRef<number[]>([]);

  if (!onTripleClick) {
    return (
      <Link href="/" className={className}>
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
    <button type="button" onClick={onClick} className={className}>
      Charitopia
    </button>
  );
}

type TopBarProps = {
  active?: "globe" | "impact";
  onViewChange?: (view: "globe" | "impact") => void;
  impactDisabled?: boolean;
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

/** The persistent view toggle stays interactive while the scene changes beneath it. */
export function TopBar({ active = "globe", onViewChange, impactDisabled = false, onReset, search, archetype, onRetake, sidebarOpen, onToggleSidebar }: TopBarProps) {
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const impact = active === "impact";
  const profile = useDonorProfile();
  const archetypeId = archetype !== undefined ? archetype : profile.status === "ready" ? (profile.profile?.archetype ?? null) : null;
  const copy = archetypeId ? ARCHETYPE_COPY[archetypeId] : null;
  return (
    <>
      <header className="pointer-events-none absolute inset-x-0 top-0 z-30 flex flex-wrap items-center justify-between gap-3 p-4 sm:flex-nowrap sm:gap-4 sm:px-6">
        <div className="pointer-events-auto flex-1">
          <Logo onTripleClick={onReset} impact={impact} />
        </div>

        <nav aria-label="Main" className="pointer-events-auto order-last w-full sm:order-none sm:w-2/5 sm:min-w-80 sm:max-w-140">
          <div role="tablist" aria-label="Views" className="flex rounded-full bg-surface p-1 shadow-md">
            {(["globe", "impact"] as const).map((view, index) => {
              const selected = active === view;
              const Icon = view === "globe" ? GlobeIcon : ChartPie;
              return <button key={view} ref={(element) => { tabs.current[index] = element; }} type="button" id={`${view}-tab`} role="tab" aria-selected={selected} aria-controls={view === "impact" ? "impact-dashboard" : "globe-panel"} tabIndex={selected ? 0 : -1} disabled={view === "impact" && impactDisabled} onClick={() => onViewChange?.(view)} onKeyDown={(event) => {
                if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
                event.preventDefault();
                const next = event.key === "Home" ? 0 : event.key === "End" ? 1 : 1 - index;
                if (next === 1 && impactDisabled) return;
                tabs.current[next]?.focus();
                onViewChange?.(next === 0 ? "globe" : "impact");
              }} className={`flex h-11 flex-1 items-center justify-center gap-2 rounded-full text-sm font-medium transition-colors disabled:opacity-50 ${focusRing} ${selected ? depthLook.soft : "text-fg-muted hover:text-fg"}`}>
                <Icon className="size-5" aria-hidden />{view === "globe" ? "Globe" : "My Impact"}
              </button>;
            })}
          </div>
        </nav>
        <div className="pointer-events-auto flex flex-1 items-center justify-end gap-2 sm:gap-3">
          <motion.div inert={impact} aria-hidden={impact} initial={false} animate={{ x: impact ? -80 : 0, opacity: impact ? 0 : 1 }} transition={{ duration: 0.22 }} className="flex items-center gap-2 sm:gap-3">
            {search}
            {onToggleSidebar && (
              <Button variant="raised" size="icon" aria-label={sidebarOpen ? "Hide side panel" : "Show side panel"} aria-expanded={sidebarOpen} aria-controls="organization-panel" onClick={onToggleSidebar}>
                {sidebarOpen ? <PanelRightClose aria-hidden className="size-5" /> : <PanelRightOpen aria-hidden className="size-5" />}
              </Button>
            )}
          </motion.div>
          <ArchetypeAvatar
            archetype={copy ? { name: copy.name, initial: copy.name.replace(/^The /, "").charAt(0) } : null}
            onRetake={onRetake}
          />
        </div>
      </header>
    </>
  );
}
