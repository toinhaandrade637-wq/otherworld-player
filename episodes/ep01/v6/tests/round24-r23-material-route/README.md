# Independent R22 → R23 material contact, navigation and cat smoke

Actual public R22 baseline `7dd95101809752a5bd1a3b0bfffc21cad365f1b1`; actual R23 published `0ac887ee75bd9fe2c27d4af644660d154c0a2e10`. R23 changed only the two EP01 source files listed in scope.json: furniture cane insert placement in world.js and cloth mascot fit in residence.js. The exact current R23 hashes were verified against the test candidate. No new visual or GPU claim.

Native test builds the actual full residential room/current actor+stage using native Three and real decoded room textures (`@napi-rs/canvas` required). The actual public GLTF model retains geometry and material handles using headless image placeholders, not GPU rendering. It checks mascot vertex rays to the actual ribbed seat, cane edge sample signed distances to the actual transformed cylindrical frame (analytic cylinder distance, not exact faceted triangle surface), and the production static occupancy plus real Walkthrough swept translation. The regional graph covers both desk chairs and doorway; dense local chair lattice and reachable grid are hashed. The existing conservative plan and actual desk clearance remain enforced. This is finite sampled route proof, not all-continuous-space or gameplay actor collision proof.

From any directory with Node 22+, set BASE and CANDIDATE to public checkouts at exact R22 and R23:

```sh
CHECK_DEFAULT=1 OUT_DIR=./proof-R22 SMOKE=1 node ./combined-room-native.mjs "$BASE"
CHECK_DEFAULT=1 OUT_DIR=./proof-R23 SMOKE=1 node ./combined-room-native.mjs "$CANDIDATE"
```

Each run builds the actual native room, computes contact and navigation result, actual knot ray checks, three high-risk optional gait old-vs-cache poses and three terrain-disabled poses. Cross-world compare relevant actual metrics by JSON, not private source snapshots.

Legality and routes: compare each mode's `legalHash`, `seenHash`, `denseChairHash`, `routes` and `doorAttempt`. Closed-human foyer target is deliberately separate (`nearestConnected:false`); open-human physical entry permits traversal. Micro sampled region has two legal points outside the connected component in baseline and candidate, explicitly unchanged. Both actual cane panels are tagged physical (not nonSolidDecal); effective tested occupancy is unchanged.

Cat smoke: compare A/B collision results, full skin/bone hash and specific root/quaternion/terrain proof. Existing optional terrain residual 16 surface crossings at t=503.56 with 0 contained vertices remains explicit. No final acceptance implied.
