"use client";

import { ChartPie, Coins, Globe, HeartHandshake, Landmark, MapPin } from "lucide-react";
import Link from "next/link";
import { useImpact } from "@/hooks/useImpact";
import { formatEur } from "@/lib/format";
import { impactSentence } from "@/lib/impact";
import { ImpactCharts } from "./ImpactCharts";

const actionClass = "inline-flex h-10 items-center justify-center gap-2 rounded-full bg-primary-soft px-4 font-medium text-primary transition-colors hover:bg-primary hover:text-primary-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-bg";

export function ImpactDashboard() {
  const state = useImpact();
  if (state.status === "loading") return (
    <div role="status" aria-label="Loading your impact" className="space-y-6">
      <div className="h-32 animate-pulse rounded-xl bg-muted" />
      <div className="grid gap-6 lg:grid-cols-2">{[0, 1, 2, 3].map((key) => <div key={key} className="h-80 animate-pulse rounded-xl bg-muted" />)}</div>
      <span className="sr-only">Loading your impact…</span>
    </div>
  );
  if (state.status === "error") return (
    <section role="alert" className="flex flex-col items-center gap-4 rounded-xl bg-surface p-6 text-center shadow-md">
      <p className="text-danger">We couldn’t load your impact. Please try again.</p>
      <button type="button" onClick={state.retry} className={actionClass}>Try again</button>
    </section>
  );
  const { data } = state;
  if (data.totals.givenEur === 0) return (
    <section className="flex flex-col items-center gap-4 rounded-xl bg-surface p-6 text-center shadow-md">
      <span className="flex size-12 items-center justify-center rounded-full bg-primary-soft text-primary"><ChartPie className="size-6" aria-hidden /></span>
      <p className="text-lg text-fg-muted">Your donations will show up here once you send some.</p>
      <Link href="/" className={actionClass}><Globe className="size-5" aria-hidden />Go to the globe</Link>
    </section>
  );
  const metrics = [
    { label: "Total given", value: formatEur(data.totals.givenEur), icon: Coins, color: "bg-accent-soft text-accent-fg" },
    { label: "Projects", value: data.totals.projects, icon: HeartHandshake, color: "bg-success-soft text-success" },
    { label: "Organizations", value: data.totals.organizations, icon: Landmark, color: "bg-primary-soft text-primary" },
    { label: "Countries", value: data.totals.countries, icon: MapPin, color: "bg-primary-soft text-primary" },
  ];
  return (
    <div className="space-y-6">
      <dl className="grid grid-cols-2 gap-y-6 divide-x divide-border rounded-xl bg-surface py-4 shadow-md sm:grid-cols-4">
        {metrics.map(({ label, value, icon: Icon, color }) => <div key={label} className="flex min-w-0 flex-col items-center gap-1 px-2">
          <span className={`flex size-12 items-center justify-center rounded-full ${color}`}><Icon className="size-6" aria-hidden /></span>
          <dd className="order-1 text-2xl font-bold tabular-nums">{value}</dd><dt className="order-2 text-xs text-fg-muted">{label}</dt>
        </div>)}
      </dl>
      <section className="rounded-xl bg-surface p-6 shadow-md" aria-label="Estimated impact">
        <p className="text-lg text-success">{impactSentence(data.units)}</p>
        <p className="mt-3 text-sm text-fg-muted">Demo donations only. Estimates use the project share after administration and the organizations’ published unit costs.</p>
        {data.units.length > 0 && <details className="mt-4 text-sm text-fg-muted">
          <summary className="cursor-pointer rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">Impact sources</summary>
          <ul className="mt-3 space-y-2">{data.units.map((unit) => <li key={`${unit.label}-${unit.source}`}><a className="rounded-md text-primary underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" href={unit.source} target="_blank" rel="noreferrer">{unit.label}</a></li>)}</ul>
        </details>}
      </section>
      <ImpactCharts data={data} />
    </div>
  );
}
