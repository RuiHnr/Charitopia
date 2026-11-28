"use client";

import { ChartPie, Globe as GlobeIcon, PanelRightClose, PanelRightOpen, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { useRef, type ReactNode } from "react";
import { useDonorProfile } from "@/hooks/useDonorProfile";
import type { ArchetypeId } from "@/lib/types";
import { ArchetypeAvatar } from "./ArchetypeAvatar";
import { ARCHETYPE_COPY } from "./utopia-content";
import { Button } from "./ui/Button";
import { depthLook } from "./ui/button-classes";

const TRIPLE_CLICK_MS = 800;

type Tab = { id: "globe" | "impact"; href: string; label: string; icon: LucideIcon };

const TABS: Tab[] = [
  { id: "globe", href: "/", label: "Globe", icon: GlobeIcon },
  { id: "impact", href: "/impact", label: "My Impact", icon: ChartPie },
];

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
  active: Tab["id"];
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

/** Logo, Globe | My Impact tabs, search and the archetype avatar, floating over the page. */
export function TopBar({ active, onReset, search, archetype, onRetake, sidebarOpen, onToggleSidebar }: TopBarProps) {
  const profile = useDonorProfile();
  const archetypeId = archetype !== undefined ? archetype : profile.status === "ready" ? (profile.profile?.archetype ?? null) : null;
  const copy = archetypeId ? ARCHETYPE_COPY[archetypeId] : null;
  return (
    <header className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-center justify-between gap-2 p-4 sm:gap-4 sm:px-6">
      <div className="pointer-events-auto flex-1">
        <Logo onTripleClick={onReset} />
      </div>

      {/* Desktop: centered in the header. Phone: a bottom bar within thumb reach (DESIGN.md §Layout). */}
      <nav
        aria-label="Main"
        className="pointer-events-auto fixed inset-x-4 bottom-4 sm:static sm:w-2/5 sm:min-w-90 sm:max-w-140"
      >
        <div role="tablist" className="flex rounded-full bg-surface p-1 shadow-md">
          {TABS.map(({ id, href, label, icon: Icon }) => {
            const selected = id === active;
            return (
              <Link
                key={id}
                href={href}
                role="tab"
                aria-selected={selected}
                aria-current={selected ? "page" : undefined}
                className={[
                  "flex h-11 flex-1 items-center justify-center gap-2 rounded-full text-sm font-medium transition-colors ease-out",
                  focusRing,
                  // Soft depth like the soft button (docs/adr/0002-soft-depth-on-interactive-elements.md).
                  selected ? depthLook.soft : "text-fg-muted hover:text-fg",
                ].join(" ")}
              >
                <Icon className={selected ? "size-5 drop-shadow-depth-icon" : "size-5"} aria-hidden />
                {label}
              </Link>
            );
          })}
        </div>
      </nav>

      <div className="pointer-events-auto flex flex-1 items-center justify-end gap-2 sm:gap-3">
        {search}
        <ArchetypeAvatar
          archetype={copy ? { name: copy.name, initial: copy.name.replace(/^The /, "").charAt(0) } : null}
          onRetake={onRetake}
        />
        {onToggleSidebar && (
          <Button variant="raised" size="icon" aria-label={sidebarOpen ? "Hide organization sidebar" : "Show organization sidebar"} aria-expanded={sidebarOpen} aria-controls="organization-panel" onClick={onToggleSidebar}>
            {sidebarOpen ? <PanelRightClose aria-hidden className="size-5" /> : <PanelRightOpen aria-hidden className="size-5" />}
          </Button>
        )}
      </div>
    </header>
  );
}
