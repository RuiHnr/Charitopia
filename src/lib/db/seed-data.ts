import { z } from "zod";
import { candidateSchema } from "../ingestion.ts";
import { globeDataSchema } from "../globe-data.ts";
import welthungerhilfe from "../../../data/demo/welthungerhilfe.json" with { type: "json" };
import sosWorldwide from "../../../data/demo/sos-kinderdoerfer-weltweit.json" with { type: "json" };
import germanDoctors from "../../../data/demo/german-doctors.json" with { type: "json" };
import tierschutzbund from "../../../data/demo/deutscher-tierschutzbund.json" with { type: "json" };
import sosKinderdorf from "../../../data/demo/sos-kinderdorf.json" with { type: "json" };
import primaklima from "../../../data/demo/primaklima.json" with { type: "json" };

/** Cached ingestion candidates, pending the human review required by scripts/seed.ts. */
// TODO(hackathon): refine representative source geotags and publisher-only photo credits after review.
export const demoCandidates = z.array(candidateSchema).parse([
  welthungerhilfe, sosWorldwide, germanDoctors, tierschutzbund, sosKinderdorf, primaklima,
]);

/** Compact globe projection; full photos, funding snapshots and sources remain in ingestion_records. */
export const seedData = globeDataSchema.parse({
  organizations: demoCandidates.map(({ organization: o }) => ({
    id: o.id,
    name: o.name.value,
    websiteUrl: o.websiteUrl.value,
    headquarters: o.headquarters.value,
    adminSharePct: Number((o.administrationPct.value + o.fundraisingPct.value).toFixed(2)),
    adminShareSource: o.administrationPct.source,
  })),
  projects: demoCandidates.flatMap(({ organization, projects }) => projects.map((p) => ({
    id: p.id,
    organizationId: organization.id,
    title: p.title.value,
    ...p.location.value,
    category: p.category.value,
    impactUnit: { ...p.impactUnit.value, source: p.impactUnit.source },
    source: p.title.source,
  }))),
});
