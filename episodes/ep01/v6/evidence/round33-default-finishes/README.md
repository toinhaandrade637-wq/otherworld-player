R33 default finishes candidate from exact R32 0182b67. Existing optional satin egg gelcoat and metric widegrain tabletop UV now default. Preserve old explicit `eggFinish=satin` / `deskWood=widegrain` (same new default), singleton `eggFinish=legacy` or `deskWood=legacy` restores exact prior corresponding finish, duplicate/invalid defaults to new. No change to cane weave selector. Actual localized native material, geometry and occupancy tests; R32 separate actual combined browser candidate had seen satin broadens reflection and widegrain appears more like real timber, but not strict one-variable same-version raster A/B. Native here does not constitute GPU acceptance or all-room design approval. Exact default egg changes only `.roughness`, effective roughness derived field, `clearcoat` and coat roughness on four gelcoat material meshes. IOR, Fresnel, env, pigment, physical normal/roughness textures, shader hooks, lights, geometry, route unchanged. Table default changes only real worktop UV (38 surface triangles, 0.95×0.55m tile ->1.575×1.62m). Actual solid slab/legs/house/books/bowls/pencils/contact and occupancy unchanged. Original private references reviewed previously, none included.

```
REPO=/path/to/project-checkout
git -C "$REPO" show 0182b67:episodes/ep01/v6/src/world.js > r32-world.js
git -C "$REPO" show 0182b67:episodes/ep01/v6/src/visual-grade4-details.js > r32-grade4.js
cp "$REPO/episodes/ep01/v6/src/world.js" world-default-grain.js
cp "$REPO/episodes/ep01/v6/src/visual-grade4-details.js" grade4-default-satin.js
WORLD_JS=r32-world.js GRADE4_JS=r32-grade4.js node egg-native.js "$REPO" > egg-old-default.json
WORLD_JS=r32-world.js GRADE4_JS=r32-grade4.js QUERY='?eggFinish=satin' node egg-native.js "$REPO" > egg-old-satin.json
WORLD_JS=world-default-grain.js GRADE4_JS=grade4-default-satin.js node egg-native.js "$REPO" > egg-new-default.json
WORLD_JS=world-default-grain.js GRADE4_JS=grade4-default-satin.js QUERY='?eggFinish=legacy' node egg-native.js "$REPO" > egg-new-legacy.json
WORLD_JS=world-default-grain.js GRADE4_JS=grade4-default-satin.js QUERY='?eggFinish=satin' node egg-native.js "$REPO" > egg-new-explicit.json
WORLD_JS=world-default-grain.js GRADE4_JS=grade4-default-satin.js QUERY='?eggFinish=legacy&eggFinish=legacy' node egg-native.js "$REPO" > egg-new-duplicate.json
EP01_WORLD_JS=r32-world.js node desk-native.js "$REPO" > desk-old-default.json
EP01_WORLD_JS=r32-world.js QUERY='?deskWood=widegrain' node desk-native.js "$REPO" > desk-old-widegrain.json
EP01_WORLD_JS=world-default-grain.js node desk-native.js "$REPO" > desk-new-default.json
EP01_WORLD_JS=world-default-grain.js QUERY='?deskWood=legacy' node desk-native.js "$REPO" > desk-new-legacy.json
EP01_WORLD_JS=world-default-grain.js QUERY='?deskWood=widegrain' node desk-native.js "$REPO" > desk-new-explicit.json
EP01_WORLD_JS=world-default-grain.js QUERY='?deskWood=legacy&deskWood=legacy' node desk-native.js "$REPO" > desk-new-duplicate.json
python compare.py
```

Large raw reports are losslessly gzip compressed; compare.py works either form.
