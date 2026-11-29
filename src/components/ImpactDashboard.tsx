"use client";

import { HeartHandshake } from "lucide-react";
import dynamic from "next/dynamic";
import { motion, useReducedMotion } from "motion/react";
import { useImpact } from "@/hooks/useImpact";
import { formatEur } from "@/lib/format";
import type { ArchetypeId } from "@/lib/types";
import { ARCHETYPE_COPY } from "./utopia-content";
import { Button } from "./ui/Button";
import type { ImpactChart } from "./ImpactCharts";

const ImpactCharts = dynamic(() => import("./ImpactCharts").then((module) => module.ImpactCharts), {
  loading: () => <div role="status" aria-label="Loading chart" className="h-full animate-pulse rounded-lg bg-muted" />,
});
const CHARTS: readonly ImpactChart[] = ["category", "organization", "time", "allocation"];

export function ImpactDashboard({ archetype, refreshKey, visible }: { archetype: ArchetypeId | null; refreshKey?: number; visible: boolean }) {
  const state = useImpact(refreshKey);
  const reduceMotion = useReducedMotion();
  const personality = archetype ? ARCHETYPE_COPY[archetype] : null;
  const Icon = personality?.icon ?? HeartHandshake;
  const enter = { opacity: visible ? 1 : 0, x: visible ? 0 : 32 };
  return (
    <div id="impact-dashboard" role="tabpanel" aria-labelledby="impact-tab" inert={!visible} aria-hidden={!visible} className={`absolute inset-x-0 top-36 bottom-0 z-10 overflow-y-auto overscroll-contain sm:top-24 ${visible ? "pointer-events-auto" : "pointer-events-none"}`}>
      <div className="ml-auto w-11/12 max-w-6xl space-y-4 px-4 pb-6 sm:space-y-6 sm:px-6 md:w-5/6 lg:px-8">
        <motion.section initial={{ opacity: 0, x: 32 }} animate={enter} transition={{ duration: reduceMotion ? 0 : visible ? 0.45 : 0.2, delay: reduceMotion || !visible ? 0 : 0.1, ease: [0.22, 1, 0.36, 1] }} className="flex flex-wrap items-center justify-between gap-6 rounded-xl bg-surface p-6 text-fg shadow-md" aria-labelledby="impact-heading">
          <div>
            <h2 id="impact-heading" className="font-display text-2xl font-semibold">My Impact</h2>
            <p className="mt-1 text-sm text-fg-muted">Every euro, making a difference.</p>
          </div>
          <div className="rounded-lg bg-accent-soft px-6 py-3">
            <p className="text-xs font-medium text-fg-muted">Total donated · demo</p>
            {state.status === "loading" ? <div role="status" aria-label="Loading total donated" className="mt-2 h-9 w-32 animate-pulse rounded-md bg-muted" /> : <p className="mt-1 font-display text-3xl font-bold tabular-nums">{state.status === "ready" ? formatEur(state.data.totals.givenEur) : "—"}</p>}
          </div>
          <div className="flex items-center gap-3">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-muted text-primary"><Icon className="size-6" aria-hidden /></span>
            <div><p className="text-xs text-fg-muted">Donor personality</p><p className="text-lg font-semibold">{personality?.name ?? "Discover yours in the intro"}</p></div>
          </div>
        </motion.section>
        {state.status === "error" && <section role="alert" className="flex flex-col items-center gap-3 rounded-xl bg-surface p-6 text-center shadow-md"><p>Couldn’t load your impact.</p><Button variant="soft" size="sm" ringOffset="surface" onClick={state.retry}>Try again</Button></section>}
        <div className="grid gap-4 sm:gap-6 lg:grid-cols-2">
          {CHARTS.map((chart, index) => <motion.section key={chart} initial={{ opacity: 0, x: 32 }} animate={enter} transition={{ duration: reduceMotion ? 0 : visible ? 0.45 : 0.2, delay: reduceMotion || !visible ? 0 : 0.1 + 0.04 * (index + 1), ease: [0.22, 1, 0.36, 1] }} className="h-64 min-w-0 rounded-xl bg-surface p-4 text-fg shadow-md xl:h-72 xl:p-6">
            {state.status === "loading" && <div role="status" aria-label="Loading impact analytics" className="h-full animate-pulse rounded-lg bg-muted" />}
            {state.status === "error" && <p className="text-sm text-fg-muted">Chart unavailable</p>}
            {state.status === "ready" && <ImpactCharts data={state.data} chart={chart} />}
          </motion.section>)}
        </div>
      </div>
    </div>
  );
}
