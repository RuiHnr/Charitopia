# Gold depth on coins

This supersedes the coin clause of [ADR 0002](0002-soft-depth-on-interactive-elements.md). Next to the soft-depth buttons, the flat gold coins looked cheap and gave no hint that they can be dragged. So coins now get their own depth: a metallic gold face, a rim, an embossed value and thickness drawn with offset shadows. They never get the blue glow. The meanings stay separate: blue soft depth means "press this", gold depth means "money you can drag". The coins stay restrained (no spin, sparkle or shine animation), which keeps ADR 0002's goal of no game-like chrome.

Every coin is gold, whatever its value. Values are told apart by size and the printed number, not by bronze, silver or coloured rims, because blue and green already mean "press" and "impact". The coins are our own design and never copy euro coin or banknote imagery (maps, buildings, the ring of stars), because the EU and ECB restrict reproductions. €5 and above are coins even though real euros are notes at that size: one drag object is simpler, and the glossary already calls it a Coin.

We considered ready-made 3D coin images (IconScout, Icons8). We rejected them: they need attribution or come with licence limits, they can't show our own value, and they would look inconsistent across values. The coin is pure CSS with no new dependency.
