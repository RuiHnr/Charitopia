// Fills the local SQLite file with the tracer-bullet seed. Run `pnpm db:setup` (creates tables, then seeds).
import { db } from "../src/lib/db/client.ts";
import { organizationToRow, projectToRow } from "../src/lib/db/rows.ts";
import { organizations, projects } from "../src/lib/db/schema.ts";
import { seedData } from "../src/lib/db/seed-data.ts";
import { globeDataSchema } from "../src/lib/globe-data.ts";

const data = globeDataSchema.parse(seedData);

await db.transaction(async (tx) => {
  await tx.delete(projects);
  await tx.delete(organizations);
  await tx.insert(organizations).values(data.organizations.map(organizationToRow));
  await tx.insert(projects).values(data.projects.map(projectToRow));
});

console.info(`Seeded ${data.organizations.length} organizations and ${data.projects.length} projects.`);
