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

The demo candidates, source snapshots and bundled photos/logos are in `data/demo` and `public/demo`. Read [the dataset review](../data/demo/REVIEW.md) before running `pnpm db:seed`. It replays twelve candidates (32 projects) through the same interactive review gate, without network access or a Claude key. Non-interactive seeding is rejected before opening the DB. Approved candidates upsert stable IDs and never delete donations or unrelated data. Published other expenses are retained as optional `otherPct`, rather than relabeled as program spending.

For issue #29, run `pnpm db:push` before starting the updated app to add the nullable `logo_path`, `logo_source`, `hq_basis` and `hq_basis_source` columns. This is an additive schema update; do not drop tables or recreate your existing DB. Then review and approve the candidates interactively. Older candidates without `logo` still work and leave an existing reviewed logo intact on update. Optional logo evidence has `{ value: { url, localPath }, source }`: `url` records the original official asset, `localPath` is an already bundled PNG/JPEG/WebP under `/demo/logos/`, and `source` identifies the official page. The importer does not fetch images. See `data/demo/logos.json` for origins, hashes and usage-review notes. Failed or missing images show initials.

Edit a candidate to fix errors or ID collisions, then rerun `--candidate` for fresh validation and review. Organization/project IDs are upserted atomically. Projects absent from the candidate remain unchanged; cross-organization project ID collisions abort the transaction. Concurrent record changes require a new review. Complete fact sources and extra fields are retained in `ingestion_records`; compact rows serve the current globe API. The displayed admin share combines administration and fundraising, as defined in the glossary.

For distributed headquarters or a mailing-city routing anchor, optional `headquartersBasis` is a sourced fact (`distributed-office` or `mailing-address`). It survives persistence and appears in globe/search labels. A legacy candidate that omits it preserves the existing basis. Representative project pins identify their country/city/district precision in the project title.

### Offline project images (#43)

All 32 demo projects now have local images. `data/demo/project-images.json` records the original asset URL, source page, credit, local path and SHA-256. To verify the cache without network access:

```sh
node scripts/cache-project-images.ts
```

Use `--download-missing` to restore missing files from those reviewed URLs (20-second timeout, 10 MB limit). Existing files are verified and never overwritten; changed source bytes require fresh review. New candidates include the photos, and the details projection also fills empty photo lists in older ingestion records using this manifest. No database reseed is required for image enrichment.

Official project/country pages are preferred, including Room to Read, GiveDirectly, ActionAid and Rainforest Trust. Rainforest Trust credits retain the identified photographers. APOPO's general mine-action and TB program images are explicitly labelled illustrative because the page does not establish the pictured country. Animals Asia's official images returned HTTP 403; both bear projects use an illustrative Asian black bear photograph by Dr. Raju Kasambe at Bhagawan Birsa Biological Park, Ranchi, from [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Asian_Black_Bear_Ursus_thibetanus_by_Dr._Raju_Kasambe_01.jpg), under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). The original bytes are unchanged; the UI crops their display. Source and license links accompany that image. Official publisher images retain their original attribution and the existing dataset's usage-review policy in `data/demo/REVIEW.md`.

Organization cards use `data/demo/organization-profiles.json` for sourced English summaries of the twelve organizations' official pages. These are editorial paraphrases (including translations from German), not new impact claims. New organizations without a cached profile show the description-unavailable state; missing logos use initials. These static summaries add no runtime external requests or schema migration.
