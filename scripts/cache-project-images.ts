import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { projectImages } from "../src/lib/project-images.ts";

// No runtime downloads: only this explicit offline preparation step accesses image hosts.
const download = process.argv.slice(2);
if (download.some((arg) => arg !== "--download-missing")) throw new Error("Usage: node scripts/cache-project-images.ts [--download-missing]");
const seen = new Set<string>();
for (const image of projectImages) {
  if (seen.has(image.localPath)) continue;
  seen.add(image.localPath);
  const path = new URL(`../public${image.localPath}`, import.meta.url);
  let bytes: Uint8Array;
  try {
    bytes = await readFile(path);
  } catch (error) {
    if (!(error instanceof Error && "code" in error && error.code === "ENOENT") || !download.length) throw error;
    const response = await fetch(image.url, { signal: AbortSignal.timeout(20_000) });
    if (!response.ok) throw new Error(`Image request failed (${response.status}): ${image.url}`);
    bytes = new Uint8Array(await response.arrayBuffer());
    if (bytes.byteLength > 10_000_000) throw new Error(`Image exceeds 10 MB: ${image.url}`);
    if (createHash("sha256").update(bytes).digest("hex") !== image.sha256) throw new Error(`Source changed; review before caching: ${image.url}`);
    await writeFile(path, bytes, { flag: "wx" });
  }
  if (createHash("sha256").update(bytes).digest("hex") !== image.sha256) throw new Error(`Cached image differs from reviewed evidence: ${image.localPath}`);
}
process.stdout.write(`Verified ${seen.size} cached images for ${projectImages.length} projects.\n`);
