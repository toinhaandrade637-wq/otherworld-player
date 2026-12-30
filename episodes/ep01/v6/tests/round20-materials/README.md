# R22 flat quilt

The tall fringe geometry was retired. The rug fixture now checks absence of that mesh, casts against the six actual opening marks and verifies the top material. It also reports the occupancy fingerprints. Existing R20 results and the migration notes below refer to history only.

From the repository root run the following check with R22 or later.

    node episodes/ep01/v6/tests/round20-materials/rug-pile-native.js

The R20 instructions below require the original files at commit 22412a8, including that version of the fixture. Both rugPile options are retired in R22.

## R20 native material comparisons

The actual R19 source geometry was used for these native tests; image handles, canvas, cat visual host/renderer as stated in each fixture may be mocked. No new GPU compile, raster or real-device performance claim. Original R19 screenshots are historical grey-white captures, not this dark default.

Run the tabby comparison from repository root:

    tmp="$(mktemp -d)"
    EP=episodes/ep01/v6
    T="$EP/tests/round20-materials"
    git show 5a79b893:$EP/src/tabby-domestic.js > "$tmp/tabby-domestic.js"
    git show 5a79b893:$EP/src/tabby-guard.js > "$tmp/tabby-guard.js"
    EP01_NATIVE_ROOT="$EP" node "$T/tabby-r19-native.mjs" "$tmp" > "$tmp/old-grey.json"
    EP01_NATIVE_ROOT="$EP" EP01_NATIVE_QUERY='?catCoat=dark' node "$T/tabby-r19-native.mjs" "$tmp" > "$tmp/old-dark.json"
    node "$T/tabby-r19-native.mjs" > "$tmp/new-dark.json"
    EP01_NATIVE_QUERY='?catCoat=grey' node "$T/tabby-r19-native.mjs" > "$tmp/new-grey.json"

Compare physical/contact and material/geometry records; two coat modes are equal to corresponding R19 modes except the deliberate guard shader program key. Full raw proofs and exact result hashes in evidence/round20-dark-default. The independent QA script is a separate equivalent native fixture, its SHA is recorded in independent-summary.json.

For the final Photography match, retain the exact R19 checkout or use it as an isolated test input. The following reproduces the current final-source comparison; a different current coat will change unrelated visual fingerprints between the current and original historical R19 runs, so compare both arms using the same coat option:

    git show 5a79b893:$EP/src/photography.js > "$tmp/photo-before.js"
    node "$T/ceiling-final-native.js" "$tmp/photo-before.js" > "$tmp/full-baseline.json"
    node "$T/ceiling-final-native.js" > "$tmp/full-default.json"
    EP01_NATIVE_QUERY='?ceilingRadiance=match' node "$T/ceiling-final-native.js" > "$tmp/full-candidate.json"
    EP01_NATIVE_QUERY='?ceilingRadiance=match&optics=1' node "$T/ceiling-final-native.js" > "$tmp/full-excluded.json"

The R19 independent raw evidence includes actual native world, shared cast/stage, distant city, material stages, Residence and final Photography. The optional comparison normalizes relative area-weighted luminance after the final emitter .29 and pane gain1.36; direct lighting remains exact. This is not absolute photometry. Separate handoff proof records R19 prop parity but also an unresolved last pressure contact mismatch, not full gameplay acceptance.

The borderChenille decorative pile default is now capped to the specified 14mm scale (actual sampled maximum 13.467mm above the same mat). With the same fixed random seed, all 12,600 root positions, colors and topology, physical mat/knots, other meshes and measured occupancy are unchanged. To reproduce:

    git show 5a79b893:$EP/src/residence.js > "$tmp/residence.js"
    node "$T/rug-pile-native.js" "$tmp/residence.js" > "$tmp/rug-baseline.json"
    node "$T/rug-pile-native.js" > "$tmp/rug-default.json"
    EP01_NATIVE_QUERY='?rugPile=short' node "$T/rug-pile-native.js" > "$tmp/rug-explicit-short.json"
    EP01_NATIVE_QUERY='?rugPile=legacy' node "$T/rug-pile-native.js" > "$tmp/rug-legacy.json"

Default=short and legacy=original for all measured fields except query. Decorative fibre rays may affect the rendered appearance; no full dynamic optical/route or new GPU certification is claimed. Additional actual Residence opening native cold comparison is provided in tabby-r19-cold-native.mjs.
