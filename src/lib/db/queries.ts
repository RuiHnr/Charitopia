import type { GlobeData } from "../types.ts";
import { db } from "./client.ts";
import { organizationFromRow, projectFromRow } from "./rows.ts";
import { organizations, projects } from "./schema.ts";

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
