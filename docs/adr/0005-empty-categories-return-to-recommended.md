# Empty categories return to Recommended; the globe starts on Munich

**Filter.** The filter popover has two buttons (All, Recommended) and a checkbox per category. Checking categories shows exactly those categories, so a donor can look past the recommendation without first pressing All. Unchecking the last category goes back to **Recommended**, not All: the twist promised "your utopia", and clearing a selection is not a request to leave it. **All** turns on only when the donor presses All (or, as before, when search opens a target the filter hides). It stays on until they press Recommended or finish or skip the intro. The Projects and Organizations tabs share this one state, because both read the same `browse()` result (ADR 0004). The rule lives in `chooseFilter` (`src/lib/browse.ts`).

We rejected treating an empty selection as All, which was the old behavior: the donor unchecked a box and lost the recommendation without pressing anything that said All.

**Starting point.** Every flight starts in Munich (`MUNICH` in `src/lib/flow.ts`, 48.137° N, 11.575° E). The intro camera looks at Europe near Munich (`INTRO_CENTER`), and the real globe starts (after the twist, a skip or a reload) on Munich's meridian at 30° N (`OVERVIEW`), so Munich sits just above the center. We rejected centering exactly on Munich: at the overview altitude it pushes the projects in Malawi, Mozambique and Bangladesh to the edge of the globe.

_Update:_ the starting point now follows the donor origin, which is Munich only until the browser shares a location ([ADR 0006](0006-donor-origin-live-location-munich-fallback.md)). For Munich, the start view stays as described here.
