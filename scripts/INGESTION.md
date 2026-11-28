# Reviewed ingestion

First install dependencies with `pnpm install --frozen-lockfile`, configure `.env.local` using `.env.example`, and run `pnpm db:push` to create/update tables. No new dependencies are required.

Run from the repository root:

```sh
node --env-file-if-exists=.env.local scripts/ingest.ts https://example.org/report.pdf --output /tmp/candidate.json
node --env-file-if-exists=.env.local scripts/ingest.ts ./report.pdf --source-url https://example.org/report.pdf --output /tmp/candidate.json
node --env-file-if-exists=.env.local scripts/ingest.ts ./report.txt --source-url https://example.org/report
```

Local documents require their published HTTP(S) source URL. Website URLs are fetched as a single page; use an annual report or a text excerpt if the page lacks facts. PDF bytes are sent directly to Claude. Documents are limited to 20 MB. The request times out after 60 seconds (source fetch: 20 seconds).

Extraction validates strict JSON before connecting to the DB. Missing essential evidence is rejected; optional facts stay null. Check coordinates, percentages, source links, photo credits, and impact claims yourself: model citations are not verified evidence. The terminal displays the existing rows, proposed rows, and full sourced evidence. Only typing `approve` in an interactive terminal writes records. EOF, any other answer, or redirected stdin cancels. There is no auto-approve switch.

The prompt requests English donor-facing text regardless of source language, including organization display names, project titles, location names, goals, impact labels, seal descriptions and photo-credit prose. Check translation fidelity during review; the schema validates structure, not language. Proper brand names and attribution identities stay intact. English display names may be editorial translations rather than official legal names. Source URLs, IDs and numeric facts remain unchanged. Cached candidates bypass extraction: translate older non-English candidates before replaying them. Existing database rows change only after reviewing and approving the updated candidate (or rerunning the reviewed demo seed).

`--output` saves a validated candidate before review without overwriting existing files. If the network fails, existing DB data remains usable; retry later or review a previously saved candidate offline:

```sh
node --env-file-if-exists=.env.local scripts/ingest.ts --candidate /tmp/candidate.json
```

The issue #3 demo candidates and bundled photos are in `data/demo` and `public/demo`. Read [the dataset review](../data/demo/REVIEW.md) before running `pnpm db:seed`. It replays six candidates through the same interactive review gate, without network access or a Claude key. Non-interactive seeding is rejected before opening the DB. Use a fresh DB path to avoid retaining legacy placeholder rows; approved candidates upsert IDs and never delete unrelated data. Published other expenses are retained as optional `otherPct`, rather than relabeled as program spending.

Edit a candidate to fix errors or ID collisions, then rerun `--candidate` for fresh validation and review. Organization/project IDs are upserted atomically. Projects absent from the candidate remain unchanged; cross-organization project ID collisions abort the transaction. Concurrent record changes require a new review. Complete fact sources and extra fields are retained in `ingestion_records`; compact rows serve the current globe API. The displayed admin share combines administration and fundraising, as defined in the glossary.
