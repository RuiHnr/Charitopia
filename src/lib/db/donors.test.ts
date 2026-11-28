import { after, test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createTestDatabase, forestsCandidate, schoolsCandidate, seedCandidates } from "./test-db.ts";

// donors.ts reads DATABASE_URL when it first loads, so point it at a temp DB before importing.
const testDb = await createTestDatabase();
process.env.DATABASE_URL = testDb.url;
const { getDonorState, resetDonor, sendDonations, topUpWallet } = await import("./donors.ts");
const { getDonorProfile, saveDonorProfile } = await import("./donor-profile.ts");
// Schools for All (admin share 8%) runs schools-for-all-chikwawa; Forests Now (20%) runs forests-now-kenya.
await seedCandidates(testDb.db, schoolsCandidate(), forestsCandidate());
after(() => testDb.cleanup());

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

test("a new donor starts with a €50 wallet and no funded projects", async () => {
  assert.deepEqual(await getDonorState("new-donor"), { walletEur: 50, fundedProjectIds: [] });
});

test("each top-up adds €50 to the wallet", async () => {
  assert.deepEqual(await topUpWallet("topping-donor"), { walletEur: 100, fundedProjectIds: [] });
  assert.deepEqual(await topUpWallet("topping-donor"), { walletEur: 150, fundedProjectIds: [] });
  assert.deepEqual(await getDonorState("topping-donor"), { walletEur: 150, fundedProjectIds: [] });
});

test("sending debits the wallet and marks only project donations as funded projects", async () => {
  const result = await sendDonations("sending-donor", {
    items: [
      { projectId: "schools-for-all-chikwawa", amountEur: 20 },
      { projectId: "schools-for-all-chikwawa", amountEur: 5 },
      { organizationId: "forests-now", amountEur: 10 },
    ],
  });
  // €50 − (€20 + €5 + €10) = €15; the whole-organization donation funds no single project.
  assert.deepEqual(result, { ok: true, state: { walletEur: 15, fundedProjectIds: ["schools-for-all-chikwawa"] } });
  assert.deepEqual(await getDonorState("sending-donor"), { walletEur: 15, fundedProjectIds: ["schools-for-all-chikwawa"] });
});

test("a later send spends what an earlier send left", async () => {
  await sendDonations("repeat-donor", { items: [{ projectId: "forests-now-kenya", amountEur: 30 }] });
  assert.deepEqual(await sendDonations("repeat-donor", { items: [{ projectId: "forests-now-kenya", amountEur: 25 }] }), {
    ok: false,
    code: "insufficient_balance",
  });
  assert.deepEqual(await sendDonations("repeat-donor", { items: [{ projectId: "schools-for-all-chikwawa", amountEur: 20 }] }), {
    ok: true,
    state: { walletEur: 0, fundedProjectIds: ["forests-now-kenya", "schools-for-all-chikwawa"] },
  });
});

test("an allocation larger than the wallet is rejected and nothing is sent", async () => {
  const result = await sendDonations("overspending-donor", {
    items: [
      { projectId: "schools-for-all-chikwawa", amountEur: 30 },
      { organizationId: "forests-now", amountEur: 25 },
    ],
  });
  assert.deepEqual(result, { ok: false, code: "insufficient_balance" });
  assert.deepEqual(await getDonorState("overspending-donor"), { walletEur: 50, fundedProjectIds: [] });
});

test("an allocation with an unknown project or organization is rejected and nothing is sent", async () => {
  for (const unknown of [{ projectId: "nowhere-1", amountEur: 5 }, { organizationId: "nobody", amountEur: 5 }]) {
    const result = await sendDonations("confused-donor", {
      items: [{ projectId: "schools-for-all-chikwawa", amountEur: 10 }, unknown],
    });
    assert.deepEqual(result, { ok: false, code: "unknown_target" });
  }
  assert.deepEqual(await getDonorState("confused-donor"), { walletEur: 50, fundedProjectIds: [] });
});

test("the demo reset forgets the donor's donations, top-ups and archetype", async () => {
  await saveDonorProfile("resetting-donor", [
    { category: "health", placedAt: 1 },
    { category: "health", placedAt: 2 },
    { category: "animals", placedAt: 3 },
    { category: "animals", placedAt: 4 },
    { category: "education", placedAt: 5 },
  ]);
  await topUpWallet("resetting-donor");
  await sendDonations("resetting-donor", { items: [{ projectId: "forests-now-kenya", amountEur: 20 }] });
  assert.deepEqual(await getDonorState("resetting-donor"), { walletEur: 80, fundedProjectIds: ["forests-now-kenya"] });

  assert.deepEqual(await resetDonor("resetting-donor"), { walletEur: 50, fundedProjectIds: [] });
  assert.deepEqual(await getDonorState("resetting-donor"), { walletEur: 50, fundedProjectIds: [] });
  assert.equal(await getDonorProfile("resetting-donor"), null);
});

test("resetting one donor leaves other donors untouched", async () => {
  await sendDonations("bystander-donor", { items: [{ projectId: "forests-now-kenya", amountEur: 10 }] });
  await resetDonor("other-donor");
  assert.deepEqual(await getDonorState("bystander-donor"), { walletEur: 40, fundedProjectIds: ["forests-now-kenya"] });
});
