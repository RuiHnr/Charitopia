import { test } from "node:test";
import assert from "node:assert/strict";
import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import { getImpact } from "./impact.ts";
import { impactSentence } from "../impact.ts";

async function fixture() {
  const client = createClient({ url: "file::memory:" });
  await client.executeMultiple(`
    CREATE TABLE organizations (id TEXT PRIMARY KEY, name TEXT);
    CREATE TABLE projects (id TEXT PRIMARY KEY, country TEXT, category TEXT, impact_amount_eur REAL, impact_label TEXT, impact_source TEXT);
    CREATE TABLE donations (id TEXT PRIMARY KEY, donor_id TEXT, project_id TEXT, organization_id TEXT, amount_eur REAL, admin_share_pct REAL, created_at INTEGER);
    INSERT INTO organizations VALUES ('a', 'Schools'), ('b', 'Trees');
    INSERT INTO projects VALUES ('school', 'Malawi', 'education', 10, 'school desk', 'https://example.org/desks'), ('forest', 'Kenya', 'environment', 2, 'tree', 'https://example.org/trees');
    INSERT INTO donations VALUES ('1','alice','school','a',20,10,0), ('2','alice','school','a',10,10,0), ('3','alice','forest','b',10,20,86400000), ('4','bob','forest','b',100,0,0);
  `);
  return { client, db: drizzle(client) };
}

test("the dashboard aggregates only this donor's donations, using the recorded admin share", async () => {
  const { client, db } = await fixture();
  try {
    const impact = await getImpact(db, "alice");
    assert.deepEqual(impact.totals, { givenEur: 40, projects: 2, organizations: 2, countries: 2, adminEur: 5, projectEur: 35 });
    assert.deepEqual(impact.byCategory, [{ category: "education", amountEur: 30 }, { category: "environment", amountEur: 10 }]);
    assert.deepEqual(impact.byOrganization, [{ name: "Schools", amountEur: 30 }, { name: "Trees", amountEur: 10 }]);
    assert.deepEqual(impact.overTime, [{ date: "1970-01-01", amountEur: 30 }, { date: "1970-01-02", amountEur: 10 }]);
    assert.equal(impactSentence(impact.units), "Your project share is equivalent to approximately 2.7 × school desk; 4 × tree.");
    assert.deepEqual(impact.units, [{ label: "school desk", quantity: 2.7, source: "https://example.org/desks" }, { label: "tree", quantity: 4, source: "https://example.org/trees" }]);
  } finally { client.close(); }
});

test("an unknown donor sees an empty dashboard", async () => {
  const { client, db } = await fixture();
  try {
    assert.deepEqual(await getImpact(db, "new-donor"), {
      totals: { givenEur: 0, projects: 0, organizations: 0, countries: 0, adminEur: 0, projectEur: 0 },
      byCategory: [], byOrganization: [], overTime: [], units: [],
    });
  } finally { client.close(); }
});

test("organization donations stay unassigned and cent rounding matches the review", async () => {
  const { client, db } = await fixture();
  try {
    await client.execute("INSERT INTO donations VALUES ('5','carol',NULL,'a',5,12.5,0), ('6','carol',NULL,'a',5,12.5,0)");
    const impact = await getImpact(db, "carol");
    assert.deepEqual(impact.totals, { givenEur: 10, projects: 0, organizations: 1, countries: 0, adminEur: 1.26, projectEur: 8.74 });
    assert.deepEqual(impact.byCategory, [{ category: null, amountEur: 10 }]);
    assert.deepEqual(impact.units, []);
  } finally { client.close(); }
});

test("a small positive impact estimate is never presented as zero", async () => {
  const { client, db } = await fixture();
  try {
    await client.execute("UPDATE projects SET impact_amount_eur = 9999 WHERE id = 'school'");
    await client.execute("INSERT INTO donations VALUES ('7','dora','school','a',20,5.8,0)");
    const impact = await getImpact(db, "dora");
    assert.equal(impactSentence(impact.units), "Your project share is equivalent to approximately 0.00188 × school desk.");
  } finally { client.close(); }
});
