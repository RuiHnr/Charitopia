# Demo dataset review

## Expansion — issue #29

**Pending human review: 12 organizations, 32 projects.** The original six organizations and 18 project IDs below are preserved. The six additions are manually prepared cached candidates, using published primary evidence and the existing strict ingestion schema. No Claude key, live ingestion or network request is required to replay them. No human approval is claimed and no application database was seeded by this change.

| Addition | Routing city / country | Continent | Projects | Selection rationale |
| --- | --- | --- | ---: | --- |
| APOPO | Morogoro, Tanzania | Africa | 3 | Operational headquarters, mine clearance and TB detection; euro-denominated illustrative costs |
| Animals Asia | Hong Kong | Asia | 2 | Global foundation, bear care in China and Vietnam; distinct from the German fundraising affiliate |
| Room to Read | San Francisco, United States | North America | 3 | Literacy and girls' education across Nepal, Cambodia and Vietnam |
| GiveDirectly | New York, United States | North America | 2 | National cash-transfer programmes in Kenya and Malawi |
| Rainforest Trust | Warrenton, United States | North America | 2 | Forest protection in Peru and Brazil; published project costs and acreage |
| ActionAid International | Johannesburg, South Africa | Africa | 2 | International federation headquarters; flood recovery and period health in Bangladesh |

The original six headquarters remain in Germany (Europe). There are now five headquarters countries/territories across four continents. Room to Read explicitly has a **distributed headquarters**: San Francisco is its published US global office, chosen as one routing anchor. GiveDirectly's New York pin uses its published US contact/mailing city, not a claimed physical headquarters address. APOPO is Belgian-registered with its operational headquarters in Tanzania. These qualifications matter when judging geographic coverage.

Coverage: education **5**, environment **4**, animals **5**, health **5**, community **4**, emergency **9**. The additions broaden the existing Europe/Africa dataset into Asia and the Americas; this intentionally supersedes issue #3's opening-hemisphere restriction.

### Evidence and limits to review

[`expansion-evidence.json`](expansion-evidence.json) records source URLs, original expense amounts, percentage derivations, coordinate snapshots and impact-cost qualifications. Each candidate carries its fact sources. [`logos.json`](logos.json) records every original asset, official identifying page, bundled file and SHA-256. Original evidence in `evidence.json` remains unchanged.

