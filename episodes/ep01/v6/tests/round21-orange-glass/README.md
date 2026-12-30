# R21 decorative orange-table glass

Copy orange-glass-native.js into episodes/ep01/v6/tests/round21-glass. From repository root:
    tmp="$(mktemp -d)"
    git show 22412a8:episodes/ep01/v6/src/world.js > "$tmp/world-before.js"
    t=episodes/ep01/v6/tests/round21-glass/orange-glass-native.js
    EP01_WORLD_JS="$tmp/world-before.js" node "$t" > "$tmp/before.json"
    node "$t" > "$tmp/after.json"
    EP01_NATIVE_QUERY='?tables=0' node "$t" > "$tmp/legacy-after.json"

Actual world geometry and Three r160 vertical rays on both decorative orange table glass and its axis; welded triangle manifold audit, actual static furniture occupancy. Canvas and actor visual hosts controlled mocks. No browser/GPU raster or gameplay optical proof. Underlying glass placement, exterior dimensions, material, other geometry and occupancy unchanged; interior floor and outer axis close only. Gameplay first/third optical containers separate.
