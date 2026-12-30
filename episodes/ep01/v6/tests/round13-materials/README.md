# EP01 R13 native material and seam tests

Place this folder under episodes/ep01/v6/tests/round13-materials in the repository. Run from repository root. All paths below are relative except generated temporary baseline files; no private source path required. For another installation set EP01_NATIVE_ROOT to its EP01 v6 directory.

Baseline source is the publicly committed R12 a040844. Do not overwrite the checked-out sources:
    tmp="$(mktemp -d)"
    git show a040844:episodes/ep01/v6/src/world.js > "$tmp/world.js"
    git show a040844:episodes/ep01/v6/src/director-wrapper.js > "$tmp/director-wrapper.js"
    t=episodes/ep01/v6/tests/round13-materials
    EP01_WORLD_JS="$tmp/world.js" node "$t/seam-native.js" > "$tmp/seam-baseline.json"
    EP01_NATIVE_QUERY='?sofaSeam=1' node "$t/seam-native.js" > "$tmp/seam-candidate.json"
    node "$t/foil-native.js" "$tmp/director-wrapper.js" episodes/ep01/v6/src/director-wrapper.js > "$tmp/foil-native.json"
    node "$t/desk-grade-native.js" "$tmp/world.js" > "$tmp/desk-baseline.json"
    EP01_NATIVE_QUERY='?deskMatte=1' node "$t/desk-grade-native.js" > "$tmp/desk-candidate.json"

All-three optional fixture:
    EP01_WRAPPER_JS="$tmp/director-wrapper.js" node "$t/combined-native.js" "$tmp/world.js" > "$tmp/combined-baseline.json"
    EP01_NATIVE_QUERY='?deskMatte=1&sofaSeam=1&foilFinish=1' node "$t/combined-native.js" > "$tmp/combined-candidate.json"
    node "$t/combined-native.js" > "$tmp/combined-default.json"

The seam test uses native closest points on actual seat triangles for each rendered TubeGeometry center/radial ring, not generic collision proxy. Foil test checks actual generated source color/rough/bump/paper material bytes plus actual geometry/ray and story support samples at ten script times. Desk test executes actual world, cast, stage and visual grades with actual image URL/size metadata but controlled canvas pixel model; no real GPU. Combined test additionally samples native physical-space occupancy grid across whole room and sofa area and outputs per-object graph signatures. Native fallback cat geometry is used in world tests, not V37 raster. Neither these tests nor idealized roughness/F0 values certify same-camera visual improvement or browser performance. Keep comparison flags opt-in until actual raster verification.

Optional exact native occupancy point changes (static actual world, no dynamic player movement):
    EP01_WORLD_JS="$tmp/world.js" node "$t/occupancy-seam-native.js" > "$tmp/occ-base.json"
    EP01_NATIVE_QUERY='?sofaSeam=1' node "$t/occupancy-seam-native.js" > "$tmp/occ-opt.json"
    node "$t/compare-native.js" "$tmp/combined-baseline.json" "$tmp/combined-candidate.json" "$tmp/combined-default.json" "$tmp/occ-base.json" "$tmp/occ-opt.json" > "$tmp/combined-compare.json"

This is a sampled static native occupancy gate, not continuous or interactive browser route acceptance.
