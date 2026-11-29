# Spread overlapping markers instead of clustering them

As projects grow, nearby pins and headquarters overlap on the globe. We spread them: markers that would overlap are pushed slightly apart, only as far as they still overlap at the current zoom. Zooming in brings them closer to their true locations, but markers on (nearly) the same spot never stack, even close up. We don't merge them into clusters the way Airbnb or Booking.com do. Every marker has to stay a coin drop target, and in the flight every donation has to land on, and light up, the pin the donor chose. A cluster is neither a project nor an organization, so it can't take a coin, and an arc ending on a cluster hides where the money went.

The spread projects the markers the way the camera sees them, pushes them apart in screen pixels, and turns the result back into a shown lat/lng. Flights, arrival rings and admin chips then use the same shown position, and while a flight is under way the shown positions hold. Markers re-spread only once the camera rests (about 250ms after the donor lets go, or a camera flight ends), and they glide to their new spots. Nothing moves under the cursor while the donor turns or zooms. There's no priority (overlapping markers move apart equally) and no leader line to the true spot: exact location isn't promised.

We first tried a rotation-free version: angular distances at the zoom's screen scale. In the browser it failed, because that scale is only true at the view's centre. At overview zoom most markers sit 40–70° off-centre, where the globe squeezes the map 2–3×, and East Africa and South Asia still overlapped.

## Considered options

- **Clustering (zoom out → merge into a count bubble):** it would need an "expand the cluster" step before every drop, and it breaks the batch flight's "pins light up" moment. It pays off with hundreds of markers. We had 44.
- **Screen-space nudging every frame (CSS offsets):** exact, but it runs every frame, can't be unit-tested, and arcs would still end on the true, unshown coordinates.

## Consequences

- A pin shows roughly where its project is (see Pin and Spread in GLOSSARY.md).
- After a turn or zoom, markers glide a little to new spots. Each marker keeps one object while its look stays the same, because globe.gl only animates markers it can match by identity.
- Only what the globe shows is spread, so markers a tab hides push nothing. We first spread both tabs, so switching tabs never moved anything. But German headquarters you couldn't see kept pushing the European pins around. Now a tab switch is a short glide. During a flight only the positions it was planned on count. A headquarters that joins it stays at its true spot, where its river runs.
- The camera is read once per frame while the real globe shows. globe.gl reports only the donor's own zooming, not camera flights. A turn counts as finished once the camera moves well under a pixel per frame: the controls' damping keeps turning the globe by tiny amounts for a while after the donor lets go.
- We first switched the spread off at project-focus zoom, expecting overlaps to go away there. They didn't: projects 38 km apart, or on the very same spot, still stacked. The spread now runs at every zoom.
- We first re-spread while the camera moved, at snapped zoom steps and view centres. Markers twitched under the cursor every few degrees, and Europe pulsed while zooming. That's why it now waits for the camera to rest.
- Near the rim, where the globe curves away, there may be no room to push markers apart, so a few can still touch there.
- Very far out (past the last zoom step) the globe is too small to fit every marker, so they may overlap again.
- If the dataset reaches hundreds of markers in one region, revisit clustering.
