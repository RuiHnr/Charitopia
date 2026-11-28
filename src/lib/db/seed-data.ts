import type { GlobeData } from "../types.ts";

// TODO(hackathon): placeholder organizations with example.org sources so the tracer bullet runs.
// The ingestion script replaces these with 6–8 real, sourced organizations.
export const seedData: GlobeData = {
  organizations: [
    {
      id: "schools-for-tomorrow",
      name: "Schools for Tomorrow",
      websiteUrl: "https://example.org/schools-for-tomorrow",
      headquarters: { city: "Berlin", country: "Germany", lat: 52.52, lng: 13.405 },
      adminSharePct: 8,
      adminShareSource: "https://example.org/schools-for-tomorrow/annual-report",
    },
    {
      id: "green-roots",
      name: "Green Roots",
      websiteUrl: "https://example.org/green-roots",
      headquarters: { city: "Amsterdam", country: "Netherlands", lat: 52.3676, lng: 4.9041 },
      adminSharePct: 12,
      adminShareSource: "https://example.org/green-roots/annual-report",
    },
  ],
  projects: [
    {
      id: "chikwawa-classrooms",
      organizationId: "schools-for-tomorrow",
      title: "Chikwawa classrooms",
      country: "Malawi",
      lat: -16.0353,
      lng: 34.8009,
      category: "education",
      impactUnit: {
        amountEur: 25,
        label: "school desk",
        source: "https://example.org/schools-for-tomorrow/chikwawa",
      },
      source: "https://example.org/schools-for-tomorrow/chikwawa",
    },
    {
      id: "cusco-clean-water",
      organizationId: "schools-for-tomorrow",
      title: "Clean water for Cusco schools",
      country: "Peru",
      lat: -13.5319,
      lng: -71.9675,
      category: "health",
      impactUnit: {
        amountEur: 15,
        label: "water filter",
        source: "https://example.org/schools-for-tomorrow/cusco",
      },
      source: "https://example.org/schools-for-tomorrow/cusco",
    },
    {
      id: "borneo-reforestation",
      organizationId: "green-roots",
      title: "Borneo reforestation",
      country: "Indonesia",
      lat: -1.6815,
      lng: 113.3824,
      category: "environment",
      impactUnit: { amountEur: 2, label: "tree", source: "https://example.org/green-roots/borneo" },
      source: "https://example.org/green-roots/borneo",
    },
    {
      id: "kenya-wildlife-corridor",
      organizationId: "green-roots",
      title: "Tsavo wildlife corridor",
      country: "Kenya",
      lat: -2.9833,
      lng: 38.4667,
      category: "animals",
      impactUnit: {
        amountEur: 10,
        label: "metre of corridor fence removed",
        source: "https://example.org/green-roots/tsavo",
      },
      source: "https://example.org/green-roots/tsavo",
    },
  ],
};
