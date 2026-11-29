# Charitopia – Concept (v2)

> Status: agreed by the team on 2026-11-28 after two design grilling sessions. Replaces v1 (gamified collection). Nothing is built yet. `AGENTS.md` holds the short version (demo script, scope, stack, team).

**Challenge:** hackaTUM 2026 – IMC: Positive Social Impact. "Build tech that helps charity do more good."

**One-liner:** Charitopia helps everyday donors give with confidence. A 3D globe shows exactly where their money goes: from them, through the charity's headquarters (where the admin share is visible), to real projects.

**Focus:** real impact, a transparent money flow, and the organizations themselves. The intro is the only game-like part. Everything after it is clean and professional.

---

## Demo flow

1. **Build your utopia (intro).** The globe is blurred and featureless. The user drops 5 helping hands onto 6 buildings. No coins and no money appear.
2. **Archetype.** The user gets a charity archetype, e.g. "Bookworm".
3. **Twist.** "Your utopia actually exists." The blur clears, continents appear, and the buildings turn into the real projects that build exactly that. The recommendation filter is on.
4. **Donate.** The user drags coins from the wallet onto project pins or organization tiles, checks the gift in the wallet and pays (a demo payment: no real money moves).
5. **Money flight (wow moment).** All arcs fly at the same time: Munich → the organization's headquarters (where the admin share drops off) → the project. Pins light up, and a flow receipt shows the breakdown.
6. **My Impact.** A separate tab shows a simple dashboard of everything given so far.

---

## Decisions

### Categories = utopia buildings

| Building | Category |
|---|---|
| School | Education |
| Forest | Environment & Climate |
| Animal shelter | Animals |
| Hospital | Health (incl. clean water) |
| Community center | Community & Hunger |
| Aid station | Emergency aid |

### Intro: "Build your utopia"

- One globe throughout. During the intro it is blurred and has no geography.
- The user drops **5 helping hands**. A building can get several hands.
- There are no coins or money in the intro, so nobody wonders whether it's real money.
- Twist: the blur clears, continents fade in, and each building flies to the real projects of its category, which become pins.
- The twist's look: clouds sweep in from the bottom-left and top-right corners and cover the screen with the line "Your utopia actually exists." Behind them the toy globe becomes the real one. The clouds part on the whole Earth, and only then do the buildings fly to their projects, so the donor sees them become real. It's game-like on purpose, like a matchmaking screen, and it hides the one moment that would otherwise look like a loading swap.

### Archetype ("MBTI for charities")

As simple as possible: archetypes only, no axes or scores.

| Most hands on | Archetype |
|---|---|
| School | Bookworm |
| Forest | Forest Friend |
| Animal shelter | Paw Pal |
| Hospital | Care Giver |
| Community center | Kind Neighbor |
| Aid station | Humanitarian Hero |
| no building with 2 or more hands | World Hugger |

- If two buildings tie, the one that got its first hand earlier wins.
- Each archetype has a name, a one-line description and its own decorative card frame (a thin line broken by two hand-drawn ornaments in its category color, e.g. leaf sprigs for Forest Friend).
- The profile avatar (top right) shows the archetype. The user can retake the intro from there.

### Recommendation filter

- **On (default after the intro):** the globe shows only organizations and projects in the categories the user put hands on, ordered by hand count. World Hugger sees every category, ordered by a featured score.
- **Off:** every organization and project in the DB is shown.
- The toggle sits on the globe screen.

### Globe

- **Project pins** use their category color. Each pin is a white disc with a ring and the category's icon, the same one the project card shows. Until the user funds a project, ring and icon are grey. Once the user has made a project donation, ring and icon take the category colour and the pin grows logarithmically with the euros given (28 px, about +6 px per doubling, at most 56 px). Headquarters markers grow the same way with everything sent through the organization (12 px up to 24 px): "I gave here", not "this project is done" (see [ADR 0003](docs/adr/0003-pins-use-category-icons.md)).
- **Headquarters** have their own marker (square or logo).
- Clicking a pin opens the **project card**, anchored to its pin on the globe like an in-game callout (see the spike). It shows:
  - photos
  - title, organization, country, category
  - funding progress
  - the user's contribution
  - the admin share with its source
  - a link to the real project page
- **Search** (top right) finds organizations and projects. Picking a result flies the camera to it.
- The arc starts at the donor origin: the browser's location if the donor shares it, otherwise Munich ([ADR 0006](docs/adr/0006-donor-origin-live-location-munich-fallback.md)). The camera auto-fits to all destinations. With reduced motion, pins fade in and the globe doesn't auto-rotate.

### Donating

- **Wallet:** the left column of the globe screen, opposite the browse panel (a bottom sheet on phones). Top: "Given so far", everything the donor has sent before, in soft gold; the gift about to be paid shows in the "Review & pay" button. Middle, one area that changes: "Your gift" (every target, its coins and admin share) → paying → the flow receipt, then back to "Your gift" with Done. A **Receipts** tab next to "Your gift" lists every past payment (date, targets, total); a row opens its receipt in the same place, PDF included. Bottom: the coins.
- **No balance, pay at send:** like real donation sites, the donor doesn't load money first. Coins are unlimited and cost nothing until "Review & pay": pick a demo payment method (card, mobile wallet, bank transfer), "Pay €X", a short "Processing…", then the money flows. No real money moves and no card data is collected.
- **Coins:** €5 / €10 / €20 / €50 / €100 in stacks, plus a **custom coin** (type €1–€500, it becomes a coin with that label). The coins are polished gold with real depth, but stay calm: no spinning or sparkle, so they don't look like game coins (ADR 0003).
- **Drop targets:**
  - drop on a **project pin**: the money goes to that project
  - drop on an **organization tile** (bottom row) or a **headquarters marker**: the money goes to the whole organization
