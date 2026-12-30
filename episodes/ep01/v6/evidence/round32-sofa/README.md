R32 EP01 couch true seam bedding. Published base ec8a70f and world SHA55990f15... . Candidate single selector change only `sofaSeam` default equals already existing physical sewn offset `.00038m`; `sofaSeam=0` or `legacy` restores prior `.00112m`. Existing `sofaSeam=1` remains equivalent to current default. Cord radius1.24mm unchanged. No alteration to source reference geometry, material/light/shader/gameplay logic, physical drape/floor or story props. Original private room references were viewed only; no reference imagery included.

Native current isolated exact authored floor/rug, complete upholstered couch (all seats/back/base, loose pillows, full real floor-contact throw including hem, feet), exact real stage first-trip cavity through cloth ramp, exact Residence.underside and SofaGlass. Art hosts neutral Canvas (no original reference materialization). Actual static room occupancy and exact published R30 main callback, real Space/Walthrough, mesh contact triangles and route cloth sweep. NO full posed actor/cat/live in-browser game or scene raster claim. Stage and unrelated full-room furnishings not simulated. All non-cord geometry, support, cavity and throw exact. Human grid only releases pre-existing conservative collision points; micro no change. Geometry true sewn attachment fixed but no claim visible dark seam appearance accepted.

From this directory, set `REPO` to the project checkout. Native evidence was frozen against published R30 source; reconstruct the exact sources for reproduction:
```
git -C "$REPO" show ec8a70f:episodes/ep01/v6/src/main.js > r30-main.js
git -C "$REPO" show ec8a70f:episodes/ep01/v6/src/world.js > baseline-world.js
cp "$REPO/episodes/ep01/v6/src/world.js" candidate-world.js
```
Run from this evidence directory. The archived JSON is losslessly gzipped; compare.py accepts either form.
```
MAIN_JS=r30-main.js WORLD_JS=baseline-world.js node seam-r31-native.js "$REPO" > r30-baseline-native.json
MAIN_JS=r30-main.js WORLD_JS=baseline-world.js QUERY='?sofaSeam=1' node seam-r31-native.js "$REPO" > r30-optin-native.json
MAIN_JS=r30-main.js WORLD_JS=candidate-world.js node seam-r31-native.js "$REPO" > r31-default-native.json
MAIN_JS=r30-main.js WORLD_JS=candidate-world.js QUERY='?sofaSeam=legacy' node seam-r31-native.js "$REPO" > r31-legacy-native.json
MAIN_JS=r30-main.js WORLD_JS=candidate-world.js QUERY='?sofaSeam=0' node seam-r31-native.js "$REPO" > r31-zero-native.json
node ergonomics-native.js "$REPO" > ergonomics-native.json
python compare.py
```
Node `@napi-rs/canvas` required; raw native canvas artwork is not compared to browser raster. Physical section uses a real seat surface near the rounded lip at crown−45mm and back contact at crown+65mm and +200mm, not ergonomic certification; some end slices intentionally lack closed back. Source callback hash unchanged by concurrent unrelated root startup candidate. Full published source main frozen from Git ec8a70f, no raw script/rules copies.
