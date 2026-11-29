# Charitopia

Charitopia helps everyday donors give with confidence: a 3D globe shows exactly where their money goes, from them, through the charity's headquarters (admin share visible), to real projects. Built at hackaTUM 2026. Team rules and the demo script are in [`AGENTS.md`](AGENTS.md); the product reasoning is in [`concept.md`](concept.md).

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
