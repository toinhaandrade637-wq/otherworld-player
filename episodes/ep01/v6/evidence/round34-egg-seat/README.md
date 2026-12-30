Optional EP01 egg chair rear cushion junction candidate. Exact published R33 f6f8351 world d191e036... and Grade4 cc75cd34...; candidate world aa5737b5... . Existing `eggSeat` absent/unknown/legacy/duplicates remain byte-identical native ordinary geometry and material; exact singleton `eggSeat=joined` activates only the rear foam extension and real contoured pan rear section. Portal independently propagates exact singleton `joined` only to EP01, preserves all other URL flags/order and scenes; direct R33 base patch or current staged R34 cat portal patch are different context alternatives, do not apply both. No original confidential reference images included.

User reference shows a deep retro open sphere chair and seat/back visually adjacent; true original measured lower body pad gap 115–119mm, may be intentional crevice, no original exact dimensions. Optional revision extends rear 108mm, keeps 1,228 front position/UV vertices unchanged (not a claim unchanged lighting/texture projection), fits actual rear rigid pan and lower foam actual contact, true lower clearance at least 8.04mm without seat/back edge-triangle intersection (397 AABB candidates, 0 edge crossings). Actual shell inner clearance >=6.23mm foam / >=9.71mm pan, native actual braces unchanged, 6,728 local static human/micro occupancy bits exact. Grade4 only the seat repeat mapping adapts to new physical area; actual PBR map bytes and every other material incl. new default satin/lighting unchanged. No claim human animation or engineering load certification.

Four actual bounded illustrative adult pose proxy runs: baseline and joined with conservative uniform limb capsules, both again with explicit 35% thigh / 40% shank anatomical taper approximation; real hard-shell, rim, structural pan/brace mesh triangle tests, sole-plane parquet support and soft seat/back contact. Original already passes plausible medium/tall tapered adult poses with knee90–110 and no hard mesh collision; optional candidate also. Short illustrative subject still requires >35mm thigh cushion compression, no all-population guarantee. Preserve ordinary shape by default; this is a reference seam/physical rear foam support option, not proven necessary ergonomic change. No raster/GPU claim; need actual same-source same-camera check and user preference. Full room, actual live characters and game are outside local test. No music/audio generated.

```
REPO=/path/to/project-checkout
git -C "$REPO" show f6f8351:episodes/ep01/v6/src/world.js > r33-world.js
git -C "$REPO" show f6f8351:episodes/ep01/v6/src/visual-grade4-details.js > r33-grade4.js
cp "$REPO/episodes/ep01/v6/src/world.js" r33-joined-seat.js
WORLD_JS=r33-world.js node joined-seat-fast.js "$REPO" > refined-old-native.json
WORLD_JS=r33-joined-seat.js QUERY='?eggSeat=joined' node joined-seat-fast.js "$REPO" > refined-joined-native.json
WORLD_JS=r33-joined-seat.js node joined-seat-fast.js "$REPO" > refined-default-native.json
WORLD_JS=r33-joined-seat.js QUERY='?eggSeat=legacy' node joined-seat-fast.js "$REPO" > refined-legacy-native.json
WORLD_JS=r33-joined-seat.js QUERY='?eggSeat=unknown' node joined-seat-fast.js "$REPO" > refined-invalid-native.json
WORLD_JS=r33-joined-seat.js QUERY='?eggSeat=joined&eggSeat=joined' node joined-seat-fast.js "$REPO" > refined-duplicate-native.json
WORLD_JS=r33-world.js GRADE4_JS=r33-grade4.js node joined-grade4-native.js "$REPO" > joined-grade4-base.json
WORLD_JS=r33-joined-seat.js GRADE4_JS=r33-grade4.js QUERY='?eggSeat=joined' node joined-grade4-native.js "$REPO" > joined-grade4-candidate.json
WORLD_JS=r33-world.js node egg-pose-proxy-native.js "$REPO" > pose-baseline.json
WORLD_JS=r33-joined-seat.js QUERY='?eggSeat=joined' node egg-pose-proxy-native.js "$REPO" > pose-joined.json
WORLD_JS=r33-world.js node egg-pose-tapered-native.js "$REPO" > pose-tapered-baseline.json
WORLD_JS=r33-joined-seat.js QUERY='?eggSeat=joined' node egg-pose-tapered-native.js "$REPO" > pose-tapered-joined.json
node portal-seat-native.cjs "$REPO" > portal-seat-proof.json
python compare-joined.py
```
All tests use actual authored local chair/floor and native Three geometry, actual Grade4 DataTexture maps in material test, neutral unrelated image hosts. Portal exact URL tests use actual catalog; no browser. Current R34 cat portal source copy SHA27b856... only independent option line added after continuous flag; resulting e80265b6... .

Large original JSON reports are losslessly gzip-compressed; compare-joined.py accepts either. Historical actual local geometry/pose tests are R33 base and R34 identical world candidate.
