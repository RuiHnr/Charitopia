import { z } from "zod";
import { CATEGORIES } from "./types.ts";

export const sourceUrl = z.string().url().refine((url) => /^https?:\/\//.test(url), "Use an HTTP(S) source URL");
const label = z.string().trim().min(1);
const id = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
const pct = z.number().min(0).max(100);
const fact = <T extends z.ZodTypeAny>(value: T) => z.object({ value, source: sourceUrl }).strict();
const location = z.object({ city: label, country: label, lat: z.number().min(-90).max(90), lng: z.number().min(-180).max(180) }).strict();
export const logoPath = z.string().regex(/^\/demo\/logos\/[a-z0-9-]+\.(?:png|jpe?g|webp)$/);
export const candidateSchema = z.object({
  organization: z.object({
    id,
    name: fact(label),
    websiteUrl: fact(sourceUrl),
    logo: fact(z.object({ url: sourceUrl, localPath: logoPath }).strict()).optional(),
    headquarters: fact(location),
    headquartersBasis: fact(z.enum(["distributed-office", "mailing-address"])).optional(),
    administrationPct: fact(pct),
    fundraisingPct: fact(pct),
    programPct: fact(pct),
    // Some reports separate commercial/asset-management expenses from program work.
    otherPct: fact(pct).optional(),
    seal: fact(label).nullable(),
    annualReportUrl: fact(sourceUrl).nullable(),
  }).strict(),
  projects: z.array(z.object({
    id,
    title: fact(label),
    location: fact(location.omit({ city: true })),
    category: fact(z.enum(CATEGORIES)),
    goal: fact(label).nullable(),
    progressPct: fact(pct).nullable(),
    status: fact(z.enum(["planned", "active", "completed", "paused"])).nullable(),
    impactUnit: fact(z.object({ amountEur: z.number().positive(), label }).strict()),
    photos: z.array(fact(z.object({
      url: sourceUrl,
      credit: label,
      // Only cached, bundled assets use this; the original source URL stays available for review.
      localPath: z.string().regex(/^\/demo\/[a-z0-9-]+\.(?:png|jpe?g|webp)$/).optional(),
    }).strict())),
  }).strict()).min(1),
}).strict().superRefine((data, ctx) => {
  const org = data.organization;
  if (org.administrationPct.value + org.fundraisingPct.value > 100) {
    ctx.addIssue({ code: "custom", path: ["organization"], message: "Combined admin share cannot exceed 100" });
  }
  if (Math.abs(org.administrationPct.value + org.fundraisingPct.value + org.programPct.value + (org.otherPct?.value ?? 0) - 100) > 1) {
    ctx.addIssue({ code: "custom", path: ["organization"], message: "Cost percentages must total 100 (within rounding tolerance of 1)" });
  }
  if (new Set(data.projects.map((p) => p.id)).size !== data.projects.length) {
    ctx.addIssue({ code: "custom", path: ["projects"], message: "Project IDs must be unique" });
  }
});
export type Candidate = z.infer<typeof candidateSchema>;

export function parseCandidate(text: string): Candidate {
  try {
    return candidateSchema.parse(JSON.parse(text));
  } catch (error) {
    const detail = error instanceof z.ZodError
      ? error.issues.map((issue) => `${issue.path.join(".")}: ${issue.message}`).join("; ")
      : "Expected a JSON object without markdown fences";
    throw new Error(`Invalid candidate: ${detail}`);
  }
}

export async function reviewCandidate(ports: {
  extract: () => Promise<string>;
  preview: (candidate: Candidate) => Promise<string>;
  approve: (diff: string) => Promise<boolean>;
  write: (candidate: Candidate) => Promise<void>;
}): Promise<"saved" | "cancelled"> {
  const candidate = parseCandidate(await ports.extract());
  const diff = await ports.preview(candidate);
  if (!(await ports.approve(diff))) return "cancelled";
  await ports.write(candidate);
  return "saved";
}
