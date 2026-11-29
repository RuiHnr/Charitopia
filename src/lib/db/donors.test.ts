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

  assert.deepEqual(JSON.parse(output), { walletEur: 50, givenByProjectEur: {}, givenByOrganizationEur: {} });
});

test("a new donor starts with a €50 wallet and no funded projects", async () => {
  assert.deepEqual(await getDonorState("new-donor"), { walletEur: 50, givenByProjectEur: {}, givenByOrganizationEur: {} });
});

test("each top-up adds €50 to the wallet", async () => {
  assert.deepEqual(await topUpWallet("topping-donor"), { walletEur: 100, givenByProjectEur: {}, givenByOrganizationEur: {} });
  assert.deepEqual(await topUpWallet("topping-donor"), { walletEur: 150, givenByProjectEur: {}, givenByOrganizationEur: {} });
  assert.deepEqual(await getDonorState("topping-donor"), { walletEur: 150, givenByProjectEur: {}, givenByOrganizationEur: {} });
});

test("sending debits the wallet and tracks euros per project (project donations only) and per organization (all of them)", async () => {
  const result = await sendDonations("sending-donor", {
    items: [
      { projectId: "schools-for-all-chikwawa", amountEur: 20 },
      { projectId: "schools-for-all-chikwawa", amountEur: 5 },
      { organizationId: "forests-now", amountEur: 10 },
    ],
  });
  // €50 − (€20 + €5 + €10) = €15. The whole-organization donation counts for Forests Now but for no project.
  const state = {
    walletEur: 15,
    givenByProjectEur: { "schools-for-all-chikwawa": 25 },
    givenByOrganizationEur: { "schools-for-all": 25, "forests-now": 10 },
  };
  assert.deepEqual(result, { ok: true, state });
  assert.deepEqual(await getDonorState("sending-donor"), state);
});

test("a later send spends what an earlier send left", async () => {
  await sendDonations("repeat-donor", { items: [{ projectId: "forests-now-kenya", amountEur: 30 }] });
  assert.deepEqual(await sendDonations("repeat-donor", { items: [{ projectId: "forests-now-kenya", amountEur: 25 }] }), {
    ok: false,
    code: "insufficient_balance",
  });
  assert.deepEqual(await sendDonations("repeat-donor", { items: [{ projectId: "schools-for-all-chikwawa", amountEur: 20 }] }), {
    ok: true,
    state: {
      walletEur: 0,
      givenByProjectEur: { "forests-now-kenya": 30, "schools-for-all-chikwawa": 20 },
      givenByOrganizationEur: { "forests-now": 30, "schools-for-all": 20 },
    },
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
  assert.deepEqual(await getDonorState("overspending-donor"), { walletEur: 50, givenByProjectEur: {}, givenByOrganizationEur: {} });
});

test("an allocation with an unknown project or organization is rejected and nothing is sent", async () => {
  for (const unknown of [{ projectId: "nowhere-1", amountEur: 5 }, { organizationId: "nobody", amountEur: 5 }]) {
    const result = await sendDonations("confused-donor", {
      items: [{ projectId: "schools-for-all-chikwawa", amountEur: 10 }, unknown],
    });
    assert.deepEqual(result, { ok: false, code: "unknown_target" });
  }
  assert.deepEqual(await getDonorState("confused-donor"), { walletEur: 50, givenByProjectEur: {}, givenByOrganizationEur: {} });
});

test("the demo reset forgets the donor's donations, top-ups and archetype", async () => {
  await saveDonorProfile("resetting-donor", [
    { category: "health", lat: 48.1, lng: 11.6, placedAt: 1 },
    { category: "health", lat: 48.1, lng: 11.6, placedAt: 2 },
    { category: "animals", lat: 48.1, lng: 11.6, placedAt: 3 },
    { category: "animals", lat: 48.1, lng: 11.6, placedAt: 4 },
    { category: "education", lat: 48.1, lng: 11.6, placedAt: 5 },
  ]);
  await topUpWallet("resetting-donor");
  await sendDonations("resetting-donor", { items: [{ projectId: "forests-now-kenya", amountEur: 20 }] });
  assert.deepEqual(await getDonorState("resetting-donor"), {
    walletEur: 80,
    givenByProjectEur: { "forests-now-kenya": 20 },
    givenByOrganizationEur: { "forests-now": 20 },
  });

  assert.deepEqual(await resetDonor("resetting-donor"), { walletEur: 50, givenByProjectEur: {}, givenByOrganizationEur: {} });
  assert.deepEqual(await getDonorState("resetting-donor"), { walletEur: 50, givenByProjectEur: {}, givenByOrganizationEur: {} });
  assert.equal(await getDonorProfile("resetting-donor"), null);
});

test("resetting one donor leaves other donors untouched", async () => {
  await sendDonations("bystander-donor", { items: [{ projectId: "forests-now-kenya", amountEur: 10 }] });
  await resetDonor("other-donor");
  assert.deepEqual(await getDonorState("bystander-donor"), {
    walletEur: 40,
    givenByProjectEur: { "forests-now-kenya": 10 },
    givenByOrganizationEur: { "forests-now": 10 },
  });
});
