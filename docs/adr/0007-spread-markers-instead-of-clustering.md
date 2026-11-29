# Spread overlapping markers instead of clustering them

As projects grow, nearby pins and headquarters overlap on the globe. We spread them: markers that would overlap are pushed slightly apart, only as far as they still overlap at the current zoom. Zooming in brings them closer to their true locations, but markers on (nearly) the same spot never stack, even close up. We don't merge them into clusters the way Airbnb or Booking.com do. Every marker has to stay a coin drop target, and in the flight every donation has to land on, and light up, the pin the donor chose. A cluster is neither a project nor an organization, so it can't take a coin, and an arc ending on a cluster hides where the money went.

The spread projects the markers the way the camera sees them, pushes them apart in screen pixels, and turns the result back into a shown lat/lng. Flights, arrival rings and admin chips then use the same shown position, and while a flight is under way the shown positions hold. The camera is snapped to zoom steps and a coarse grid of view centres, so markers settle a few times during a zoom or a long turn, not on every frame. There's no priority (overlapping markers move apart equally) and no leader line to the true spot: exact location isn't promised.

We first tried a rotation-free version: angular distances at the zoom's screen scale. In the browser it failed, because that scale is only true at the view's centre. At overview zoom most markers sit 40–70° off-centre, where the globe squeezes the map 2–3×, and East Africa and South Asia still overlapped.

## Considered options

- **Clustering (zoom out → merge into a count bubble):** it would need an "expand the cluster" step before every drop, and it breaks the batch flight's "pins light up" moment. It pays off with hundreds of markers. We had 44.
- **Screen-space nudging every frame (CSS offsets):** exact, but it runs every frame, can't be unit-tested, and arcs would still end on the true, unshown coordinates.

## Consequences

- A pin shows roughly where its project is (see Pin and Spread in GLOSSARY.md).
- Turning the globe a good way, or zooming, makes some markers shift a little. Markers jump rather than glide, because they're rebuilt as new objects whenever the layers change.
- The spread counts every marker the recommendation filter shows, on both side-panel tabs, even though each tab hides the other kind. A pin can therefore sit a little off to make room for a headquarters that tab doesn't show. We accept that so switching tabs, or a headquarters appearing during a flight, never moves a marker.
- The camera is read once per frame while the real globe shows. globe.gl reports only the donor's own zooming, not camera flights. Only a snapped change reaches the screen.
- We first switched the spread off at project-focus zoom, expecting overlaps to go away there. They didn't: projects 38 km apart, or on the very same spot, still stacked. The spread now runs at every zoom, with zoom steps and the view-centre grid scaled to the zoom.
- Very far out (past the last zoom step) the globe is too small to fit every marker, so they may overlap again.
- If the dataset reaches hundreds of markers in one region, revisit clustering.