- **Bottom row:** the top 6–8 recommended organizations (featured ones when the filter is off), followed by "All organizations", which opens search.
- **Review step:** the wallet's "Your gift": one row per target (a project or "whole organization"), the admin share, the total, then "Review & pay".
- **Flight:** all arcs fly at the same time.
  - **Project donation:** you → headquarters (the admin share drops off, labelled with its real percentage) → project, whose pin lights up.
  - **Whole-organization donation:** you → headquarters. A large aura wave then spreads from the headquarters across the globe, and each of the organization's project pins pulses as the wave passes it.
- **Thank-you:** when the money lands, a short celebration pops up over the dimmed globe: a burst of gold coins and hearts (in the categories given to), a checkmark that draws itself, the amount counting up, what it buys, and the donor's archetype. "See where it went" closes it and the receipt in the wallet glows once. With reduced motion everything simply appears.
- **Flow receipt:** after each donation, the wallet's middle breaks down that one transaction, with "Download PDF" (a demo receipt, generated in the browser). Example: "€20 → Schools for Tomorrow: €1.60 admin (8%), €18.40 → Chikwawa classrooms ≈ 0.7 school desks." For a whole-organization donation it reads "distributed across N projects by the organization".

### My Impact tab

Kept approachable for normal people:

- **KPI row:** total given, projects, organizations, countries
- one sentence adding up impact units (e.g. "That's 4 school desks and 120 trees")
- **4 charts** (Recharts):
  1. by category (donut)
  2. by organization (horizontal bar)
  3. over time (line or area)
  4. where your money went: projects vs admin (stacked bar)

### Navigation

- Left: logo. Triple-clicking it is the hidden demo reset.
- Center: the tabs **Globe** and **My Impact**.
- Right: search and the profile avatar.

### Transparency data

- **Organization:** admin / program / fundraising %, seal if any (e.g. DZI Spenden-Siegel), link to the latest annual report, headquarters coordinates, logo.
- **Project:**
  - funding goal and progress
  - location
  - status
  - photos with credits
  - impact unit (e.g. "€25 = 1 school desk"), taken from the organization's own figures
- Every fact has a source URL.

### Backend and data

- Next.js route handlers, Drizzle ORM, SQLite via libSQL. The local DB file serves dev and the demo and works offline. Hosted, it runs on Turso on Vercel.
- **User state:** the archetype, hand allocation and donations are stored in the DB under an anonymous cookie ID, with no login. The My Impact numbers are computed with SQL. The hidden reset deletes that ID's rows.
- **AI ingestion:** an offline script (`scripts/ingest`). Input: an organization's URL or annual report. Claude (via `src/lib/ai.ts`) extracts the structured data, zod validates it, a human reviews the diff, and only then is it written to the DB. Nothing is live or scheduled, and there is no admin UI.
- **Dataset:** start with **6–8 organizations and about 20 projects**, then expand.

### Visual style

Airy, calm and professional: sky-to-white backgrounds, floating white panels with soft blue shadows, big rounded shapes and colored outline icons on white. Only the UI language of the reference design is used, not its mascots or illustrations.

| Role | Value |
|---|---|
| Page background | radial halo on every page: sky #A8E1FC across most of the screen, near-white #F7FBFE only at the edges |
| Globe | a semi-realistic texture: Natural Earth II recolored (`scripts/recolor-globe-texture.ts`). Deep blue ocean from about #19468F in deep sea to #356FCD along coasts; land keeps NE2's greens, sandy deserts and white ice, brighter and more saturated, with tamed highlights; no clouds, no borders |
| Primary (selected tab, links, primary buttons) | blue #2563B8 on a pale pill #E3EEFC; the lighter reference blue #4A8FE0 is only 2.8:1 on that pill |
| Impact (progress, funded, positive numbers) | green #2E7D50, never on buttons |
| Money (coins, flight, admin share) | gold #E9B949 |
| Surfaces | white floating panels; glass only on the organization row |
| Text | navy #1E293B |
| Category colors | clear hues readable on white, always with an icon or label |
| Mode | light only (docs/adr/0001-light-mode-only.md) |

These values now live in `src/styles/tokens.css` (including `globe-*` and `cat-*` tokens). `DESIGN.md` explains how to use them.

---

## Scope

**MVP**

1. Utopia intro and the archetype result
2. Globe with project and headquarters pins, the filter toggle and search
3. Coin drag-and-drop onto projects and organizations
4. Review step, then the batch money flight with the two-hop admin split
5. Project card anchored to its pin, and the flow receipt
6. My Impact tab: KPI row plus 4 charts
7. DB seeded by the ingestion script with 6–8 organizations and about 20 projects

**Nice to have**

1. Aura animation for whole-organization donations
2. "Travel there" 360° view (Photo Sphere Viewer, only for projects with a panorama)
3. A personal LLM-written sentence on recommendations, with a fallback text
4. A bigger dataset

**Out of scope**

- real payments and recurring donations
- auth (an anonymous cookie ID only)
- badges, levels and streaks
- live or scheduled ingestion, and any admin UI
- i18n and analytics

---

## Open points

- The exact look of the utopia intro and the blur-to-globe transition.
- Which 6–8 organizations and 20 projects to use (owner: James).
- Fine-tune the category colors once they're seen on the real globe (owners: RuiHnr and Tiffany).
