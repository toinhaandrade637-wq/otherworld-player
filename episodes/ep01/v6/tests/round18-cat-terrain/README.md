# Optional terrain route: native selector and evidence

Run from the repository root:

- `node episodes/ep01/v6/tests/round18-cat-terrain/loader-contract.cjs`
- `node episodes/ep01/v6/tests/round18-cat-terrain/loader-contract.mjs .`

Both inspect the actual main.js selector with native VM; neither is a browser rendering test. The optional terrain route requires the two exact parameters `catGait=route&catTerrain=footprint`; default, route-only, legacy, and the separate `catCoat=dark` selection are unchanged.

Raw, compressed native actual geometry evidence, source hashes, scopes, ray comparisons and finite sample summaries are in evidence/round18-cat-terrain-optin. A current GPU visual/performance test and full actual game acceptance remain required. The residual soft yarn surface intersections are explicitly recorded; no force-simulation claim.

## Actual native room harness

Requires Node 24 and the `@napi-rs/canvas` package resolvable from the repo root.
From checkout root use a separate output folder:

    SMOKE=1 OUT_DIR=terrain-proof node episodes/ep01/v6/tests/round18-cat-terrain/full-room-native.mjs .

Omit `SMOKE=1` for the full terrain-active interval sweep. This constructs native room
geometry with decoded texture/canvas assets, actual skinned V37 model and stage/actor
meshes (the GLB image bitmap data is stripped for native model loading), not WebGL.

The current R21 selector contracts were updated for the optional exact compute-cache module; for original R18 loader/hashes use that historical checkout. The old support module is retained unchanged for live/idle. Current exact proofs are in tests/round21-cat-terrain-cache and corresponding evidence.
