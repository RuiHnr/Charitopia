"use client";

import { Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { ReactNode } from "react";
import type { Category, ImpactData } from "@/lib/types";
import { formatEur, formatEurCents } from "@/lib/format";

const labels: Record<Category, string> = {
  education: "Education", environment: "Environment & Climate", animals: "Animals",
  health: "Health", community: "Community & Hunger", emergency: "Emergency aid",
};

function ChartPanel({ title, children, rows, caption }: { title: string; children: ReactNode; rows: { label: string; value: number }[]; caption?: string }) {
  return (
    <section className="min-w-0 rounded-xl bg-surface p-6 shadow-md">
      <h2 className="mb-6 font-display text-2xl font-semibold">{title}</h2>
      <div className="h-64 w-full" aria-hidden="true">{children}</div>
      {caption && <p className="mt-4 text-sm text-fg-muted">{caption}</p>}
      <details className="mt-4 text-sm text-fg-muted">
        <summary className="cursor-pointer rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">View chart values</summary>
        <dl className="mt-3 space-y-2">
          {rows.map((row, index) => <div key={index} className="flex justify-between gap-4"><dt>{row.label}</dt><dd className="tabular-nums text-fg">{formatEurCents(row.value)}</dd></div>)}
        </dl>
      </details>
    </section>
  );
}

export function ImpactCharts({ data }: { data: ImpactData }) {
  const categories = data.byCategory.map((row) => ({
    name: row.category ? labels[row.category] : "Whole organization / unassigned",
    amountEur: row.amountEur,
    color: row.category ? `var(--cat-${row.category})` : "var(--fg-muted)",
  }));
  const money = [{ name: "Total", Projects: data.totals.projectEur, Admin: data.totals.adminEur }];
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <ChartPanel title="By category" rows={categories.map((row) => ({ label: row.name, value: row.amountEur }))}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart accessibilityLayer={false}><Pie data={categories} dataKey="amountEur" nameKey="name" innerRadius="55%" outerRadius="85%" isAnimationActive={false}>
            {categories.map((row) => <Cell key={row.name} fill={row.color} />)}
          </Pie><Tooltip formatter={(value) => formatEurCents(Number(value))} /><Legend formatter={(value: string) => <span className="text-fg">{value}</span>} /></PieChart>
        </ResponsiveContainer>
      </ChartPanel>
      <ChartPanel title="By organization" rows={data.byOrganization.map((row) => ({ label: row.name, value: row.amountEur }))}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart accessibilityLayer={false} data={data.byOrganization} layout="vertical" margin={{ left: 0, right: 16 }}>
            <XAxis type="number" tickFormatter={(value: number) => formatEur(value)} stroke="var(--fg-muted)" />
            <YAxis dataKey="name" type="category" width={110} tick={{ fontSize: 12 }} stroke="var(--fg-muted)" />
            <Tooltip formatter={(value) => formatEurCents(Number(value))} /><Bar dataKey="amountEur" name="Given (€)" fill="var(--primary)" isAnimationActive={false} />
          </BarChart>
        </ResponsiveContainer>
      </ChartPanel>
      <ChartPanel title="Over time" rows={data.overTime.map((row) => ({ label: `${row.date} (UTC)`, value: row.amountEur }))}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart accessibilityLayer={false} data={data.overTime} margin={{ left: 0, right: 16, top: 8 }}>
            <CartesianGrid stroke="var(--border)" vertical={false} />
            <XAxis dataKey="date" tick={{ fontSize: 12 }} stroke="var(--fg-muted)" />
            <YAxis width={48} tickFormatter={(value: number) => formatEur(value)} stroke="var(--fg-muted)" />
            <Tooltip formatter={(value) => formatEurCents(Number(value))} /><Line dataKey="amountEur" name="Given (€), by day (UTC)" stroke="var(--primary)" strokeWidth={3} isAnimationActive={false} />
          </LineChart>
        </ResponsiveContainer>
      </ChartPanel>
      <ChartPanel title="Where your money went" caption="Projects include the program share of whole-organization donations." rows={[{ label: "Projects", value: data.totals.projectEur }, { label: "Admin", value: data.totals.adminEur }]}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart accessibilityLayer={false} data={money} layout="vertical" margin={{ left: 0, right: 16 }}>
            <XAxis type="number" tickFormatter={(value: number) => formatEur(value)} stroke="var(--fg-muted)" /><YAxis type="category" dataKey="name" hide />
            <Tooltip formatter={(value) => formatEurCents(Number(value))} /><Legend formatter={(value: string) => <span className="text-fg">{value}</span>} /><Bar dataKey="Projects" name="Projects (€)" stackId="money" fill="var(--success)" isAnimationActive={false} />
            <Bar dataKey="Admin" name="Admin (€)" stackId="money" fill="var(--accent)" isAnimationActive={false} />
          </BarChart>
        </ResponsiveContainer>
      </ChartPanel>
    </div>
  );
}
