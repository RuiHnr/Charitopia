import { readFile } from "node:fs/promises";
import { z } from "zod";

export type IngestionDocument = { sourceUrl: string; text: string } | { sourceUrl: string; pdf: string };

/** The single server-side boundary for Claude. Offline ingestion only. */
export async function extractOrganization(document: IngestionDocument): Promise<string> {
  const key = process.env.ANTHROPIC_API_KEY;
  const model = process.env.ANTHROPIC_MODEL;
  if (!key || !model) throw new Error("Set ANTHROPIC_API_KEY and ANTHROPIC_MODEL in .env.local before ingestion.");
  const prompt = await readFile(new URL("../../prompts/ingest-organization.md", import.meta.url), "utf8");
  const content = "pdf" in document
    ? [{ type: "document", source: { type: "base64", media_type: "application/pdf", data: document.pdf } }, { type: "text", text: `Source URL: ${document.sourceUrl}` }]
    : [{ type: "text", text: `Source URL: ${document.sourceUrl}\n\n${document.text}` }];
  try {
    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST", signal: AbortSignal.timeout(60_000),
      headers: { "content-type": "application/json", "x-api-key": key, "anthropic-version": "2023-06-01" },
      body: JSON.stringify({ model, max_tokens: 12000, system: prompt, messages: [{ role: "user", content }] }),
    });
    if (!response.ok) throw new Error(`Claude returned HTTP ${response.status}`);
    const body = z.object({ stop_reason: z.literal("end_turn"), content: z.array(z.object({ type: z.literal("text"), text: z.string() })) }).parse(await response.json());
    return body.content.map((block) => block.text).join("");
  } catch (error) {
    console.error("Claude ingestion request failed:", error instanceof Error ? error.message : "Unknown error");
    throw new Error("Claude could not finish extraction (API error, timeout, or incomplete response). No records were changed. Retry later, or review a previously saved candidate with --candidate.");
  }
}
