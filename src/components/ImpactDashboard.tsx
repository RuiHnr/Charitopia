"use client";

import { HeartHandshake, X } from "lucide-react";
import dynamic from "next/dynamic";
import { useImpact } from "@/hooks/useImpact";
import { formatEur } from "@/lib/format";
import type { ArchetypeId } from "@/lib/types";
import { ARCHETYPE_COPY } from "./utopia-content";
import { Button } from "./ui/Button";

const ImpactCharts = dynamic(() => import("./ImpactCharts").then((module) => module.ImpactCharts), {
  loading: () => <div role="status" aria-label="Loading chart" className="h-full animate-pulse rounded-lg bg-muted" />,
});

export function ImpactDashboard({ archetype, refreshKey, onClose }: { archetype: ArchetypeId | null; refreshKey?: number; onClose: () => void }) {
  const state = useImpact(refreshKey);
  const personality = archetype ? ARCHETYPE_COPY[archetype] : null;
  const Icon = personality?.icon ?? HeartHandshake;
  return (
    <aside id="impact-dashboard" aria-label="My Impact dashboard" className="pointer-events-auto flex max-h-full flex-col gap-3 overflow-y-auto rounded-xl text-fg">
      <section className="shrink-0 rounded-xl bg-surface p-3 shadow-md sm:p-4" aria-labelledby="impact-heading">
        <div className="flex items-center justify-between gap-3">
          <h2 id="impact-heading" className="font-display text-lg font-semibold">My Impact</h2>
          <Button variant="ghost" size="sm" ringOffset="surface" aria-label="Close My Impact" onClick={onClose}><X className="size-4" aria-hidden /></Button>
        </div>
        <div className="mt-2 rounded-lg bg-accent-soft p-3 sm:p-4">
          <p className="text-xs font-medium text-fg-muted">Total donated <span className="font-normal">· demo</span></p>
          {state.status === "loading" ? <div role="status" aria-label="Loading total donated" className="mt-2 h-9 w-32 animate-pulse rounded-md bg-muted" /> : <p className="mt-1 font-display text-3xl font-bold tabular-nums">{state.status === "ready" ? formatEur(state.data.totals.givenEur) : "—"}</p>}
        </div>
        <div className="mt-3 flex items-center gap-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-muted text-primary"><Icon className="size-5" aria-hidden /></span>
          <div><p className="text-xs text-fg-muted">Donor personality</p><p className="text-sm font-semibold">{personality?.name ?? "Discover yours in the intro"}</p></div>
        </div>
      </section>
      <section aria-label="Impact analytics" className="h-60 shrink-0 sm:h-72 rounded-xl bg-surface p-4 shadow-md">
        {state.status === "loading" && <div role="status" aria-label="Loading impact analytics" className="h-full animate-pulse rounded-lg bg-muted" />}
        {state.status === "error" && <div role="alert" className="flex h-full flex-col items-center justify-center gap-3 text-center"><p className="text-sm">Couldn’t load your impact.</p><Button variant="soft" size="sm" ringOffset="surface" onClick={state.retry}>Try again</Button></div>}
        {state.status === "ready" && <ImpactCharts data={state.data} />}
      </section>
    </aside>
  );
}
