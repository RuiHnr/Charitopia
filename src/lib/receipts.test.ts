import { test } from "node:test";
import assert from "node:assert/strict";
import { groupPayments, paidLabel, paymentReceipt, paymentTargets, type PaidDonation } from "./receipts.ts";
import type { GlobeData } from "./types.ts";

const org = (id: string, name: string, adminSharePct: number) => ({
  id,
  name,
  websiteUrl: "https://example.org",
  headquarters: { city: "X", country: "Y", lat: 50, lng: 7 },
  adminSharePct,
  adminShareSource: "https://example.org/report",
});
const project = (id: string, organizationId: string, title: string) => ({
  id,
  organizationId,
  title,
  country: "Z",
  lat: -16,
  lng: 34,
  category: "education" as const,
  impactUnit: { amountEur: 25, label: "school desk", source: "https://example.org/unit" },
  source: "https://example.org/p",
});
const data = {
  organizations: [org("schools", "Schools for Tomorrow", 8), org("hunger", "German World Hunger Aid", 5.8)],
  projects: [project("chikwawa", "schools", "Chikwawa classrooms"), project("kibera", "schools", "Kibera library"), project("burundi", "hunger", "School meals")],
} as unknown as GlobeData;

const t1 = Date.UTC(2026, 10, 28, 20, 5);
const t2 = Date.UTC(2026, 10, 29, 13, 32);
const donations: PaidDonation[] = [
  { projectId: "chikwawa", organizationId: "schools", amountEur: 20, adminSharePct: 8, paidAt: t1 },
  { projectId: null, organizationId: "hunger", amountEur: 5, adminSharePct: 5.8, paidAt: t2 },
  { projectId: "kibera", organizationId: "schools", amountEur: 10, adminSharePct: 8, paidAt: t1 },
];

test("donations sent together (same timestamp) are one payment, newest first", () => {
  const payments = groupPayments(donations);
  assert.deepEqual(payments.map((p) => [p.paidAt, p.donations.length]), [[t2, 1], [t1, 2]]);
  assert.equal(payments[1]?.id, String(t1));
});

test("a payment's receipt has one row per donation, split with the admin share it was sent with", () => {
  const payment = groupPayments(donations)[1];
  assert.ok(payment);
  const receipt = paymentReceipt(payment, data);
  assert.deepEqual(receipt.rows.map((r) => [r.title, r.amountEur, r.adminEur, r.projectEur]), [
    ["Chikwawa classrooms", 20, 1.6, 18.4],
    ["Kibera library", 10, 0.8, 9.2],
  ]);
  assert.equal(receipt.rows[0]?.impact, "≈ 0.74 × school desk");
  assert.deepEqual(receipt.total, { amountEur: 30, adminEur: 2.4, projectEur: 27.6 });
});

test("the admin share is the one at sending time, even if the organization's figure changed since", () => {
  const changed = { ...data, organizations: [org("schools", "Schools for Tomorrow", 20), org("hunger", "German World Hunger Aid", 5.8)] } as unknown as GlobeData;
  const payment = groupPayments(donations)[1];
  assert.ok(payment);
  assert.equal(paymentReceipt(payment, changed).rows[0]?.adminSharePct, 8);
});

test("an organization donation reads as the whole organization across its projects", () => {
  const payment = groupPayments(donations)[0];
  assert.ok(payment);
  const [row] = paymentReceipt(payment, data).rows;
  assert.deepEqual([row?.kind, row?.title, row?.projectCount, row?.impact], ["organization", "German World Hunger Aid", 1, null]);
});

test("a donation to a project no longer in the data still shows, by its organization", () => {
  const payment = groupPayments([{ projectId: "gone", organizationId: "schools", amountEur: 5, adminSharePct: 8, paidAt: t1 }])[0];
  assert.ok(payment);
  assert.equal(paymentReceipt(payment, data).rows[0]?.title, "Schools for Tomorrow");
});

test("the history row names the first target and how many more", () => {
  const [newest, older] = groupPayments(donations);
  assert.ok(newest && older);
  assert.equal(paymentTargets(newest, data), "German World Hunger Aid");
  assert.equal(paymentTargets(older, data), "Chikwawa classrooms + 1 more");
});

test("the date reads 'Today' for today, the date otherwise", () => {
  const now = new Date(Date.UTC(2026, 10, 29, 18, 0));
  assert.equal(paidLabel(t2, now, "UTC"), "Today, 13:32");
  assert.equal(paidLabel(t1, now, "UTC"), "28 Nov, 20:05");
});
