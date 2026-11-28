import { projectImages } from "./project-images.ts";
import type { Candidate } from "./ingestion.ts";
import type { ProjectDetails } from "./types.ts";

// The ingestion script stores funding as one sourced sentence, e.g.
// "EUR 47608.00 fundraising target; EUR 35708.00 raised on 2026-11-28".
const GOAL = /EUR\s+([\d.]+)\s+fundraising target/i;
const RAISED = /EUR\s+([\d.]+)\s+raised/i;

function parseEurAmount(text: string, pattern: RegExp): number | null {
  const match = pattern.exec(text);
  return match?.[1] ? Number(match[1]) : null;
}

/** The card's details for one project of a stored ingestion candidate; null if the candidate doesn't hold it. */
export function toProjectDetails(candidate: Candidate, projectId: string): ProjectDetails | null {
  const project = candidate.projects.find((p) => p.id === projectId);
  if (!project) return null;
  const goal = project.goal?.value ?? "";
  // Reviewed offline enrichment also serves older ingestion records, without rewriting the DB.
  const cachedPhoto = projectImages.find((photo) => photo.projectId === projectId);
  const photos = project.photos.length ? project.photos.map((p) => ({ src: p.value.localPath ?? p.value.url, credit: p.value.credit, source: p.source }))
    : cachedPhoto ? [{ src: cachedPhoto.localPath, credit: cachedPhoto.credit, source: cachedPhoto.source }] : [];
  return {
    projectId,
    // Bundled copies first, so the card works offline at the demo.
    photos,
    funding: project.progressPct && {
      progressPct: project.progressPct.value,
      raisedEur: parseEurAmount(goal, RAISED),
      goalEur: parseEurAmount(goal, GOAL),
      source: project.progressPct.source,
    },
  };
}
