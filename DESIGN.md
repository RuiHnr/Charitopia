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

Personality: airy, calm and trustworthy. Sky-to-white backgrounds, floating white panels with soft blue shadows, big rounded shapes, colored outline icons on white. Things you can press have soft depth (gradient, inner highlight, tinted glow); everything else stays flat ([ADR 0002](docs/adr/0002-soft-depth-on-interactive-elements.md)). We take the reference's UI language, not its illustration style: no mascots, no fluffy 3D art, no game-like chrome outside the utopia intro.

## Tokens

**Source of truth: [`src/styles/tokens.css`](src/styles/tokens.css).** Tailwind's default palette is disabled there, so only token classes exist. Use exactly these:

| Token class | Use |
|---|---|
| `bg` → `bg-end` | Page background, always as a static, centered halo `bg-radial from-bg from-60% to-bg-end bg-fixed` (sky across most of the screen, near-white only at the edges). Set on `body` already, so pages add no background of their own; the globe canvas is transparent so it shows through |
| `surface` / `surface-raised` | Floating panels and cards / popovers, modals. Both white |
| `muted` | Subtle fills, hover on white, stripes |
| `border` | Hairline, only where white sits on white (table rows, dividers inside a card) |
| `glass` / `glass-border` | The two glass panels only: side panel and wallet (see Components) |
| `fg` / `fg-muted` / `fg-subtle` | Navy text / labels and second lines / placeholders and disabled only (3:1) |
| `primary` (+ `-hover`, `-fg`, `-soft`) | Blue: selected text and icons, links, focus. `primary-soft` is the pale pill behind a selected or primary item |
| `primary-start` / `primary-soft-start` | Gradient starts of the solid (`→ primary → primary-hover`) and soft (`→ primary-soft`) buttons only |
| `shadow-depth-{solid,soft,raised}` (+ `-hover`, `-pressed`), `drop-shadow-depth-icon`, `shadow-glow-primary` (the intro's archetype popup) | Depth on pressable things only: inner highlight + tinted glow; pressed turns inset |
| `accent` (+ `-fg`, `-soft`) | Gold, money only: coins, flight arcs, the admin-share chip, drop-target ring, the Send icon, total-given icon |
| `success` (+ `-soft`) | Green, impact: progress bars, funded states, positive numbers. Never a button color |
| `warning` `danger` (+ `danger-fg`) `info` | Status, always paired with icon or text |
| `ring` | Focus ring |
| `globe-ocean` / `globe-land` / `globe-coast` / `globe-sand` | The globe scene only |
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
- **Floating panels** (tab panel, project card, My Impact cards): `rounded-xl bg-surface shadow-md`, no border. Modals `shadow-lg`.
- **Globe screen, desktop:** the globe is full-bleed; everything floats over it as separate panels, never joined in one bar.
  - Header row (`absolute inset-x-0 top-0`, no background): logo standing free on the left (no panel; triple-click is the hidden reset), tab panel centered at about 40% width (`w-2/5 min-w-90 max-w-140`), round search and avatar buttons on the right.
  - Organization row floating at the bottom center.
- **Phone (< 640 px):** header keeps only the logo and the round buttons; the tab panel moves to the bottom (`fixed inset-x-4 bottom-4`); the organization row sits right above it as a horizontal scroll strip with snap (`snap-x snap-mandatory`); the globe fills the rest.

## Components

Primitives live in `src/components/ui/`. Buttons, chips and tabs are pills. **Soft depth marks what you can press** ([ADR 0002](docs/adr/0002-soft-depth-on-interactive-elements.md)): buttons and the selected tab get a gradient, a white inner highlight and a blue-tinted glow; panels, cards, tiles and chips stay flat.

**Coins have gold depth** ([ADR 0003](docs/adr/0003-gold-depth-on-coins.md)): a lit gold face (`coin-light → accent → coin-rim`), a rim, an engraved inner ring, the value with a white emboss, and an edge below the face (`shadow-depth-coin`). Never the blue glow, never another metal or colour, and no spin or shine animation. Values differ by size (€5 44px up to €100 56px) and the number. Each value is a **coin stack** of up to 3 coins, every one showing its value: the top coin drags, and a value the wallet can't cover shows as one dimmed coin. A coin dropped on a target vanishes where it landed (it's given, so it never flies back), and at that moment the stack refills from the bottom if the wallet still covers it. Only a drop away from any target snaps back.

