"use client";

import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useState } from "react";
import { ChartPie } from "lucide-react";
import type { Category, ImpactData } from "@/lib/types";
import { formatEur, formatEurCents } from "@/lib/format";

const labels: Record<Category, string> = {
  education: "Education", environment: "Environment", animals: "Animals",
  health: "Health", community: "Community", emergency: "Emergency aid",
};
const charts = [
  { id: "category", label: "By category" },
  { id: "organization", label: "By organization" },
  { id: "time", label: "Over time" },
  { id: "allocation", label: "Projects vs admin" },
];
const receiptColors = ["var(--success)", "var(--accent)", "var(--primary)", "var(--fg-muted)", "var(--primary-start)", "var(--success-soft)", "var(--accent-soft)"];
const euroTooltip = (value: unknown) => formatEurCents(Number(value));

export function ImpactCharts({ data }: { data: ImpactData }) {
  const [selected, setSelected] = useState("category");
  const categories = data.byCategory.map((row, index) => ({ name: row.category ? labels[row.category] : "Whole organization", amountEur: row.amountEur, color: receiptColors[index % receiptColors.length] }));
  const rows = selected === "category" ? categories
    : selected === "organization" ? data.byOrganization
    : selected === "time" ? data.overTime.map((row) => ({ name: row.date, amountEur: row.amountEur }))
    : [{ name: "Projects", amountEur: data.totals.projectEur }, { name: "Admin", amountEur: data.totals.adminEur }];
  const projectShare = data.totals.givenEur > 0 ? Math.round(data.totals.projectEur / data.totals.givenEur * 100) : 0;
  return (
    <div className="flex h-full min-w-0 flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor="impact-chart" className="sr-only">Impact chart</label>
        <select id="impact-chart" value={selected} onChange={(event) => setSelected(event.target.value)} className="h-8 max-w-full cursor-pointer rounded-full bg-primary-soft px-3 text-sm font-medium text-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-surface">
          {charts.map((chart) => <option key={chart.id} value={chart.id}>{chart.label}</option>)}
        </select>
        <ChartPie className="size-4 shrink-0 text-primary" aria-hidden />
      </div>
      {data.totals.givenEur === 0 ? <div className="flex flex-1 flex-col items-center justify-center gap-2 text-center"><ChartPie className="size-8 text-primary" aria-hidden /><p className="text-sm font-medium">Your impact starts here</p><p className="text-xs text-fg-muted">Send a donation to see your chart.</p></div> : <>
        <div className="min-h-0 flex-1" role="img" aria-label={`${charts.find((chart) => chart.id === selected)?.label}: ${rows.map((row) => `${row.name}, ${formatEurCents(row.amountEur)}`).join("; ")}`}>
          {selected === "category" && <div className="flex h-full items-center gap-3">
            <div className="h-full w-1/2 shrink-0" aria-hidden>
              <ResponsiveContainer width="100%" height="100%"><PieChart accessibilityLayer={false}><Pie data={categories} dataKey="amountEur" nameKey="name" innerRadius="65%" outerRadius="95%" paddingAngle={2} isAnimationActive={false}>{categories.map((row) => <Cell key={row.name} fill={row.color} stroke="var(--surface)" />)}</Pie><Tooltip formatter={euroTooltip} /></PieChart></ResponsiveContainer>
            </div>
            <ul className="max-h-full flex-1 space-y-2 overflow-y-auto text-xs">{categories.map((row) => <li key={row.name}><p className="flex items-center gap-1 font-medium"><svg viewBox="0 0 8 8" className="size-2 shrink-0" aria-hidden><circle cx={4} cy={4} r={4} fill={row.color} /></svg>{row.name}</p><p className="tabular-nums text-fg-muted">{formatEurCents(row.amountEur)}</p></li>)}</ul>
          </div>}
          {selected === "organization" && <ResponsiveContainer width="100%" height="100%"><BarChart accessibilityLayer={false} data={[...data.byOrganization].sort((a, b) => b.amountEur - a.amountEur).slice(0, 5)} layout="vertical" margin={{ left: 0, right: 8, top: 0, bottom: 0 }}><XAxis type="number" hide /><YAxis dataKey="name" type="category" width={100} tick={{ fontSize: 10, fill: "var(--fg-muted)" }} axisLine={false} tickLine={false} /><Tooltip formatter={euroTooltip} /><Bar dataKey="amountEur" name="Donated" fill="var(--success)" radius={[0, 6, 6, 0]} maxBarSize={20} isAnimationActive={false} /></BarChart></ResponsiveContainer>}
          {selected === "time" && <ResponsiveContainer width="100%" height="100%"><AreaChart accessibilityLayer={false} data={data.overTime} margin={{ left: 0, right: 8, top: 12, bottom: 0 }}><CartesianGrid stroke="var(--border)" vertical={false} /><XAxis dataKey="date" tickFormatter={(date: string) => date.slice(5).replace("-", "/")} tick={{ fontSize: 10, fill: "var(--fg-muted)" }} axisLine={false} tickLine={false} minTickGap={24} /><YAxis width={40} tickFormatter={(value: number) => formatEur(value)} tick={{ fontSize: 10, fill: "var(--fg-muted)" }} axisLine={false} tickLine={false} /><Tooltip formatter={euroTooltip} /><Area dataKey="amountEur" name="Donated per day (UTC)" type="monotone" stroke="var(--success)" fill="var(--success-soft)" strokeWidth={2} dot={{ r: 3, fill: "var(--success)" }} isAnimationActive={false} /></AreaChart></ResponsiveContainer>}
          {selected === "allocation" && <div className="flex h-full flex-col justify-center gap-4"><div className="h-16" aria-hidden><ResponsiveContainer width="100%" height="100%"><BarChart accessibilityLayer={false} data={[{ name: "Total", Projects: data.totals.projectEur, Admin: data.totals.adminEur }]} layout="vertical"><XAxis type="number" hide /><YAxis type="category" dataKey="name" hide /><Tooltip formatter={euroTooltip} /><Bar dataKey="Projects" stackId="money" fill="var(--success)" radius={[8, 0, 0, 8]} isAnimationActive={false} /><Bar dataKey="Admin" stackId="money" fill="var(--accent)" radius={[0, 8, 8, 0]} isAnimationActive={false} /></BarChart></ResponsiveContainer></div><dl className="flex justify-between gap-3 text-xs"><div className="text-success"><dt>Projects · {projectShare}%</dt><dd className="mt-1 text-base font-semibold tabular-nums">{formatEurCents(data.totals.projectEur)}</dd></div><div className="text-right"><dt className="text-fg-muted">Admin · {100 - projectShare}%</dt><dd className="mt-1 text-base font-semibold tabular-nums">{formatEurCents(data.totals.adminEur)}</dd></div></dl></div>}
        </div>
        <p className="h-8 shrink-0 text-xs text-fg-muted">{selected === "category" ? `${data.byCategory.length} ${data.byCategory.length === 1 ? "cause" : "causes"} supported` : selected === "organization" ? `${data.totals.organizations} ${data.totals.organizations === 1 ? "organization" : "organizations"} supported${data.byOrganization.length > 5 ? " · top 5 shown" : ""}` : selected === "time" ? "Your donations by day · UTC" : "Includes program shares of organization donations."}</p>
      </>}
    </div>
  );
}
