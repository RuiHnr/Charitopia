# Donor origin: the browser's location, with Munich as the fallback

Every flight used to start in Munich, wherever the donor was. "From you, through the charity, to the project" is more convincing when "you" is where the donor actually is. So the **donor origin** is now the browser's location if the donor shares it, and Munich (48.137° N, 11.575° E) otherwise.

**When we ask.** Once per visit, when the donor first reaches the real globe: after the twist, after Skip, or after a reload that skips the intro. Never during the intro, so the permission prompt can't cover the helping hands or the twist. The globe never waits for the answer: it opens on Munich and moves only if a location arrives. The answer is kept for the visit in `sessionStorage`, including a denial, so a reload neither asks again nor jumps.

**Fallback.** Munich whenever there is no location: the donor denies it, the browser has no geolocation (headless runs, Playwright), the lookup fails or times out (10 s after the donor allows it), or it returns unusable coordinates. `resolveOrigin` (`src/lib/origin.ts`) never rejects, so every path ends in a usable origin.

**What follows the origin.**
- The real globe's start view (`overviewFor`): the origin's meridian, 18° south of it (clamped to ±60°), so the start keeps the framing ADR 0005 chose for Munich. If a location arrives after the globe has opened, the camera glides there, unless the donor is looking at a picked target or money is flying.
- The flight: the first rivers start at the origin, and `FlowPlan.origin` records it, so a location that arrives mid-flight doesn't move a flight already in the air.
- The "Your hands first" sort: the hands still decide the category order. Within a category, the projects nearest the origin come first, and organizations whose headquarters is nearest. The other sorts ignore the origin.

**The marker.** A gold beacon with a pulsing halo and a label: "You" for a shared location, "Munich" for the fallback. It's gold because the money sets off from here (DESIGN.md: gold is money). It's round with no icon, so it doesn't read as a project pin (white disc with an icon) or a headquarters (dark square). It takes no pointer events, so it never blocks a pin or a coin drop. When the origin moves, the new marker fades and grows in while the camera glides. With reduced motion, the halo stays still and the marker appears at once.

**Privacy.** The location is rounded to two decimals (about 1 km) and never leaves the browser: no request carries it, and it's stored only in `sessionStorage`.

We rejected a "Use my location" button that asks only when pressed. It's quieter for the demo, but most donors would never press it, and the flight would keep starting in Munich for them. We also rejected asking on page load, because the prompt would cover the intro.
