import { z } from "zod";
import manifest from "../../data/demo/project-images.json" with { type: "json" };
import { sourceUrl } from "./ingestion.ts";

/** Offline image evidence, also used to enrich ingestion records created before image coverage. */
export const projectImages = z.object({ images: z.array(z.object({
  projectId: z.string().min(1),
  url: sourceUrl,
  localPath: z.string().regex(/^\/demo\/[a-z0-9-]+\.(?:png|jpe?g|webp)$/),
  source: sourceUrl,
  credit: z.string().min(1),
  sha256: z.string().regex(/^[a-f0-9]{64}$/),
})) }).parse(manifest).images;
