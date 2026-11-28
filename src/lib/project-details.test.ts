import { test } from "node:test";
import assert from "node:assert/strict";
import type { Candidate } from "./ingestion.ts";
import { toProjectDetails } from "./project-details.ts";

const PROJECT_URL = "https://www.betterplace.org/de/projects/148716-schulmahlzeiten";
const API_URL = "https://api.betterplace.org/de/api_v4/projects/148716.json";

function candidate(project: Partial<Candidate["projects"][number]> = {}): Candidate {
  return {
    organization: {
      id: "welthungerhilfe",
      name: { value: "Welthungerhilfe", source: "https://www.welthungerhilfe.de" },
      websiteUrl: { value: "https://www.welthungerhilfe.de", source: "https://www.welthungerhilfe.de" },
      headquarters: { value: { city: "Bonn", country: "Germany", lat: 50.7, lng: 7.1 }, source: "https://www.welthungerhilfe.de" },
      administrationPct: { value: 5, source: "https://www.welthungerhilfe.de/report" },
      fundraisingPct: { value: 3, source: "https://www.welthungerhilfe.de/report" },
      programPct: { value: 92, source: "https://www.welthungerhilfe.de/report" },
      seal: null,
      annualReportUrl: null,
    },
    projects: [
      {
        id: "welthungerhilfe-148716",
        title: { value: "School meals for Burundi", source: PROJECT_URL },
        location: { value: { country: "Burundi", lat: -2.58, lng: 30.1 }, source: API_URL },
        category: { value: "education", source: PROJECT_URL },
        goal: { value: "EUR 47608.00 fundraising target; EUR 35708.00 raised on 2026-11-28", source: API_URL },
        progressPct: { value: 75, source: API_URL },
        status: null,
        impactUnit: { value: { amountEur: 43, label: "year of school meals" }, source: `${API_URL}/needs/1.json` },
        photos: [
          {
            value: { url: "https://assets.example.net/148716.png", credit: "Published by Welthungerhilfe", localPath: "/demo/148716.jpg" },
            source: API_URL,
          },
        ],
        ...project,
      },
    ],
  };
}

test("a project's details carry its bundled photo and euro funding progress", () => {
  assert.deepEqual(toProjectDetails(candidate(), "welthungerhilfe-148716"), {
    projectId: "welthungerhilfe-148716",
    photos: [{ src: "/demo/148716.jpg", credit: "Published by Welthungerhilfe", source: API_URL }],
    funding: { progressPct: 75, raisedEur: 35708, goalEur: 47608, source: API_URL },
  });
});

test("without euro amounts the card still shows the percentage, and an unbundled photo uses its original URL", () => {
  const details = toProjectDetails(
    candidate({
      goal: { value: "Build 12 classrooms", source: API_URL },
      photos: [{ value: { url: "https://assets.example.net/148716.png", credit: "Welthungerhilfe" }, source: API_URL }],
    }),
    "welthungerhilfe-148716",
  );
  assert.deepEqual(details?.funding, { progressPct: 75, raisedEur: null, goalEur: null, source: API_URL });
  assert.deepEqual(details?.photos.map((p) => p.src), ["https://assets.example.net/148716.png"]);
});

test("a project that publishes no progress has no funding", () => {
  const details = toProjectDetails(candidate({ goal: null, progressPct: null }), "welthungerhilfe-148716");
  assert.equal(details?.funding, null);
});

test("a project the candidate doesn't hold has no details", () => {
  assert.equal(toProjectDetails(candidate(), "someone-else-1"), null);
});

test("previously seeded projects with no photos receive a sourced offline image", () => {
  const original = candidate({ id: "apopo-tanzania-tb", photos: [] });
  const details = toProjectDetails(original, "apopo-tanzania-tb");
  assert.equal(details?.photos[0]?.src, "/demo/apopo-tanzania-tb.jpg");
  assert.match(details?.photos[0]?.credit ?? "", /^Illustrative:/);
  assert.equal(details?.photos[0]?.source, "https://apopo.org/what-we-do/detecting-tuberculosis/");
});
