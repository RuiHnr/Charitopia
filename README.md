# Charitopia

**Give with clarity, see your charity.**

Charitopia helps everyday donors give with confidence: a 3D globe shows exactly where their money goes, from them, through the charity's headquarters (admin share visible), to real projects.

Built at **hackaTUM 2026** for the IMC challenge *Positive Social Impact*: "Build tech that helps charity do more good."

**[Live demo](https://charitopia-one.vercel.app/)** · demo payment only, no real money moves.

## The problem

Many people hesitate to donate because they can't see where their money ends up: how much reaches the project, and how much stays in administration? And with thousands of charities, finding one that matches your own values is overwhelming.

## How it works

1. **Build your utopia.** You land on a blurred, empty globe and place five helping hands on six buildings: a school, a forest, an animal shelter, a hospital, a community center and a harbor. No money yet.
2. **Meet your archetype.** Charitopia turns your choices into a charity archetype, such as *The Educator*. Then the twist: *your utopia actually exists*. The blur clears, the continents appear and your buildings become real project pins, filtered to what you care about.
3. **Give with coins.** Drag coins from your wallet onto project pins or organization tiles, or make a coin with your own amount. Review the gift in the wallet and pay with a demo payment.
4. **Watch your money flow.** All donations take off at once, from you via each charity's headquarters, where the admin share visibly drops off, to the projects. The pins light up, and a flow receipt shows where every euro went. You can download it as a PDF.
5. **See your impact.** The **My Impact** tab shows you a dashboard to help you to keep track of your donations.

## Features

- **Utopia intro**: a minigame with helping hands that builds a donor profile and archetype
- **3D globe**: project and headquarters pins with category icons, markers that spread apart instead of clustering, search and a recommendation filter
- **Coin drag-and-drop**: donate to one project or to a whole organization; coin size shows its value
- **Wallet**: gift list, demo payment card, receipt history
- **Money flight**: a two-hop arc per donation that shows the admin split at the headquarters
- **Flow receipt**: every euro accounted for, downloadable as a PDF
- **My Impact**: a KPI row and four charts
- **Works offline**: globe textures, project images and logos are bundled, so the demo survives a dead network

## Tech stack

| Layer | Choice |
|---|---|
| Language | TypeScript (strict) |
| Frontend | Next.js 15 App Router, React 19 |
| Styling | Tailwind CSS v4, shadcn/ui, lucide-react |
| Globe | react-globe.gl (three.js), Natural Earth II texture |
| Animation | Motion (Framer Motion) |
| Charts / PDF | Recharts / jsPDF |
| Backend | Next.js route handlers, zod validation |
| Database | SQLite via libSQL + Drizzle ORM (local file, Turso when hosted) |
| Data ingestion | Claude API, offline only, with human review |
| Hosting | Vercel |

## Data

The demo dataset holds **12 organizations and 32 projects**. An offline ingestion script (`scripts/ingest.ts`) sends a charity's annual report or website to Claude. Claude extracts the organization, its headquarters, its admin share and its projects, with a source for each fact. The result is validated with zod and shown in the terminal, and it is only written to the database after a person types `approve`. The app itself never calls an LLM at runtime.

- How ingestion works: [`scripts/INGESTION.md`](scripts/INGESTION.md)
- Review of the demo dataset: [`data/demo/REVIEW.md`](data/demo/REVIEW.md)

## Run it

Needs Node 22.18+ and pnpm 10 (`corepack enable pnpm`).

```bash
pnpm install
cp .env.example .env.local   # local SQLite file by default
pnpm db:push                 # create or update the tables
pnpm db:seed                 # load the demo dataset (asks for review, run it in a terminal)
```

### For the demo: always a production build

```bash
pnpm build && pnpm start     # http://localhost:3000
```

`pnpm dev` compiles every page and API route the first time it is opened, so the first coin drop, payment or the first switch between Globe and My Impact can take several seconds. That's development only: in a production build the same actions take a fraction of a second. Never demo on `pnpm dev`.

Don't run `pnpm dev` and `pnpm build` at the same time in one folder: both write to `.next`, and the build fails (`ENOENT … .nft.json`). Stop the dev server first; if it still fails, `rm -rf .next` and build again.

### Developing

```bash
pnpm dev        # http://localhost:3000, hot reload
pnpm lint
pnpm typecheck
pnpm test
```

## Project structure

```
src/
  app/          pages and API route handlers (src/app/api)
  components/   UI components (shadcn/ui in components/ui)
  hooks/        React hooks
  lib/          logic: archetype, recommendation, donation flow, receipts, DB
  styles/       design tokens
scripts/        offline ingestion, seeding, globe texture
prompts/        LLM prompts (used only through src/lib/ai.ts)
data/demo/      reviewed demo candidates and sources
docs/adr/       architecture decision records
```

## Docs

- [`concept.md`](concept.md): product details and the reasoning behind them
- [`DESIGN.md`](DESIGN.md): design system and UI rules
- [`GLOSSARY.md`](GLOSSARY.md): domain terms
- [`docs/adr/`](docs/adr/): architecture decisions
- [`AGENTS.md`](AGENTS.md): team rules and workflow for humans and AI coding agents

## Team

| Who | Area |
|---|---|
| [RuiHnr](https://github.com/RuiHnr) | UI design |
| Tiffany | UI design |
| tinytina | Logic and functionality |
| James | Backend, database, AI data ingestion, deploy |
