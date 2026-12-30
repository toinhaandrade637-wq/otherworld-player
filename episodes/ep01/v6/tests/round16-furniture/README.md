# EP01 R14 practical furniture native audit

Copy this folder into episodes/ep01/v6/tests/round14-furniture and run from repository root:
    tmp="$(mktemp -d)"
    git show 8b477d4:episodes/ep01/v6/src/world.js > "$tmp/world.js"
    t=episodes/ep01/v6/tests/round14-furniture
    EP01_WORLD_JS="$tmp/world.js" node "$t/furniture-native.js" > "$tmp/before.json"
    node "$t/furniture-native.js" > "$tmp/after.json"

The fixture uses actual Three r160 world geometry and layout, with controlled canvas textures and visual actor hosts. It samples floor/load-bearing contacts through actual mesh triangles, checks 25 hip and 40 foot approach rays against the egg chair, 94 door approach samples and actual human/micro static furniture occupancy over room and dense sofa/table/entry regions. Vase/bowl cross-section rays test actual opposing wall surfaces. Fruit bottom and pair distances are measured from native geometry. Dry flower bore check uses each lower stem mesh vertex against actual vase inner-wall rays and upper-stem lowest vertex against actual rim. No real browser/GPU visual or continuous route claim.

The existing door location and correct egg-chair/desk geometry are untouched. Two default local fixes correct actual coaster/glass contact and sixth sofa foot; a separate vessel patch creates real hollow vase/bowl, supporting stems and separated fruit within existing glass-table footprint. Preserve original licensed assets and no color/tone changes.

Dense vessel stem side-face proof:
    node "$t/vessel-stem-native.js" > "$tmp/stems.json"

This checks actual lower stem edges sampled along their full length, native vase inner triangle clearances and conservative pairwise cylinder axis separation. Both node scripts are portable against the current EP01 v6 root and support EP01_WORLD_JS for a baseline source file.

R15 concurrent release: use current R15 modules and actual new furniture props, and baseline 8786bfcc, rather than R13:
    git show 8786bfcc:episodes/ep01/v6/src/world.js > "$tmp/world-r15.js"
    EP01_WORLD_JS="$tmp/world-r15.js" node "$t/furniture-r15-native.js" > "$tmp/r15-before.json"
    node "$t/furniture-r15-native.js" > "$tmp/r15-after.json"
    EP01_NATIVE_QUERY='?tables=0' EP01_WORLD_JS="$tmp/world-r15.js" node "$t/furniture-r15-native.js" > "$tmp/r15-legacy-before.json"
    EP01_NATIVE_QUERY='?tables=0' node "$t/furniture-r15-native.js" > "$tmp/r15-legacy-after.json"

R15 fixture uses actual sofaGlass mount and Residence.fitOut, with visual stage cavity/foil host groups at their real source positions and controlled canvas pixels; no complete stage actor or GPU claim. R15 already enabled the physically corrected table finish by default; only legacy tables=0 uses the orange stacking correction. All R15 new material/props remain.
