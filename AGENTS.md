# AGENTS.md

Shared rules for every agent on this team (Claude Code, Cursor, Codex …). Change only with team agreement. Personal preferences go in `CLAUDE.local.md` (gitignored).

**Frontend work (anything rendered: pages, components, styles) → read [`DESIGN.md`](DESIGN.md) first.**
**Product details and the reasoning behind decisions → [`concept.md`](concept.md).**

## Project

- **Product:** Charitopia helps everyday donors give with confidence by showing on a 3D globe exactly where their money goes: from them, through the charity's headquarters (admin share visible), to real projects.
- **Event / track:** hackaTUM 2026 – IMC: Positive Social Impact ("Build tech that helps charity do more good").
- **Deadline:** 2026-11-29 10:00 CET. Code freeze 09:00.
- **Repo / live demo:** [github.com/RuiHnr/Charitopia](https://github.com/RuiHnr/Charitopia) / [charitopia-one.vercel.app](https://charitopia-one.vercel.app/)

### Demo script (north star)

Every task serves this flow. A task that doesn't improve it is out of scope.

1. The user lands on a blurred, empty globe: "Build your utopia". They drop 5 helping hands onto 6 buildings (school, forest, animal shelter, hospital, community center, harbor). No money is involved yet.
2. The app shows their charity archetype (e.g. "The Educator"). Twist: "Your utopia actually exists." The blur clears, continents appear, and the buildings turn into real project pins. The recommendation filter is on.
3. The user drags coins from the wallet onto project pins or organization tiles (or makes a custom coin), reviews the gift in the wallet and pays with a demo payment (no real money moves).
4. **Wow moment:** all arcs fly at the same time, from Munich via each charity's headquarters (where the admin share visibly drops off) to the projects, and the pins light up. A flow receipt shows exactly where every euro went.
5. The user opens the **My Impact** tab and sees their donations by category, by organization, over time, and projects vs admin.

### Scope

- **MVP:**
  - utopia intro with helping hands and the archetype result
  - globe with project and headquarters pins, the recommendation filter toggle and search
  - coin drag-and-drop onto projects (project donation) or organizations (whole-organization donation)
  - review step, then the batch money flight with the two-hop admin split
  - project card anchored to its pin, and the flow receipt
  - My Impact tab: KPI row plus 4 charts
  - SQLite DB seeded with 6–8 organizations and about 20 projects by the AI ingestion script
- **Nice to have (after MVP):**
  - aura animation for whole-organization donations
  - "Travel there" 360° view
  - a personal LLM sentence on recommendations
  - a bigger dataset
- **Out of scope:** real auth (an anonymous cookie ID only), payments (demo payment only), i18n, analytics/telemetry, admin panels (including any in-app "add organization" UI), recurring donations, badges/levels/streaks, live or scheduled data ingestion. A request that needs one of these → stop and ask.

## Stack

Use only this stack. New dependency → ask your human, then add a row here.

| Layer | Choice |
|---|---|
| Language | TypeScript strict |
| Frontend | Next.js 15 App Router, React 19 (server components by default) |
| Styling | Tailwind v4 + `src/styles/tokens.css` |
| UI | shadcn/ui in `src/components/ui`, themed via tokens |
| Icons | lucide-react |
| Globe | react-globe.gl (textures bundled locally, works offline) |
| Animation | Motion (framer-motion): drag-and-drop and UI motion |
| Charts | Recharts (My Impact tab) |
| PDF | jsPDF (the flow receipt's "Download PDF", in the browser, loaded on click) |
| Backend | Next.js route handlers |
| DB | SQLite via libSQL + Drizzle ORM. Local file for dev and the demo, Turso when hosted |
| LLM | Claude API, only via `src/lib/ai.ts`. Used by the offline ingestion script, not at runtime |
| Validation | zod |
| Hosting | Vercel, `main` auto-deploys |
| Package manager | pnpm |
| Globe texture | `@napi-rs/canvas` (dev only): `pnpm globe:texture` recolors Natural Earth II into `public/globe/earth.jpg` |

## Workflow

Each step is a skill (mattpocock-skills plugin). Run them in order:

1. **Plan:** `/grill-with-docs` sharpens the idea and records terms in `GLOSSARY.md` and decisions as ADRs in `docs/adr/`.
2. **Issues:** `/to-spec`, then `/to-tickets` publishes tracer-bullet GitHub issues.
3. **Build:** `/implement #<issue>` on branch `<prefix>/<issue>-<slug>` (prefix from the Team table).
4. **Test:** `/tdd` for logic (parsers, scoring, data transforms, API handlers).
5. **Review:** `/code-review` against `main`; fix findings.
6. **PR:** push the branch, `gh pr create` with the body from `/pr`, including `Closes #<issue>`.

**Humans merge every PR.** Agents never merge, never push to `main`, never force-push.

## Agent skills

### Issue tracker

Issues live in GitHub Issues on `RuiHnr/Charitopia`, managed with the `gh` CLI. See `docs/agents/issue-tracker.md`.

### Triage labels

The default five labels: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: one `GLOSSARY.md` and `docs/adr/` at the repo root. See `docs/agents/domain.md`.

## How to work

Priorities: working demo > clear UX > code quality > completeness > performance.

- **Tracer bullet first:** thin happy path end to end, edge cases after.
- **Keep the app runnable** after every commit.
- **Reuse** existing components and utils (`src/components/ui`, `src/lib`) before writing new ones.
- **Simplest thing that works.** Abstract on the third use, not the first.
- **Mocks behind the real interface:** typed data in `src/mocks` while an API isn't ready.
- **Every external call (LLM, API) has a timeout and a fallback** to cached/mock data. The live demo must survive a dead network.
- **Stay in your human's area** (see Team). Touching another area → mention it in the PR.
- **Flag shortcuts** with `// TODO(hackathon): …` and list them in your final message.

## Team

| Person | Area | Branch prefix |
|---|---|---|
| RuiHnr | UI design: `src/components`, page layouts in `src/app/**/page.tsx`, `src/styles/tokens.css`, `DESIGN.md` | `rui/` |
| Tiffany | UI design: `src/components`, page layouts in `src/app/**/page.tsx`, `src/styles/tokens.css`, `DESIGN.md` | `tiffany/` |
| tinytina | Logic and functionality: `src/lib` (archetype, recommendation filter, donation flow, globe state), `src/hooks`, wiring in `src/app` | `tina/` |
| James | Backend, DB, project data with AI: `src/app/api`, `src/lib/db`, `src/lib/ai.ts`, `prompts/`, `scripts/` (ingestion), `src/mocks`, deploy | `james/` |

The pitch is shared by everyone. RuiHnr and Tiffany split UI work per issue so they never edit the same component at the same time.

Shared files (`AGENTS.md`, `DESIGN.md`, `src/styles/tokens.css`, `package.json`, `src/lib/types.ts`) change only after a heads-up in team chat.

## Code conventions

- No `any`: `unknown` + zod at every boundary (request bodies, external APIs, LLM output).
- Files: components `PascalCase.tsx` (named exports, one per file), hooks `useThing.ts`, everything else `kebab-case.ts`.
- Shared types in `src/lib/types.ts`.
- API responses: `{ data: T }` or `{ error: { code, message } }`.
- Prompts in `prompts/*.md`, called only through `src/lib/ai.ts`.
- Errors: friendly UI state (DESIGN.md §States) + `console.error` with details.
- Comments explain *why*.
- Commits: Conventional Commits (`feat:`, `fix:`, `chore:` …).

## Secrets

Every env var is listed in `.env.example` with a comment; real values live in `.env.local` (gitignored). Secrets stay server-side: `NEXT_PUBLIC_*` is shipped to the browser.

## Definition of done

- `lint`, `typecheck`, `build` pass (scripts in `package.json`).
- Demo path checked in the browser. UI: verified with Playwright MCP per DESIGN.md.
- Loading, empty, and error states exist for anything async.
- No secrets, stray `console.log`, or dead code.
- `TODO(hackathon)` shortcuts listed in your final message.

## Hard guardrails

- Edit only files the task needs; no mass reformatting.
- Ask before destructive commands (`rm -rf`, DB drops, `git reset --hard`, history rewrites).
