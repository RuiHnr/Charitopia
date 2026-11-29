import { formatPct } from "@/lib/format";

/** The project share as a green pill: the same on the side panel's tiles and the detail cards. */
export function ProjectSharePill({ projectSharePct }: { projectSharePct: number }) {
  return (
    <span className="rounded-full bg-success-soft px-2.5 py-0.5 text-xs font-medium whitespace-nowrap text-success tabular-nums">
      {formatPct(projectSharePct)} to projects
    </span>
  );
}
