// Replay the cached candidates through the same human review gate as online ingestion.
import { createInterface } from "node:readline/promises";
import { reviewCandidate } from "../src/lib/ingestion.ts";
import { demoCandidates } from "../src/lib/db/seed-data.ts";

async function main() {
  // A non-interactive setup/build must never turn unreviewed evidence into approved records.
  if (!process.stdin.isTTY) {
    throw new Error("Interactive human review required. Run pnpm db:seed in a terminal; read data/demo/REVIEW.md first. No records changed.");
  }
  const { db } = await import("../src/lib/db/client.ts");
  const { ingestionStore } = await import("../src/lib/db/ingestion.ts");
  const terminal = createInterface({ input: process.stdin, output: process.stdout });
  try {
    for (const candidate of demoCandidates) {
      const result = await reviewCandidate({
        extract: async () => JSON.stringify(candidate),
        ...ingestionStore(db),
        approve: async (diff) => {
          console.info(diff);
          return await terminal.question('Type "approve" to save this organization, or anything else to stop: ') === "approve";
        },
      });
      if (result === "cancelled") {
        console.info("Stopped. Previously approved organizations remain saved; this organization was not changed.");
        return;
      }
    }
    const projectCount = demoCandidates.reduce((total, candidate) => total + candidate.projects.length, 0);
    console.info(`Saved the reviewed demo dataset: ${demoCandidates.length} organizations, ${projectCount} projects. Existing unrelated records were retained.`);
  } finally {
    terminal.close();
  }
}

main().catch((error: unknown) => {
  console.error("Demo seed failed:", error instanceof Error ? error.message : "Unknown error");
  process.exitCode = 1;
});
