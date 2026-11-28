import { z } from "zod";
import profiles from "../../data/demo/organization-profiles.json" with { type: "json" };

/** Editorial English summaries of official pages, cached alongside the offline ingestion dataset. */
export const organizationProfiles = z.record(z.object({
  description: z.string().trim().min(1),
  source: z.string().url().refine((url) => /^https?:\/\//.test(url)),
})).parse(profiles);
