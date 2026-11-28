import { desc, eq, sql } from "drizzle-orm";
import { parseCandidate } from "../ingestion.ts";
import { toProjectDetails } from "../project-details.ts";
import type { GlobeData, ProjectDetails } from "../types.ts";
import { db } from "./client.ts";
import { organizationFromRow, projectFromRow } from "./rows.ts";
import { ingestionRecords, organizations, projects } from "./schema.ts";

export async function getGlobeData(): Promise<GlobeData> {
  const [organizationRows, projectRows] = await Promise.all([
    db.select().from(organizations),
    db.select().from(projects),
  ]);
  return {
    organizations: organizationRows.map(organizationFromRow),
    projects: projectRows.map(projectFromRow),
  };
}

/** Null when the project is unknown or no reviewed evidence holds it. */
export async function getProjectDetails(projectId: string): Promise<ProjectDetails | null> {
  const [project] = await db.select({ organizationId: projects.organizationId }).from(projects).where(eq(projects.id, projectId));
  if (!project) return null;
  // Each re-ingestion appends a record; rowid order is insertion order, so the newest evidence wins.
  const records = await db
    .select({ candidateJson: ingestionRecords.candidateJson })
    .from(ingestionRecords)
    .where(eq(ingestionRecords.organizationId, project.organizationId))
    .orderBy(desc(sql`rowid`));
  for (const record of records) {
    try {
      const details = toProjectDetails(parseCandidate(record.candidateJson), projectId);
      if (details) return details;
    } catch (err) {
      console.error(`Skipping an unreadable ingestion record for ${project.organizationId}`, err);
    }
  }
  return null;
}
