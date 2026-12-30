# Identity fitting pipeline

The browser character is a real-time procedural preview. It is not presented
as a scan of an actor. The identity layer now has one explicit record per cast
member in `landmarks.js`.

Each record carries the following.

- front, 45-degree and 90-degree target landmarks
- radix, pronasale, subnasale, upper and lower vermilion, labiomental fold and
  pogonion side points
- eye corners, brow peak, nose wing, mouth corner, chin, ear and hairline points
- fixed preview camera metadata

`profile.js` reads the side contour from this record. `design.js` passes the
same record into the performer, and `heroAudit.js` reports coverage through
`window.__WORLD__.diagnostics().hero.identity`. This prevents a profile edit
from silently drifting away from the front and 45-degree targets.

## Required source upgrade for actor likeness

The current values are authored fit targets because the repository does not
contain licensed multi-view scans. To reach actor-level likeness, replace each
record with measured targets from a calibrated front/45/side capture, then fit
one neutral mesh across all views. The production asset should be built with a
neutral head mesh, semantic facial edge loops, multi-channel skin textures
including albedo, tangent normal, roughness and thickness, and a scalp-rooted
groom converted to narrow alpha-tested cards plus a small number of strand
curves.

The acceptance turntable is neutral grey, fixed exposure, no vignette, and
five views at 0, 45, 90, 135 and 180 degrees. A character passes only when
the landmark RMS, side contour continuity, skin channel ranges and hair edge
coverage all pass together. A pleasing front frame alone is not evidence of a
finished identity asset.
