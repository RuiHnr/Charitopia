import type { Candidate } from "./ingestion.ts";
import type { ProjectDetails } from "./types.ts";

// The ingestion script stores funding as one sourced sentence, e.g.
// "EUR 47608.00 fundraising target; EUR 35708.00 raised on 2026-11-28".
const GOAL = /EUR\s+([\d.]+)\s+fundraising target/i;
const RAISED = /EUR\s+([\d.]+)\s+raised/i;

function eur(text: string, pattern: RegExp): number | null {
  const match = pattern.exec(text);
  return match?.[1] ? Number(match[1]) : null;
}

/** The card's details for one project of a stored ingestion candidate; null if the candidate doesn't hold it. */
export function toProjectDetails(candidate: Candidate, projectId: string): ProjectDetails | null {
  const project = candidate.projects.find((p) => p.id === projectId);
  if (!project) return null;
  const goal = project.goal?.value ?? "";
  return {
    projectId,
    projectUrl: project.title.source,
    // Bundled copies first, so the card works offline at the demo.
    photos: project.photos.map((p) => ({ src: p.value.localPath ?? p.value.url, credit: p.value.credit, source: p.source })),
    funding: project.progressPct && {
      progressPct: project.progressPct.value,
      raisedEur: eur(goal, RAISED),
      goalEur: eur(goal, GOAL),
      source: project.progressPct.source,
    },
  };
}
