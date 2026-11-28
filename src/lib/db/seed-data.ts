import { z } from "zod";
import { candidateSchema } from "../ingestion.ts";
import { globeDataSchema } from "../globe-data.ts";
import welthungerhilfe from "../../../data/demo/welthungerhilfe.json" with { type: "json" };
import sosWorldwide from "../../../data/demo/sos-kinderdoerfer-weltweit.json" with { type: "json" };
import germanDoctors from "../../../data/demo/german-doctors.json" with { type: "json" };
import tierschutzbund from "../../../data/demo/deutscher-tierschutzbund.json" with { type: "json" };
import sosKinderdorf from "../../../data/demo/sos-kinderdorf.json" with { type: "json" };
import primaklima from "../../../data/demo/primaklima.json" with { type: "json" };
import apopo from "../../../data/demo/apopo.json" with { type: "json" };
import animalsAsia from "../../../data/demo/animals-asia.json" with { type: "json" };
import roomToRead from "../../../data/demo/room-to-read.json" with { type: "json" };
import giveDirectly from "../../../data/demo/givedirectly.json" with { type: "json" };
import rainforestTrust from "../../../data/demo/rainforest-trust.json" with { type: "json" };
import actionAid from "../../../data/demo/actionaid.json" with { type: "json" };

/** Cached ingestion candidates, pending the human review required by scripts/seed.ts. */
// TODO(hackathon): refine representative source geotags and publisher-only photo credits after review.
// TODO(hackathon): new country pins and representative HQ offices need human review; see data/demo/REVIEW.md.
export const demoCandidates = z.array(candidateSchema).parse([
  welthungerhilfe, sosWorldwide, germanDoctors, tierschutzbund, sosKinderdorf, primaklima,
  apopo, animalsAsia, roomToRead, giveDirectly, rainforestTrust, actionAid,
]);

/** Compact globe projection; full photos, funding snapshots and sources remain in ingestion_records. */
export const seedData = globeDataSchema.parse({
  organizations: demoCandidates.map(({ organization: o }) => ({
    id: o.id,
    name: o.name.value,
    websiteUrl: o.websiteUrl.value,
    ...(o.logo ? { logo: { src: o.logo.value.localPath, source: o.logo.source } } : {}),
    headquarters: {
      ...o.headquarters.value,
      ...(o.headquartersBasis ? { basis: { kind: o.headquartersBasis.value, source: o.headquartersBasis.source } } : {}),
    },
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
