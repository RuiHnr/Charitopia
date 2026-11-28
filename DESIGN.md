# DESIGN.md

Design system for all UI. Goal: the app looks like one person designed it.

## Process (every UI task)

1. **Invoke the `/apple-design` skill** before designing or building UI.
2. **Ask your human for a reference** (Figma screenshot, React Bits component, URL) before building a new screen or component, and build from it. Skip only for small edits to existing UI.
3. **Build with tokens and `src/components/ui` primitives** (rules below).
4. **Verify with Playwright MCP:** screenshot at 1440×900 and 375 wide; tab through to check focus order and rings. Fix what looks off, then report. Light mode only ([ADR 0001](docs/adr/0001-light-mode-only.md)).

## Principles

1. **One obvious primary action per screen.**
2. **Projector-readable:** judges see it from 5 m. Large type, high contrast, generous spacing.
3. **Desktop first, phone looks good too:** design at 1440×900, then give 375 wide its own layout (see Layout). Not just "it fits".
4. **Blue to act, green for impact, gold for money:** `primary` blue marks what you can click; `success` green marks good done (progress, funded, positive numbers); `accent` gold is only money (coins, the flight, the admin share, the wow moment). White is for panels.
5. **Feels fast:** optimistic UI, skeletons, streamed AI output.
6. **Numbers over adjectives:** show the euro, the percentage and the source rather than claiming "transparent" or "high impact".

Personality: airy, calm and trustworthy. Sky-to-white backgrounds, floating white panels with soft blue shadows, big rounded shapes, colored outline icons on white. We take the reference's UI language, not its illustration style: no mascots, no fluffy 3D art, no game-like chrome outside the utopia intro.

## Tokens

**Source of truth: [`src/styles/tokens.css`](src/styles/tokens.css).** Tailwind's default palette is disabled there, so only token classes exist. Use exactly these:

| Token class | Use |
|---|---|
| `bg` → `bg-end` | Page background, always as a static, centered halo `bg-radial from-bg from-60% to-bg-end bg-fixed` (sky across most of the screen, near-white only at the edges). Set on `body` already, so pages add no background of their own; the globe canvas is transparent so it shows through |
| `surface` / `surface-raised` | Floating panels and cards / popovers, modals. Both white |
| `muted` | Subtle fills, hover on white, stripes |
| `border` | Hairline, only where white sits on white (table rows, dividers inside a card) |
| `glass` / `glass-border` | The organization row only (see Components) |
| `fg` / `fg-muted` / `fg-subtle` | Navy text / labels and second lines / placeholders and disabled only (3:1) |
| `primary` (+ `-hover`, `-fg`, `-soft`) | Blue: selected text and icons, links, focus. `primary-soft` is the pale pill behind a selected or primary item |
| `accent` (+ `-fg`, `-soft`) | Gold, money only: coins, flight arcs, the admin-share chip, drop-target ring, the Send icon, total-given icon |
| `success` (+ `-soft`) | Green, impact: progress bars, funded states, positive numbers. Never a button color |
| `warning` `danger` (+ `danger-fg`) `info` | Status, always paired with icon or text |
| `ring` | Focus ring |
| `globe-ocean` / `globe-ocean-deep` / `globe-land` / `globe-coast` / `globe-sand` / `globe-ice` | The globe scene only. Baked into `public/globe/earth.jpg` by `pnpm globe:texture`: rerun it after changing one |
| `cat-education` `cat-environment` `cat-animals` `cat-health` `cat-community` `cat-emergency` | Category color: pins, chips, chart series, icons. Always paired with an icon or label, never the only signal |

Key values: text navy `#1E293B` (from the reference's notification icon), primary blue `#2563B8` on pale `#E3EEFC` (5.0:1; the reference's lighter `#4A8FE0` is only 2.8:1), green `#2E7D50`, gold `#E9B949`, background sky `#A8E1FC` → `#F7FBFE`.

- Write `bg-surface`, `text-fg-muted`, `bg-primary-soft text-primary`, `ring-accent`.
- Values come only from tokens and the Tailwind scale. Hex, `rgb()`, arbitrary `[...]` values, and inline styles are banned.
- Missing token → ask your human, add it to `tokens.css` with a team heads-up, then use it.
- No `dark:` variants: the app is light mode only.

## Typography

| Role | Class | Font |
|---|---|---|
| Display (landing hero only) | `text-5xl font-bold` | `font-display` |
| h1 (one per page) | `text-3xl font-bold` | `font-display` |
| h2 | `text-2xl font-semibold` | `font-display` |
| h3 / card title | `text-lg font-semibold` | sans |
| Body | `text-base` | sans |
| Small / labels | `text-sm` | sans |
| Caption / badges / second lines | `text-xs font-medium` | sans |
| Code, IDs | `text-sm font-mono` | mono |

Inter (sans) + Plus Jakarta Sans (display) + JetBrains Mono via `next/font` in `src/app/layout.tsx`. Sentence case everywhere. `tabular-nums` on changing numbers. Reading text `max-w-prose`.

## Layout

- Spacing scale only: `1 2 3 4 6 8 12 16 24`. Inside components `2–4`, related elements `4–6`, sections `12–16`.
- Page container: `mx-auto max-w-6xl px-4 sm:px-6 lg:px-8`. Card grid: `grid gap-6 sm:grid-cols-2 lg:grid-cols-3`.
- Radius: `rounded-sm` badges, `rounded-md` inputs, `rounded-lg` tiles, `rounded-xl` cards and panels, `rounded-full` buttons, chips, the tab panel, icon buttons, avatars.
- **Floating panels** (tab panel, project card, wallet, review, flow receipt, My Impact cards): `rounded-xl bg-surface shadow-md`, no border. Modals `shadow-lg`.
- **Globe screen, desktop:** the globe is full-bleed; everything floats over it as separate panels, never joined in one bar.
  - Header row (`absolute inset-x-0 top-0`, no background): logo standing free on the left (no panel; triple-click is the hidden reset), tab panel centered at about 40% width (`w-2/5 min-w-90 max-w-140`), round search and avatar buttons on the right.
  - Organization row floating at the bottom center.