- **Button** (`<Button variant size ringOffset>` from `src/components/ui/Button.tsx`; links that look like a button use `buttonClasses(variant, size, ringOffset)`). Pill, `font-medium`, `focus-visible:ring-2 ring-ring ring-offset-2`, `disabled:opacity-50`. `ringOffset="surface"` when it sits on a white panel so the ring gap matches. Sizes `sm` h-8 px-3 text-sm · `md` h-10 px-4 · `lg` h-12 px-6 · `icon` size-11 (+ `aria-label`). Icon left, `size-5`. Loading shows a spinner at fixed width.
  - `solid`: diagonal gradient `primary-start → primary → primary-hover` (light sky corner, primary under the label), white text, blue glow. **The one main action per view**: Send, Review, error-state "Try again", empty-state action
  - The intro's "See my archetype" popup is a white card over the globe that is one button as a whole: a `solid` icon disc, a heading, one line and a `solid`-look pill, with `shadow-glow-primary` (blue ring and halo) so it stands off the sun-lit globe.
  - `soft`: `primary-soft-start → primary-soft` top to bottom, `text-primary`, inner highlight. Normal and second actions (project page link, Keep editing next to Send)
  - `raised`: `surface → muted` top to bottom, `text-fg`, white highlight, blue-tinted shadow. Round icon buttons (search, close search, close card), the remove-coin buttons in review
  - `ghost`: flat, `text-fg-muted hover:bg-muted hover:text-fg`. Quiet inline actions (the retry inside the project card, the intro's Skip)
  - `danger`: flat, `bg-danger text-danger-fg hover:opacity-90`: always behind a confirm step
  - Depth looks: hover grows the glow and lifts 1px; press scales to 97% and the shadow turns inset. Motion only under `motion-safe`, never when disabled
- **Avatar:** the raised-white look without hover or press (it isn't clickable).
- **Send button** (review step, bottom right): `solid` `lg`, label "Send" (or "Try again" after an error), spinner while sending.
- **Tab panel** (Globe | My Impact): a floating white pill `flex rounded-full bg-surface p-1 shadow-md`; each tab `flex-1 h-11 rounded-full flex items-center justify-center gap-2 text-sm font-medium`, icon and label side by side. Selected: the soft look (`bg-linear-to-b from-primary-soft-start to-primary-soft text-primary shadow-depth-soft`), outline icon in `primary` with `drop-shadow-depth-icon`. Unselected: `text-fg-muted hover:text-fg`. Use `role="tablist"` / `aria-selected`.
- **Glass panels** (side panel on the right, wallet on the left): the only glass: `rounded-xl border border-glass-border bg-glass p-2 shadow-md backdrop-blur-xl`, holding white pieces (`rounded-lg`/`rounded-xl bg-surface shadow-sm`) that float on it with `gap-2`: the shared tab bar, then tiles or cards. Both resize from their inner edge with the same grip. The side panel ends with a search tile. The wallet floats a header card ("**$105** given so far": the amount big, the rest small), the tabs, each gift as its own card with a totals card pinned under them, a coins card, and the solid checkout button on the glass. On the wallet the glass is a separate layer behind the content, so a dragged coin isn't trapped under the side panel.
- **Organization tile:** `w-28 rounded-lg bg-surface p-3 flex flex-col items-center gap-1 text-center shadow-sm`. Top the organization's real logo in a `size-10 rounded-md bg-surface` square (`object-contain`, full color); if the logo is missing, the organization's initials in `text-fg font-semibold`. No category ring around the logo. Then the name `text-sm font-semibold text-fg` (line-clamp 2), then the main category as the project card's category pill (none without one), then the project share as an impact chip ("92% to projects"), the same chip as on the detail cards. A **project tile** is the same, with its organization's logo and the project title.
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
- Glass uses `backdrop-blur` over the WebGL globe: keep it to the two glass panels so the globe stays smooth.
- Semantic HTML (`<button>` actions, `<a>` navigation, labelled inputs), visible `focus-visible` rings, contrast ≥ 4.5:1 for text.
