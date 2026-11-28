import { randomUUID } from "node:crypto";
import { eq, inArray } from "drizzle-orm";
import type { db as database } from "./client.ts";
import { organizations, projects, ingestionRecords } from "./schema.ts";
import type { Candidate } from "../ingestion.ts";

function rows(candidate: Candidate) {
  const o = candidate.organization;
  return {
    organization: {
      id: o.id, name: o.name.value, websiteUrl: o.websiteUrl.value,
      ...(o.logo ? { logoPath: o.logo.value.localPath, logoSource: o.logo.source } : {}),
      hqCity: o.headquarters.value.city, hqCountry: o.headquarters.value.country,
      hqLat: o.headquarters.value.lat, hqLng: o.headquarters.value.lng,
      ...(o.headquartersBasis ? { hqBasis: o.headquartersBasis.value, hqBasisSource: o.headquartersBasis.source } : {}),
      adminSharePct: o.administrationPct.value + o.fundraisingPct.value,
      adminShareSource: o.administrationPct.source,
    },
    projects: candidate.projects.map((p) => ({
      id: p.id, organizationId: o.id, title: p.title.value, ...p.location.value,
      category: p.category.value, impactAmountEur: p.impactUnit.value.amountEur,
      impactLabel: p.impactUnit.value.label, impactSource: p.impactUnit.source, source: p.title.source,
    })),
  };
}

export function ingestionStore(db: typeof database) {
  let reviewedSnapshot: string | undefined;
  async function snapshot(candidate: Candidate, reader: Pick<typeof database, "select"> = db) {
    return JSON.stringify({
      organization: await reader.select().from(organizations).where(eq(organizations.id, candidate.organization.id)),
      projects: await reader.select().from(projects).where(inArray(projects.id, candidate.projects.map((p) => p.id))).orderBy(projects.id),
      evidence: await reader.select().from(ingestionRecords).where(eq(ingestionRecords.organizationId, candidate.organization.id)).orderBy(ingestionRecords.id),
    });
  }
  return {
    async preview(candidate: Candidate) {
      reviewedSnapshot = await snapshot(candidate);
      return `Existing records (-):\n${JSON.stringify(JSON.parse(reviewedSnapshot), null, 2)}\n\nProposed records (+):\n${JSON.stringify(rows(candidate), null, 2)}\n\nFull sourced evidence (+):\n${JSON.stringify(candidate, null, 2)}\n\nOnly listed IDs are inserted or updated. Other projects remain unchanged.`;
    },
    async write(candidate: Candidate) {
      if (!reviewedSnapshot) throw new Error("Review the candidate before writing.");
      await db.transaction(async (tx) => {
        if (await snapshot(candidate, tx) !== reviewedSnapshot) throw new Error("Records changed since review. Run ingestion again to review the new diff.");
        const data = rows(candidate);
        for (const p of data.projects) {
          const [existing] = await tx.select().from(projects).where(eq(projects.id, p.id));
          if (existing && existing.organizationId !== data.organization.id) throw new Error(`Project ID ${p.id} belongs to another organization. Choose a unique ID.`);
        }
        await tx.insert(organizations).values(data.organization).onConflictDoUpdate({ target: organizations.id, set: data.organization });
        for (const p of data.projects) await tx.insert(projects).values(p).onConflictDoUpdate({ target: projects.id, set: p });
        const evidence = { id: randomUUID(), organizationId: data.organization.id, candidateJson: JSON.stringify(candidate) };
        await tx.insert(ingestionRecords).values(evidence);
      });
      reviewedSnapshot = undefined;
    },
  };
}
