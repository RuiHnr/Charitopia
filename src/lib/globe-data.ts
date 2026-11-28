import { z } from "zod";
import { CATEGORIES, type GlobeData } from "./types.ts";
import { logoPath, sourceUrl } from "./ingestion.ts";

const url = z.string().url();
const source = url;
const lat = z.number().min(-90).max(90);
const lng = z.number().min(-180).max(180);

const organizationSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  websiteUrl: url,
  logo: z.object({ src: logoPath, source: sourceUrl }).optional(),
  headquarters: z.object({
    city: z.string().min(1), country: z.string().min(1), lat, lng,
    basis: z.object({ kind: z.enum(["distributed-office", "mailing-address"]), source: sourceUrl }).optional(),
  }),
  adminSharePct: z.number().min(0).max(100),
  adminShareSource: source,
});

const projectSchema = z.object({
  id: z.string().min(1),
  organizationId: z.string().min(1),
  title: z.string().min(1),
  country: z.string().min(1),
  lat,
  lng,
  category: z.enum(CATEGORIES),
  impactUnit: z.object({ amountEur: z.number().positive(), label: z.string().min(1), source }),
  source,
});

/** Validates the GET /api/globe payload and the seed data. */
export const globeDataSchema: z.ZodType<GlobeData> = z
  .object({
    organizations: z.array(organizationSchema),
    projects: z.array(projectSchema),
  })
  .superRefine((data, ctx) => {
    // Every project flies via its organization's headquarters, so an orphan can't be drawn.
    const organizationIds = new Set(data.organizations.map((o) => o.id));
    data.projects.forEach((p, i) => {
      if (!organizationIds.has(p.organizationId)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["projects", i, "organizationId"],
          message: `Unknown organization "${p.organizationId}"`,
        });
      }
    });
  });
