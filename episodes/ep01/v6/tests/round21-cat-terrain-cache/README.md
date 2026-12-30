# EP01 R20 → optional R21 terrain compute-cache proof

Baseline public commit: `22412a8180760080d9a468015a931818306f1cb6` (R20). The default, route-only and legacy cat loaders, story, actor, material/coat, room and rug are unchanged. Only the existing explicit `?catGait=route&catTerrain=footprint` selects the optimized terrain support. The old force-free terrain placement geometry is unchanged; this is **compute reuse**, not a new physical gait. Current baseline existing 16 triangle-crossings at t=503.56 remain (0 contained cat vertices). No final acceptance or GPU FPS claim.

The candidate uses exact cached world matrices and actual skin vertices only during a valid director gait. Every external solve and internal pose write invalidates the relevant cache; every physical support/triangle/edge evaluation remains in sequence. Live, idle and zero-blend frames use the original unchanged support solver. One solver owns the previous frame's pose. The new terrain loader cache key is `terrain-v8-cache-68d97ad19dea`.

## Reproduce

Node 22+ with the public repository checked out. Actual native GLTF bytes are loaded with image handle placeholders (no WebGL). The full-room audit requires installed `@napi-rs/canvas`, decodes real room textures, uses native geometry and actual current room/stage/actors, and has no GPU render.

Use the exact historical R21 integrated checkout (commit 9853b331440fd1987ac98f1f6518f1d9009972f3) for these historical proofs. R22 intentionally retired the decorative rug selector; see tests/round23-current-selector for current coat and selector validation. From repository root; use this directory as TESTS and public checkout as REPO. After applying the candidate patch, the baseline loader text is recovered exactly by reversing the two intentional import/getter edits; its public baseline SHA is asserted. The candidate source SHA is asserted as well. Before patch application set `CANDIDATE_SUPPORT` to the candidate support module file (provided in the patch). The harness does not edit the checkout.

```sh
INTEGRATED=1 BASELINE_HASHES="$TESTS/baseline-hashes.json" node "$TESTS/loader-contract.mjs" "$REPO"
FOCUS=1 node "$TESTS/exact-native.mjs" "$REPO"
FLAT=1 node "$TESTS/exact-native.mjs" "$REPO"
node "$TESTS/live-native.mjs" "$REPO"
node "$TESTS/contact-native.mjs" "$REPO"
node "$TESTS/benchmark-native.mjs" "$REPO"
FOCUS_ONLY=1 OUT_DIR=./terrain-room-dark node "$TESTS/full-room-native.mjs" "$REPO"
CAT_QUERY='?catGait=route&catTerrain=footprint&catCoat=grey&rugPile=legacy' \
  SMOKE=1 OUT_DIR=./terrain-room-grey-legacy node "$TESTS/full-room-native.mjs" "$REPO"
node "$TESTS/coat-contract.mjs" "$REPO"
CAT_QUERY='?catGait=route&catTerrain=footprint&catCoat=grey&rugPile=legacy' \
  node "$TESTS/coat-contract.mjs" "$REPO"
CAT_QUERY='?catGait=route&catTerrain=footprint&catCoat=grey&rugPile=legacy' \
  node "$TESTS/live-native.mjs" "$REPO"
```

Omit INTEGRATED before patch application. The 162 exact selector combinations compare dark/grey, short/legacy rug, default/route/terrain/legacy loader paths; only the terrain-selected cache key changes after integration. The optional `solid-native.mjs` and full dense run of `exact-native.mjs` are additional computational checks; targeted R20 evidence is the focused/flat/current-room/live/contacts described above. Benchmark is actual native rig update CPU, alternating A/B on one host, stage-less. It is not GPU frame time.
