import { test } from "node:test";
import assert from "node:assert/strict";
import type { FlowPlan } from "./flow.ts";
import { receiptDocument, toPdfText } from "./receipt-pdf.ts";

const receipt: FlowPlan["receipt"] = {
  rows: [
    {
      key: "project:chikwawa",
      kind: "project",
      title: "Chikwawa classrooms",
      organizationName: "Schools for Tomorrow",
      projectCount: 1,
      amountEur: 20,
      adminEur: 1.6,
      adminSharePct: 8,
      projectEur: 18.4,
      impact: "≈ 0.74 × school desk",
    },
    {
      key: "organization:welthungerhilfe",
      kind: "organization",
      title: "German World Hunger Aid",
      organizationName: "German World Hunger Aid",
      projectCount: 7,
      amountEur: 5,
      adminEur: 0.29,
      adminSharePct: 5.8,
      projectEur: 4.71,
      impact: null,
    },
  ],
  total: { amountEur: 25, adminEur: 1.89, projectEur: 23.11 },
};
const date = new Date("2026-11-29T09:30:00Z");

test("the file is named after the day", () => {
  assert.equal(receiptDocument(receipt, date).fileName, "charitopia-receipt-2026-11-29.pdf");
});

test("one entry per donation, with its organization, amount, admin share and what reached the project", () => {
  const { entries } = receiptDocument(receipt, date);
  assert.equal(entries.length, 2);
  assert.deepEqual(entries[0], {
    title: "Chikwawa classrooms",
    subtitle: "Schools for Tomorrow",
    amount: "$20",
    lines: ["Admin share: $1.60 (8%)", "To the project: $18.40", "Impact: about 0.74 × school desk"],
  });
  assert.deepEqual(entries[1]?.subtitle, "Whole organization · distributed across 7 projects by German World Hunger Aid");
  assert.deepEqual(entries[1]?.lines, ["Admin share: $0.29 (5.8%)", "To its projects: $4.71"]);
});

test("totals and the demo note", () => {
  const doc = receiptDocument(receipt, date);
  assert.deepEqual(doc.totals, [
    ["Given", "$25"],
    ["Admin share", "$1.89"],
    ["To projects", "$23.11"],
  ]);
  assert.match(doc.note, /Demo receipt/);
  assert.match(doc.note, /no real money/);
  assert.equal(doc.dateLabel, "29 November 2026");
});

test("text the PDF's built-in font can't draw is replaced, readable text is kept", () => {
  assert.equal(toPdfText("≈ 2 × trees"), "about 2 × trees");
  assert.equal(toPdfText("Schulmahlzeiten für Burundi – €5"), "Schulmahlzeiten für Burundi – €5");
  assert.equal(toPdfText("Nepal 🌏 project"), "Nepal ? project");
});
