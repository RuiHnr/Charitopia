import { after, test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createTestDatabase, forestsCandidate, schoolsCandidate, seedCandidates } from "./test-db.ts";

// donors.ts reads DATABASE_URL when it first loads, so point it at a temp DB before importing.
const testDb = await createTestDatabase();
process.env.DATABASE_URL = testDb.url;
const { getDonorState, getPaidDonations, resetDonor, sendDonations } = await import("./donors.ts");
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

  assert.deepEqual(JSON.parse(output), { givenTotalEur: 0, givenByProjectEur: {}, givenByOrganizationEur: {} });
});

test("a new donor has given nothing yet", async () => {
  assert.deepEqual(await getDonorState("new-donor"), { givenTotalEur: 0, givenByProjectEur: {}, givenByOrganizationEur: {} });
});

test("sending tracks euros in total, per project (project donations only) and per organization (all of them)", async () => {
  const result = await sendDonations("sending-donor", {
    items: [
      { projectId: "schools-for-all-chikwawa", amountEur: 20 },
      { projectId: "schools-for-all-chikwawa", amountEur: 5 },
      { organizationId: "forests-now", amountEur: 10 },
    ],
  });
  // The whole-organization donation counts for Forests Now but for no project.
  const state = {
    givenTotalEur: 35,
    givenByProjectEur: { "schools-for-all-chikwawa": 25 },
    givenByOrganizationEur: { "schools-for-all": 25, "forests-now": 10 },
  };
  assert.deepEqual(result, { ok: true, state });
  assert.deepEqual(await getDonorState("sending-donor"), state);
});

test("there is no balance: the donor pays at send, so any number of sends goes through", async () => {
  await sendDonations("repeat-donor", { items: [{ projectId: "forests-now-kenya", amountEur: 300 }] });
  assert.deepEqual(await sendDonations("repeat-donor", { items: [{ projectId: "schools-for-all-chikwawa", amountEur: 250 }] }), {
    ok: true,
    state: {
      givenTotalEur: 550,
      givenByProjectEur: { "forests-now-kenya": 300, "schools-for-all-chikwawa": 250 },
      givenByOrganizationEur: { "forests-now": 300, "schools-for-all": 250 },
    },
  });
});

test("a custom coin's whole-euro amount (not a multiple of 5) is sent as is", async () => {
  const result = await sendDonations("custom-donor", { items: [{ projectId: "forests-now-kenya", amountEur: 7 }] });
  assert.ok(result.ok);
  assert.equal((await getDonorState("custom-donor")).givenTotalEur, 7);
});

test("an allocation with an unknown project or organization is rejected and nothing is sent", async () => {
  for (const unknown of [{ projectId: "nowhere-1", amountEur: 5 }, { organizationId: "nobody", amountEur: 5 }]) {
    const result = await sendDonations("confused-donor", {
      items: [{ projectId: "schools-for-all-chikwawa", amountEur: 10 }, unknown],
    });
    assert.deepEqual(result, { ok: false, code: "unknown_target" });
  }
  assert.deepEqual(await getDonorState("confused-donor"), { givenTotalEur: 0, givenByProjectEur: {}, givenByOrganizationEur: {} });
});

test("the demo reset forgets the donor's donations and archetype", async () => {
  await saveDonorProfile("resetting-donor", [
    { category: "health", lat: 48.1, lng: 11.6, placedAt: 1 },
    { category: "health", lat: 48.1, lng: 11.6, placedAt: 2 },
    { category: "animals", lat: 48.1, lng: 11.6, placedAt: 3 },
    { category: "animals", lat: 48.1, lng: 11.6, placedAt: 4 },
    { category: "education", lat: 48.1, lng: 11.6, placedAt: 5 },
  ]);
  await sendDonations("resetting-donor", { items: [{ projectId: "forests-now-kenya", amountEur: 20 }] });
  assert.deepEqual(await getDonorState("resetting-donor"), {
    givenTotalEur: 20,
    givenByProjectEur: { "forests-now-kenya": 20 },
    givenByOrganizationEur: { "forests-now": 20 },
  });

  assert.deepEqual(await resetDonor("resetting-donor"), { givenTotalEur: 0, givenByProjectEur: {}, givenByOrganizationEur: {} });
  assert.deepEqual(await getDonorState("resetting-donor"), { givenTotalEur: 0, givenByProjectEur: {}, givenByOrganizationEur: {} });
  assert.equal(await getDonorProfile("resetting-donor"), null);
});

test("resetting one donor leaves other donors untouched", async () => {
  await sendDonations("bystander-donor", { items: [{ projectId: "forests-now-kenya", amountEur: 10 }] });
  await resetDonor("other-donor");
  assert.deepEqual(await getDonorState("bystander-donor"), {
    givenTotalEur: 10,
    givenByProjectEur: { "forests-now-kenya": 10 },
    givenByOrganizationEur: { "forests-now": 10 },
  });
});

test("the donor's paid donations come back with their send time and the admin share they were sent with", async () => {
  await sendDonations("history-donor", { items: [{ projectId: "schools-for-all-chikwawa", amountEur: 20 }, { organizationId: "forests-now", amountEur: 5 }] });
  await sendDonations("history-donor", { items: [{ projectId: "forests-now-kenya", amountEur: 10 }] });
  const paid = await getPaidDonations("history-donor");
  assert.equal(paid.length, 3);
  // The first send's two donations share one timestamp: that's what makes them one payment.
  const [a, b, c] = paid;
  assert.equal(a?.paidAt, b?.paidAt);
  assert.ok((c?.paidAt ?? 0) >= (a?.paidAt ?? 0));
  assert.deepEqual(
    paid.map(({ projectId, organizationId, amountEur, adminSharePct }) => ({ projectId, organizationId, amountEur, adminSharePct })),
    [
      { projectId: "schools-for-all-chikwawa", organizationId: "schools-for-all", amountEur: 20, adminSharePct: 8 },
      { projectId: null, organizationId: "forests-now", amountEur: 5, adminSharePct: 20 },
      { projectId: "forests-now-kenya", organizationId: "forests-now", amountEur: 10, adminSharePct: 20 },
    ],
  );
  assert.deepEqual(await getPaidDonations("nobody-yet"), []);
});
