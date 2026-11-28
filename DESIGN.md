# DESIGN.md

Design system for all UI. Goal: the app looks like one person designed it.

## Process (every UI task)

1. **Invoke the `/apple-design` skill** before designing or building UI.
2. **Ask your human for a reference** (Figma screenshot, React Bits component, URL) before building a new screen or component, and build from it. Skip only for small edits to existing UI.
3. **Build with tokens and `src/components/ui` primitives** (rules below).
4. **Verify with Playwright MCP:** screenshot at 1440×900 and 375 wide, in light and dark; tab through to check focus order and rings. Fix what looks off, then report.

## Principles

1. **One obvious primary action per screen.**
2. **Projector-readable:** judges see it from 5 m. Large type, high contrast, generous spacing.
3. **Calm base, loud moments:** neutral surfaces; `primary` for actions, `accent` (warm gold) only for money: coins, the money flow, the wow moment.
4. **Feels fast:** optimistic UI, skeletons, streamed AI output.
5. **Numbers over adjectives:** show the euro, the percentage and the source rather than claiming "transparent" or "high impact".

Personality: calm, trustworthy and warm, like a well-made field report. Natural colors from the globe (sky, leaf, sand), clear numbers, no hype and no game-like chrome outside the utopia intro.

## Tokens

**Source of truth: [`src/styles/tokens.css`](src/styles/tokens.css).** Tailwind's default palette is disabled there, so only token classes exist. Use exactly these:

| Token class | Use |
|---|---|
| `bg` | App background |
| `surface` / `surface-raised` | Cards, inputs / popovers, modals |
| `muted` | Subtle fills, hover, stripes |
| `border` | Dividers, input borders |
| `fg` / `fg-muted` / `fg-subtle` | Text / labels / placeholders, disabled |
| `primary` (+ `-hover`, `-fg`, `-soft`) | Primary buttons, links, focus, selected |
| `accent` (+ `-fg`) | Warm gold for money: coins, flight arcs, the admin-share chip, the wow moment, AI badges. Background only |
| `success` `warning` `danger` (+ `danger-fg`) `info` | Status, always paired with icon or text |
| `ring` | Focus ring |
| `globe-sky` / `globe-ocean` / `globe-land` / `globe-coast` / `globe-sand` | The globe scene only. The same in light and dark mode |
| `cat-education` `cat-environment` `cat-animals` `cat-health` `cat-community` `cat-emergency` | Category color: pins, chips, charts, organization rings. Always paired with an icon or label, never the only signal |

The palette comes from the globe: sky `#DFF2FB` is the app background, leaf `#84C199` the land, sand `#D2D0BA` the borders and muted fills. Buttons use the darker leaf `primary` (`#3E7D57`), because white text on `#84C199` is only about 2.3:1.

- Write `bg-surface`, `text-fg-muted`, `border-border`, `bg-primary text-primary-fg hover:bg-primary-hover`.
- Values come only from tokens and the Tailwind scale. Hex, `rgb()`, arbitrary `[...]` values, and inline styles are banned.
- Missing token → ask your human, add it to `tokens.css` with a team heads-up, then use it.
- Dark mode: `.dark` class on `<html>`; tokens switch automatically.

## Typography

| Role | Class | Font |
|---|---|---|
| Display (landing hero only) | `text-5xl font-bold` | `font-display` |
| h1 (one per page) | `text-3xl font-bold` | `font-display` |
| h2 | `text-2xl font-semibold` | `font-display` |
| h3 / card title | `text-lg font-semibold` | sans |
| Body | `text-base` | sans |
| Small / labels | `text-sm` | sans |
| Caption / badges | `text-xs font-medium` | sans |
| Code, IDs | `text-sm font-mono` | mono |

Inter + Space Grotesk + JetBrains Mono via `next/font`. Sentence case everywhere. `tabular-nums` on changing numbers. Reading text `max-w-prose`.

## Layout

- Spacing scale only: `1 2 3 4 6 8 12 16 24`. Inside components `2–4`, related elements `4–6`, sections `12–16`.
- Page container: `mx-auto max-w-6xl px-4 sm:px-6 lg:px-8`. Card grid: `grid gap-6 sm:grid-cols-2 lg:grid-cols-3`.
- Radius: `rounded-sm` badges, `rounded-md` buttons/inputs, `rounded-lg` cards/modals, `rounded-full` avatars/pills.
- Surfaces use `border border-border`. Shadows only on floating layers: `shadow-md` popovers, `shadow-lg` modals.

## Components

Primitives live in `src/components/ui/`.

- **Button:** `rounded-md font-medium transition-colors focus-visible:ring-2 ring-ring ring-offset-2 ring-offset-bg disabled:opacity-50`. Sizes `sm` h-8 px-3 text-sm · `md` h-10 px-4 · `lg` h-12 px-6. Loading shows a spinner at fixed width.
  - `primary` `bg-primary text-primary-fg hover:bg-primary-hover`: one per view
  - `secondary` `bg-surface border border-border text-fg hover:bg-muted`
  - `ghost` `text-fg-muted hover:bg-muted hover:text-fg`
  - `danger` `bg-danger text-danger-fg hover:opacity-90`: always behind a confirm step
  - `accent` `bg-accent text-accent-fg`: the one AI action per screen
- **Input:** `h-10 rounded-md border border-border bg-surface px-3 text-fg placeholder:text-fg-subtle focus-visible:ring-2 ring-ring`. Label above (`text-sm font-medium`), help/error below (`text-sm text-fg-muted` / `text-danger`).
- **Card:** `rounded-lg border border-border bg-surface p-6`.
- **Badge:** `rounded-sm px-2 py-0.5 text-xs font-medium`; neutral `bg-muted text-fg-muted`, primary `bg-primary-soft text-primary`, ai `bg-accent text-accent-fg`.
- **AI output:** marked with an `ai` badge or ✨, streamed with a blinking cursor, retry/edit always available.

## States (required for anything async)

- **Loading:** skeleton in the content's shape (`bg-muted animate-pulse rounded-md`) + short status line for AI ("Analyzing your file…"). Spinners only inside buttons.
- **Empty:** icon + one line + primary action.
- **Error:** plain-language `text-danger` message + "Try again" button.
- **Success:** toast bottom-right (4 s) or inline confirmation.
- **Disabled:** `opacity-50 cursor-not-allowed` + tooltip when the reason isn't obvious.

## Icons, motion, accessibility

- Icons: `lucide-react` only, `currentColor`; `size-4` inline, `size-5` in buttons, `size-6` standalone. Icon-only buttons get `aria-label`.
- Motion: `transition-colors duration-200 ease-out`; enters fade + 4–8px translate ≤ 320 ms. Big animation only for the wow moment. Durations are `--duration-*` tokens (zeroed under reduced motion).
- Semantic HTML (`<button>` actions, `<a>` navigation, labelled inputs), visible `focus-visible` rings, contrast ≥ 4.5:1.