- **Phone (< 640 px):** header keeps only the logo and the round buttons; the tab panel moves to the bottom (`fixed inset-x-4 bottom-4`); the organization row sits right above it as a horizontal scroll strip with snap (`snap-x snap-mandatory`); the globe fills the rest.

## Components

Primitives live in `src/components/ui/`. Buttons, chips and tabs are pills; nothing has a gradient.

- **Button** (`rounded-full font-medium transition-colors focus-visible:ring-2 ring-ring ring-offset-2 ring-offset-bg disabled:opacity-50`). Sizes `sm` h-8 px-3 text-sm · `md` h-10 px-4 · `lg` h-12 px-6. Icon left, `size-5`. Loading shows a spinner at fixed width.
  - `primary` `bg-primary-soft text-primary hover:bg-primary hover:text-primary-fg`: the Home-tab look. One per view
  - `secondary` `bg-surface text-fg shadow-sm hover:shadow-md`, icon in its own color: the "Surprise me" look
  - `ghost` `text-fg-muted hover:bg-muted hover:text-fg`
  - `danger` `bg-danger text-danger-fg hover:opacity-90`: always behind a confirm step
  - `icon` `size-11 rounded-full bg-surface text-fg shadow-sm hover:shadow-md` + `aria-label`: search, avatar, close
- **Send button** (review step only, bottom right): a white pill card `flex items-center gap-3 rounded-full bg-surface pl-3 pr-4 py-2 shadow-md hover:shadow-lg`. Left a gold coin icon in a round `bg-accent-soft` chip; middle two lines, the summary `text-xs text-fg-muted` ("€35 to 3 projects") above `text-base font-semibold` "Send"; right a `ChevronRight`. The repeated total is the last check before money moves.
- **Tab panel** (Globe | My Impact): a floating white pill `flex rounded-full bg-surface p-1 shadow-md`; each tab `flex-1 h-11 rounded-full flex items-center justify-center gap-2 text-sm font-medium`, icon and label side by side. Selected: `bg-primary-soft text-primary`, outline icon in `primary`. Unselected: `text-fg-muted hover:text-fg`. No outline, no solid fill, no gradient. Use `role="tablist"` / `aria-selected`.
- **Organization row:** the only glass: `rounded-xl border border-glass-border bg-glass p-2 shadow-md backdrop-blur-xl`, holding tiles in a row with `gap-2`. Ends with an "All organizations" tile that opens search.
- **Organization tile:** `w-28 rounded-lg bg-surface p-3 flex flex-col items-center gap-1 text-center shadow-sm`. Top the organization's real logo in a `size-10 rounded-md bg-surface` square (`object-contain`, full color); if the logo is missing, the organization's initials in `text-fg font-semibold`. Then the name `text-sm font-semibold text-fg` (line-clamp 2), then the admin share `text-xs text-fg-muted` ("8% admin").
- **Drop target while a coin hovers** (organization tile, project pin): `ring-2 ring-accent scale-105`, back on leave. Gold because money goes there; blue is reserved for clicking.
- **Input:** `h-11 rounded-md bg-surface px-4 text-fg shadow-sm placeholder:text-fg-subtle focus-visible:ring-2 ring-ring`. Label above (`text-sm font-medium`), help/error below (`text-sm text-fg-muted` / `text-danger`).
- **Card:** `rounded-xl bg-surface p-6 shadow-md`.
- **KPI row** (My Impact): one card `flex divide-x divide-border rounded-xl bg-surface py-4 shadow-md`; each cell `flex-1 flex flex-col items-center gap-1`: outline icon `size-6` in a round chip (total given: gold, on `bg-accent-soft`; the others `text-primary` on `bg-primary-soft` or `text-success` on `bg-success-soft`), number `text-2xl font-bold tabular-nums`, label `text-xs text-fg-muted`.
- **Badge / chip:** `rounded-full px-2.5 py-0.5 text-xs font-medium`; neutral `bg-muted text-fg-muted`, primary `bg-primary-soft text-primary`, impact `bg-success-soft text-success`, admin share `bg-accent-soft text-fg`.
- **AI output:** marked with an `ai` badge or ✨, streamed with a blinking cursor, retry/edit always available.

## States (required for anything async)

- **Loading:** skeleton in the content's shape (`bg-muted animate-pulse rounded-md`) + short status line for AI ("Analyzing your file…"). Spinners only inside buttons.
- **Empty:** icon + one line + primary action.
- **Error:** plain-language `text-danger` message + "Try again" button.
- **Success:** toast bottom-right (4 s) or inline confirmation.
- **Disabled:** `opacity-50 cursor-not-allowed` + tooltip when the reason isn't obvious.

## Icons, motion, accessibility

- Icons: `lucide-react` only, outline style, `currentColor`; `size-4` inline, `size-5` in buttons, `size-6` standalone. Icon-only buttons get `aria-label`.
- Motion: `transition-colors duration-200 ease-out`; enters fade + 4–8px translate ≤ 320 ms. Big animation only for the wow moment. Durations are `--duration-*` tokens (zeroed under reduced motion).
- Glass uses `backdrop-blur` over the WebGL globe: keep it to the one organization row so the globe stays smooth.
- Semantic HTML (`<button>` actions, `<a>` navigation, labelled inputs), visible `focus-visible` rings, contrast ≥ 4.5:1 for text.
