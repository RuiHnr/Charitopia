import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";

test("the wallet loads before the donor profile schema upgrade", () => {
  const script = `
    import { createClient } from "@libsql/client";
    import { mkdtempSync, rmSync } from "node:fs";
    import { tmpdir } from "node:os";
    import { join } from "node:path";

    const directory = mkdtempSync(join(tmpdir(), "charitopia-wallet-"));
    try {
      process.env.DATABASE_URL = \`file:\${join(directory, "legacy.db")}\`;
      const client = createClient({ url: process.env.DATABASE_URL });
      await client.executeMultiple(\`
        CREATE TABLE donors (
          id TEXT PRIMARY KEY NOT NULL,
          top_up_eur REAL DEFAULT 0 NOT NULL,
          created_at INTEGER NOT NULL
        );
        CREATE TABLE donations (
          id TEXT PRIMARY KEY NOT NULL,
          donor_id TEXT NOT NULL,
          project_id TEXT,
          organization_id TEXT NOT NULL,
          amount_eur REAL NOT NULL,
          admin_share_pct REAL NOT NULL,
          created_at INTEGER NOT NULL
        );
      \`);
      client.close();
      const { getDonorState } = await import("./donors.ts");
      const state = await getDonorState("legacy-donor");
      process.stdout.write(JSON.stringify(state));
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  `;

  // The child process isolates the database URL before the module-level client is created.
  const output = execFileSync(process.execPath, ["--input-type=module", "--eval", script], {
    cwd: import.meta.dirname,
    encoding: "utf8",
  });

  assert.deepEqual(JSON.parse(output), { walletEur: 50, fundedProjectIds: [] });
});
