import { readFile, writeFile } from "node:fs/promises";
import { parseArgs } from "node:util";
import { createInterface } from "node:readline/promises";
import { extractOrganization } from "../src/lib/ai.ts";
import { parseCandidate, reviewCandidate, sourceUrl } from "../src/lib/ingestion.ts";

async function main() {
  const { values, positionals } = parseArgs({ allowPositionals: true, options: {
    "source-url": { type: "string" }, candidate: { type: "string" }, output: { type: "string" },
  } });
  const input = positionals[0];
  if (positionals.length > 1 || (!input && !values.candidate) || (input && values.candidate)) {
    throw new Error("Usage: node --env-file-if-exists=.env.local scripts/ingest.ts <URL|file.pdf|file.txt> [--source-url URL] [--output candidate.json]\nOr: node --env-file-if-exists=.env.local scripts/ingest.ts --candidate candidate.json");
  }
  const extract = async () => {
    if (values.candidate) return readFile(values.candidate, "utf8");
    const remote = /^https?:\/\//.test(input!);
    const source = sourceUrl.parse(values["source-url"] ?? (remote ? input : undefined));
    let bytes: Buffer;
    let pdf = input!.toLowerCase().endsWith(".pdf");
    if (remote) {
      try {
        const response = await fetch(sourceUrl.parse(input), { signal: AbortSignal.timeout(20_000) });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        if (Number(response.headers.get("content-length")) > 20_000_000) throw new Error("Document exceeds 20 MB");
        bytes = Buffer.from(await response.arrayBuffer());
        pdf ||= (response.headers.get("content-type") ?? "").includes("application/pdf");
      } catch (error) {
        console.error("Source fetch failed:", error instanceof Error ? error.message : "Unknown error");
        throw new Error("Could not fetch the source (timeout, network error, or oversized document). Retry or use a local file with --source-url.");
      }
    } else bytes = await readFile(input!);
    if (bytes.length > 20_000_000) throw new Error("Document exceeds 20 MB. Use a smaller report excerpt.");
    const text = await extractOrganization(pdf ? { sourceUrl: source, pdf: bytes.toString("base64") } : { sourceUrl: source, text: bytes.toString("utf8") });
    const candidate = parseCandidate(text);
    if (values.output) await writeFile(values.output, JSON.stringify(candidate, null, 2), { flag: "wx" });
    return text;
  };
  // Validate/extract before opening the DB, including on invalid cached candidates.
  const candidate = parseCandidate(await extract());
  const { db } = await import("../src/lib/db/client.ts");
  const { ingestionStore } = await import("../src/lib/db/ingestion.ts");
  const store = ingestionStore(db);
  const result = await reviewCandidate({
    extract: async () => JSON.stringify(candidate), ...store,
    approve: async (diff) => {
      console.info(diff);
      if (!process.stdin.isTTY) { console.info("Interactive approval required. No records changed."); return false; }
      const terminal = createInterface({ input: process.stdin, output: process.stdout });
      try { return await terminal.question('Type "approve" to write these records: ') === "approve"; }
      finally { terminal.close(); }
    },
  });
  console.info(result === "saved" ? "Reviewed records saved." : "Cancelled. No records changed.");
}

main().catch((error: unknown) => {
  console.error("Ingestion failed:", error instanceof Error ? error.message : "Unknown error");
  process.exitCode = 1;
});