- **Ten added programme pins use representative country coordinates; Chengdu and Narayanganj use city pins, Tam Dao and Noakhali use district pins**, all explicitly sourced from GeoNames (CC BY 4.0). These are not exact school, clinic, sanctuary entrances or protected-area boundaries. Each added project title states its pin precision in the runtime pin/card. Headquarters use city-level coordinates; the two representative offices carry a sourced basis through ingestion, persistence and the globe/search labels. The country and programme are established by the official programme/report URL; GeoNames establishes only the representative coordinate. Refine these before making any claim of precise project locations.
- **Financial periods and definitions differ.** Room to Read and GiveDirectly use 2024 audited functional-expense totals. Rainforest Trust uses the six-month audit ending June 2024, not its tax-return denominator. Animals Asia uses the 2024 global *running-cost* split, excluding separately disclosed capital expenditure. ActionAid's federation aggregation is explicitly **unaudited**: the rounded chart is 63% programme, 15% fundraising, 21% support and 1% governance; support plus governance maps to administration (22%).
- **APOPO needs particular review:** the 2024 activity expenses/investments table (page 99) reports €685,903 Central Services and €885,543 Marketing and Communications out of €12,122,824. The candidate maps these to administration and fundraising, with the remaining activities as programme spending. This is an editorial activity-cost mapping, **not** an audited functional-expense ratio or the report's different “92 cents on the ground” donation claim. Confirm that mapping before approval.
- **Impact costs are qualified equivalents.** APOPO's €30/30 m² and €50/200 samples are global HeroGift illustrations. Room to Read and Animals Asia publish global fundraising illustrations, not country-specific delivery contracts. GiveDirectly's approximately US$1,000 is the value of a typical cash transfer; programme expenditure also pays delivery costs, so the displayed equivalent is not a count of households actually reached. Rainforest Trust uses proposed acreage costs, not completed protection or donor-owned land. ActionAid uses its published **£80 emergency essentials kit** and **£3 period hygiene kit** illustrations, not annual country spending totals. Their global prices are not local procurement quotes for the two Bangladesh projects.
- USD illustrations are divided by **1.0824 USD/EUR**, and GBP illustrations by **0.84662 GBP/EUR**, the [Bundesbank's 2024 annual average of ECB reference rates](https://www.bundesbank.de/resource/blob/810480/4938285c66a198eb988bb51594d34fdd/472B63F073F071307366337C94F8C870/0-wechselkursstatistik-data.pdf), then rounded to cents. This fixed historical demo conversion is not a current exchange-rate quote. Original amounts and the conversion are retained for review.
- Funding goal, progress and operational status remain **null** where unverified. New projects have no photos because credited, permitted copies were not established. The card's existing empty states handle this. These are real programmes, including broad national programmes; they are not claims that the organizations accept real earmarked payments through Charitopia.
- **Logos:** all 12 are full-color official marks, rasterized/resized without changing colors or aspect ratios and bundled as PNG. Animals Asia's comes from its official giving portal; GiveDirectly publishes its wordmark inline in its header. Original files are identified in `logos.json`. Use is solely to identify organizations; **no endorsement or open redistribution license is claimed**. A human must check brand/trademark permissions for the intended demo use. No externally hosted image is required at runtime. Missing/failed assets show initials.

### Upgrade and reproduce

Run `pnpm db:push` to add nullable logo and headquarters-basis columns to your existing database, then `pnpm db:seed` in an interactive terminal. Read each preview and type `approve` only for candidates you have reviewed. Do not recreate or drop an existing database. The upsert preserves IDs, donations, projects absent from a candidate and unrelated records. Legacy candidates without a logo or headquarters basis preserve the existing reviewed values.

After approval, `pnpm dev` serves all data and logos locally. The row shows eight organizations; **All organizations** opens the existing search with all twelve listed. Selecting one flies the camera to its representative headquarters and brings its donation tile to the front. Keyboard arrows and Enter select results; Escape closes search. No new donation API is introduced.

The application currently implements camera flights to search results; it does **not yet implement the batch money-flight animation**. Distant-headquarters search flights and donation allocation can be checked here, but two-hop animated money flights belong to the separate flight work.

## Original dataset — issue #3

**Pending human review.** These six cached candidates contain 18 real fundraising projects, captured on 2026-11-28. No human approval is claimed. Source pages and the selected published needs are linked below. Funding totals are historical snapshots, not live counters.

The source snapshot, candidate JSON and photo files are committed together. Reproduction makes no network or Claude call. The candidates were manually assembled from the public structured evidence because this workspace has no Claude credentials; they use the ingestion script’s cached-candidate interface.

## Coverage

| Category | Projects |
| --- | ---: |
| animals | 3 |
| community | 2 |
| education | 2 |
| emergency | 7 |
| environment | 2 |
| health | 2 |

All project pins lie between 46°E and 7°E, and 55°N and 3°S (Europe and Africa). Most coordinates are publisher-supplied geotags, not surveyed addresses. The Odesa correction and multi-location appeals are called out below.

## Organization costs (2024 expenses)

Admin share combines administration and fundraising/publicity. It is an organization-wide historical ratio; it is not evidence of an actual deduction on any individual donation. Program costs can include project supervision and education. Other expenses remain separate in the full ingestion evidence.

| Organization | Admin | Fundraising/publicity | Combined | Program | Other | Source |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| Deutscher Tierschutzbund e.V. | 6.30% | 19.50% | 25.80% | 60.70% | 13.50% | [report](https://www.lobbyregister.bundestag.de/media/24/52/871467/Tierschutzbund_Jahresbericht.pdf#page=63) |
| German Doctors e.V. | 4.32% | 13.98% | 18.30% | 81.29% | 0.41% | [report](https://www.german-doctors.de/files/german-doctors/ueber-uns/service/transparenz/taetigkeitsberichte/Jahresbericht-2024.pdf#page=63) |
| PRIMAKLIMA e.V. | 19.40% | 7.50% | 26.90% | 73.10% | 0.00% | [report](https://www.primaklima.org/ueber-uns/transparenz) |
| SOS-Kinderdörfer weltweit | 2.54% | 18.94% | 21.48% | 77.02% | 1.49% | [report](https://www.sos-kinderdoerfer.de/getmedia/3fdf1bba-2f7b-434d-b5f3-b58e2aeb66cb/Jahresbericht-2024-SOS-Kinderdoerfer.pdf#page=20) |
| SOS-Kinderdorf e.V. | 4.40% | 7.90% | 12.30% | 87.70% | 0.00% | [report](https://www.sos-kinderdorf.de/service/download/Zahlen%20und%20Fakten%20des%20SOS-Kinderdorf%20e.V.?id=223484) |
| Deutsche Welthungerhilfe e.V. | 2.30% | 3.50% | 5.80% | 94.20% | 0.00% | [report](https://www.welthungerhilfe.de/fileadmin/pictures/publications/de/organization/welthungerhilfe-jahresbericht-2024.pdf#page=47) |

SOS-Kinderdörfer weltweit: percentages are calculated against the €189.480 million total ideelle expenses on report page 20, using €4.812m administration, €35.896m fundraising, €145.941m foreign programs and €2.832m other expenses (published rounded amounts). The report’s printed 2.4% and 18.2% use income as denominator and are therefore not copied as expense shares. Rounding leaves the four cost shares at 99.99%.

Deutscher Tierschutzbund: other expenses are the report’s 7.8% asset management plus 5.7% commercial activity. German Doctors: 0.41% asset management is retained as other. No other expenses are silently called program spending.

## Projects and published totals

Goals below are each fundraising page’s amount raised plus amount still open, in EUR. They are platform fundraising targets, not the organization’s entire operational project budgets. Progress is the platform’s published rounded percentage.

| Project | Category | Goal EUR | Raised EUR | Progress | EUR per stated unit | Evidence | Photo |
| --- | --- | ---: | ---: | ---: | --- | --- | --- |
| [Tierschutzzentrum Odessa / Ukraine](https://www.betterplace.org/de/projects/36609-tierschutzzentrum-odessa-ukraine) | animals | 10,500.00 | 4,855.00 | 46% | 50: street-animal neutering procedure (average) | [funding](https://api.betterplace.org/de/api_v4/projects/36609.json), [unit](https://api.betterplace.org/de/api_v4/projects/36609/needs/384952.json) | [local](../../public/demo/36609.jpg) |
| [Tierschutzzentrum Weidefeld](https://www.betterplace.org/de/projects/135492-tierschutzzentrum-weidefeld) | animals | 27,699.00 | 1,788.50 | 6% | 20: 25 kg bag of maize for rescued pigs | [funding](https://api.betterplace.org/de/api_v4/projects/135492.json), [unit](https://api.betterplace.org/de/api_v4/projects/135492/needs/569659.json) | [local](../../public/demo/135492.jpg) |
| [Gemeinsam für Igel in Not – Hilfe für verletzte und geschwächte Wildtiere](https://www.betterplace.org/de/projects/186825-gemeinsam-fuer-igel-in-not-hilfe-fuer-verletzte-und-geschwaechte-wildtiere) | animals | 11,000.00 | 333.00 | 3% | 3000: hedgehog care and feeding budget | [funding](https://api.betterplace.org/de/api_v4/projects/186825.json), [unit](https://api.betterplace.org/de/api_v4/projects/186825/needs/818263.json) | [local](../../public/demo/186825.jpg) |
| [Kampf gegen Ebola: Helfen Sie den Menschen in Uganda](https://www.betterplace.org/de/projects/181822-kampf-gegen-ebola-helfen-sie-den-menschen-in-uganda) | health | 11,620.00 | 0.00 | 0% | 83: month of protective equipment for one health worker | [funding](https://api.betterplace.org/de/api_v4/projects/181822.json), [unit](https://api.betterplace.org/de/api_v4/projects/181822/needs/787848.json) | [local](../../public/demo/181822.jpg) |
| [Ukraine-Nothilfe: Medizinische Hilfe im Krisengebiet](https://www.betterplace.org/de/projects/107080-ukraine-nothilfe-medizinische-hilfe-im-krisengebiet) | health | 140,410.00 | 114,495.31 | 81% | 100: month of care supplies for one seriously ill child | [funding](https://api.betterplace.org/de/api_v4/projects/107080.json), [unit](https://api.betterplace.org/de/api_v4/projects/107080/needs/690918.json) | [local](../../public/demo/107080.jpg) |
| [Neue Bäume für den Klimaschutz - Dein Wald für Hartmannsgrün](https://www.betterplace.org/de/projects/141633-neue-baeume-fuer-den-klimaschutz-dein-wald-fuer-hartmannsgruen) | environment | 7,875.00 | 2,553.10 | 32% | 7: tree or shrub seedling | [funding](https://api.betterplace.org/de/api_v4/projects/141633.json), [unit](https://api.betterplace.org/de/api_v4/projects/141633/needs/594526.json) | [local](../../public/demo/141633.jpg) |
| [Nothilfe-Maßnahmen für Kinder und Familien in der Ukraine](https://www.betterplace.org/de/projects/106406-nothilfe-massnahmen-fuer-kinder-und-familien-in-der-ukraine) | emergency | 831,260.00 | 770,873.85 | 92% | 15: baby-food package | [funding](https://api.betterplace.org/de/api_v4/projects/106406.json), [unit](https://api.betterplace.org/de/api_v4/projects/106406/needs/407203.json) | [local](../../public/demo/106406.jpg) |
| [Hungersnot in Ostafrika](https://www.betterplace.org/de/projects/115085-hungersnot-in-ostafrika) | community | 105,600.00 | 876.54 | 1% | 6: emergency food provision for one child | [funding](https://api.betterplace.org/de/api_v4/projects/115085.json), [unit](https://api.betterplace.org/de/api_v4/projects/115085/needs/435587.json) | [local](../../public/demo/115085.jpg) |
| [SOS-Kinderdörfer: Nothilfe-Maßnahmen weltweit](https://www.betterplace.org/de/projects/3281-sos-kinderdoerfer-nothilfe-massnahmen-weltweit) | emergency | 265,596.94 | 224,496.23 | 84% | 600: emergency food-parcel budget (published funding need) | [funding](https://api.betterplace.org/de/api_v4/projects/3281.json), [unit](https://api.betterplace.org/de/api_v4/projects/3281/needs/451105.json) | [local](../../public/demo/3281.jpg) |
| [Wir stärken Demokratie](https://www.betterplace.org/de/projects/141768-wir-staerken-demokratie) | education | 21,600.00 | 99.00 | 1% | 450: four-day civic-education session for 35 young people | [funding](https://api.betterplace.org/de/api_v4/projects/141768.json), [unit](https://api.betterplace.org/de/api_v4/projects/141768/needs/603935.json) | [local](../../public/demo/141768.jpg) |
| [Hoffnung für Kinder in Gaza](https://www.betterplace.org/de/projects/159829-hoffnung-fuer-kinder-in-gaza) | emergency | 50,000.00 | 6,026.00 | 12% | 500: psychological first-aid budget | [funding](https://api.betterplace.org/de/api_v4/projects/159829.json), [unit](https://api.betterplace.org/de/api_v4/projects/159829/needs/689121.json) | [local](../../public/demo/159829.jpg) |
| [Schulmahlzeiten für Burundi: Bildung durch Ernährung sichern](https://www.betterplace.org/de/projects/148716-schulmahlzeiten-fuer-burundi-bildung-durch-ernaehrung-sichern) | education | 47,608.00 | 35,708.00 | 75% | 43: year of school meals for one child | [funding](https://api.betterplace.org/de/api_v4/projects/148716.json), [unit](https://api.betterplace.org/de/api_v4/projects/148716/needs/639907.json) | [local](../../public/demo/148716.jpg) |
| [Gemeinsam gegen Hunger: 1000 Tage entscheiden über ein ganzes Leben](https://www.betterplace.org/de/projects/102664-gemeinsam-gegen-hunger-1000-tage-entscheiden-ueber-ein-ganzes-leben) | community | 70,726.00 | 46,235.32 | 65% | 10: family vegetable-seed allocation | [funding](https://api.betterplace.org/de/api_v4/projects/102664.json), [unit](https://api.betterplace.org/de/api_v4/projects/102664/needs/357291.json) | [local](../../public/demo/102664.jpg) |
| [Vergessene Krisen:  Südsudan #INDENFOKUS](https://www.betterplace.org/de/projects/115579-vergessene-krisen-suedsudan-indenfokus) | emergency | 17,600.00 | 12,972.23 | 73% | 60: irrigation treadle pump | [funding](https://api.betterplace.org/de/api_v4/projects/115579.json), [unit](https://api.betterplace.org/de/api_v4/projects/115579/needs/798155.json) | [local](../../public/demo/115579.jpg) |
| [Humanitäre Hilfe für die Menschen in der Ukraine](https://www.betterplace.org/de/projects/106625-humanitaere-hilfe-fuer-die-menschen-in-der-ukraine) | emergency | 71,379.00 | 38,863.97 | 54% | 5: warm meal for a displaced person | [funding](https://api.betterplace.org/de/api_v4/projects/106625.json), [unit](https://api.betterplace.org/de/api_v4/projects/106625/needs/401377.json) | [local](../../public/demo/106625.jpg) |
| [Klimawandel kennt keine Grenzen](https://www.betterplace.org/de/projects/132921-klimawandel-kennt-keine-grenzen) | environment | 42,050.00 | 25,377.00 | 60% | 2500: well renovation | [funding](https://api.betterplace.org/de/api_v4/projects/132921.json), [unit](https://api.betterplace.org/de/api_v4/projects/132921/needs/546696.json) | [local](../../public/demo/132921.png) |
| [Sudan: Größte Hungerkrise weltweit](https://www.betterplace.org/de/projects/153672-sudan-groesste-hungerkrise-weltweit) | emergency | 17,600.00 | 4,289.12 | 24% | 50: family hygiene kit | [funding](https://api.betterplace.org/de/api_v4/projects/153672.json), [unit](https://api.betterplace.org/de/api_v4/projects/153672/needs/662940.json) | [local](../../public/demo/153672.jpg) |
| [Erdbeben in der türkischen Grenzregion: Bitte spende für Nothilfe!](https://www.betterplace.org/de/projects/119297-erdbeben-in-der-tuerkischen-grenzregion-bitte-spende-fuer-nothilfe) | emergency | 19,998.00 | 12,962.48 | 64% | 9999: earthquake emergency-supplies budget (published funding need) | [funding](https://api.betterplace.org/de/api_v4/projects/119297.json), [unit](https://api.betterplace.org/de/api_v4/projects/119297/needs/463316.json) | [local](../../public/demo/119297.jpg) |

## Points the reviewer must check

- Photo attribution identifies the publishing organization and betterplace.org. Most profile-image API entries do not name the photographer. The Ukraine photo credited to Stefanie Glinski was independently matched to Welthungerhilfe’s official image and its author credit has been retained. These are publisher credits, not a claim about authorship or a redistribution license. Confirm the intended demo use and replace the attribution if the organization publishes a more specific credit. See each candidate’s `photos` and `evidence.json` for the original URLs.
- Odesa uses [GeoNames 698740](https://www.geonames.org/698740/odesa.html), 46.48572 / 30.74383, as a city-level pin. The project API incorrectly used the country center. The organization [confirms the project is in Odesa](https://www.tierschutzbund.de/ueber-uns/wie-wir-arbeiten/einrichtungen/tierschutzzentrum-odessa-ukraine/).
- The civic-education pin uses [Gera city coordinates](https://www.geonames.org/2921232/gera.html), matching the [official project location](https://www.sos-kinderdorf.de/kinderdorf-thueringen/angebot/demokratie-familienbildung-gera), rather than the fundraising page’s Munich headquarters geotag. The other education project is the school-canteen program at 161 primary schools in Kirundo, Burundi. Both are city/region-level pins, not exact building addresses.
- The Somalia emergency appeal’s selected €600 food-parcel need, the hedgehog care need (€3,000), Gaza psychological first aid (€500), and Turkey earthquake supplies (€9,999) are whole published funding-need budgets. They do not establish a per-person or per-animal treatment price. Their unit labels explicitly say budget. Other unit prices come from explicit quantities in the published needs.
- Status is null unless separately evidenced. An open fundraising page does not prove an operational project is active or completed. All selected pages were open to donations at capture time.
- Source material is in German where published in German. Candidate display text uses Charitopia editorial English translations, not verbatim official titles; the original titles remain in the table above.

## Reproduce after review

Use a **fresh** local SQLite path so legacy placeholder rows do not appear alongside the real projects. Seeding upserts reviewed IDs and retains unrelated records; it never drops a database or deletes existing projects.

```sh
pnpm install --frozen-lockfile
DATABASE_URL=file:demo.db pnpm db:push
DATABASE_URL=file:demo.db pnpm db:seed
DATABASE_URL=file:demo.db pnpm dev
```

Read the six previews and type `approve` for each organization you have reviewed. EOF or another answer stops before writing that organization. Earlier approved organizations remain saved; rerunning is safe and updates the same IDs. The full candidate, including photo URLs/credits, funding goals/progress and all fact sources, is retained in `ingestion_records`. The compact `/api/globe` contract is unchanged. Each persisted photo includes its bundled `localPath` alongside the remote source URL and credit. `evidence.json` also maps these assets by project ID for review.

You can also review an individual candidate through the existing ingestion command:

```sh
DATABASE_URL=file:demo.db node --env-file-if-exists=.env.local scripts/ingest.ts --candidate data/demo/welthungerhilfe.json
```

No API key is required for cached-candidate replay. On macOS, use a normal Node 22.18+ installation; the signed Node embedded in ChatGPT cannot load the libSQL native module.

## English display data — issue #21

All six candidates use English organization display names, project titles and location names. Existing impact-unit labels, funding snapshots and photo-credit prose were already English. Proper names such as PRIMAKLIMA, Hartmannsgrün and photographer/publisher names in credits remain intact. Display names below are editorial labels for these specific organizations, not claims about their official English legal names.

| Original organization name | English display name |
| --- | --- |
| Deutsche Welthungerhilfe e.V. | German World Hunger Aid |
| SOS-Kinderdörfer weltweit | SOS Children's Villages Worldwide |
| German Doctors e.V. | German Doctors |
| Deutscher Tierschutzbund e.V. | German Animal Welfare Federation |
| SOS-Kinderdorf e.V. | SOS Children's Villages Germany |
| PRIMAKLIMA e.V. | PRIMAKLIMA |

Original project titles and organization names are retained in the evidence tables above. IDs, source URLs (including German URL paths), monetary values, percentages, coordinates, photo assets and attribution are unchanged. The source URLs support the underlying facts; the translations are Charitopia's wording.

The offline ingestion prompt applies the same English display policy to future candidates. Human review must check translation fidelity as well as evidence. No runtime translation or language switcher is involved.

For an existing database, rerun `pnpm db:seed` and review/approve each updated candidate interactively. The upsert uses the same IDs, updating display data and retained candidate evidence without deleting donations or unrelated records. A cached candidate saved before this change must be translated and reviewed before replay; prompt changes do not rewrite cached files.
