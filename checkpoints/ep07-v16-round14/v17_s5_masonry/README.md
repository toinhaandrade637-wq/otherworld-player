# S5 independent retaining masonry and quay rock repair
Based on ef607 V17 structure source. No game, actor, mechanism, red plaque,
original stairs/upper store/anchoring or core geometry changes. Patch only
islands.js; do not overwrite later S5 red plaque changes.

1. Actual screenshot B work5 sampled 7 brown road pixels, found the old
   random Icosahedron/Dodecahedron meshes penetrating the civil paving.
   Apply existing triangle-footprint clipping/bury routine to actual S5
   wharf, apron, central street, stairs, landings and court. A/R18, B/R24
   invalid offending clasts move vertically down only. All 9,188 other
   instances exactly unchanged; no RNG changes. All seven new rays hit
   local paving height .1; two nearby natural shore stones still visible.
2. Existing eight structural retaining solids per face unchanged. Their
   actual triangle surfaces carry bonded 6–15mm shallow course facing,
   staggered irregular course widths, rough material and individual 3D
   sides. Upper broad slope gets horizontal-elevation course pattern
   rather than blank concrete cap; original front real facade remains.
   No new roof, floor or access tier. Omit only fully submerged/buried
   facing and tiny degenerate faces; the actual continuous core remains.
   57,304 A/57,046 B added triangles, 8 meshes each; upper original
   camera 3,580 core ray samples, 3,336 hit real facing, 244 mortar.
   Max ray distance delta is grazing-incidence 0.181m, NOT normal thickness.
3. Exact original anchors, eight core position arrays, and all unchanged
   instance transforms verified; 37 registered source routes, 35 old pass
   still pass, two old failures remain, 4,661 actual steps, zero regression.
4. Stair brown pixels in upper screenshot are original box geometry m.wet
   (not clasts); no geometry correction needed. Their separate material
   replacement with existing S5 dressed paving is a possible later
   material-only improvement, not applied in this verified patch.

Tests: rock_rays.js islands.js; masonry_verify.js; route_test.js.
No GPU run. Actual render still required to judge whether the layering
satisfies film-quality visual target.
