# Optional desk wide-grain UV comparison
Base world exact safe desk + optimized optional cane R29 source f5b11663eeadbeabf3e7921b5427331a8272a0c0f45f9b9c9f6d7bfde7216c28. Candidate `deskWood=widegrain`. Existing public oak board texture unchanged. Actual original map visually has ~12–13 horizontal rows; original physical cross-tile .55m thus ~42–46mm flooring slivers repeated across broad desk. Candidate cross tile1.62m (~124–135mm joined boards), along1.575m (two repeats over 3.15m). Original/private table reference used for visual direction only, no pixels included. Existing geometry UV rolls continuously over bevel via actual face normal components and depth; no UV discontinuous threshold and no new texture/geometry/material/shader or render draw. Candidate compatible with pre-existing `deskMatte=1` but no actual GPU frame or visual acceptance claim. Default original UV exact.

```
QUERY='?deskWood=widegrain' node desk-board-native.js "$REPO" > board-candidate.json
node desk-board-native.js "$REPO" > board-default.json
python compare.py
```
Fixture isolated exact actual desk and actual Residence.drafting geometry, not full-room/lighting/gameplay. 38 true top triangle Jacobian metric p05/median/p95 all .95/.55m original vs1.575/1.62 candidate, all other actual geometry/material scalar and desk supports/occupancy exact; source UV only. `oak-map-scale.json` describes source image approximate seam count; not reference pixel reconstruction or precise physical survey.

The published R30 world matches candidate SHA 55990f15...; reproduce original R29 baseline with git show 2bfba555:episodes/ep01/v6/src/world.js > r29-baseline-world.js and set EP01_WORLD_JS to that file.
