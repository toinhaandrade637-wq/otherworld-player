R32 physical egg chair back fixing tabs. Base R31 e066b3b and world SHA55990f15..., candidate 662a23d... . Same original 36×44×7mm tab thickness/XY footprint/position/material; actual dual-curved shell-shaped tab geometry replaces a flat plate with partial air gap. Real 36 sample contacts 12→36, actual enclosed outer shell clearance improves from 3.71 to18.59mm. Actual seat/cushion/rim/body/load path unchanged; not structural force certification or seated rig animation. Original provided chair reference privately inspected, none of its pixels copied. Candidate does not change the measured seat-back foam gap, orientation or chair material. Actual real world local floor, room walls/entry hall, complete egg chair, Grade4, V4 emblem and recessed pull and actual published R31 static walkthrough. Other unrelated room furniture/posed actors not built; Space's actual conservative plan still applies. No actual browser GPU or image acceptance.

```
REPO=/path/to/project-checkout
git -C "$REPO" show e066b3b:episodes/ep01/v6/src/main.js > r31-main.js
git -C "$REPO" show e066b3b:episodes/ep01/v6/src/world.js > baseline-world.js
# For isolated candidate, apply curved-tabs.patch in temporary R31 checkout; save its world as world-curved-tabs.js.
# The final combined R32 world is the current project source.
MAIN_JS=r31-main.js WORLD_JS=baseline-world.js node egg-structure-native.js "$REPO" > baseline-final.json
MAIN_JS=r31-main.js WORLD_JS=world-curved-tabs.js node egg-structure-native.js "$REPO" > curved-tabs-final.json
MAIN_JS=r31-main.js WORLD_JS="$REPO/episodes/ep01/v6/src/world.js" node egg-structure-native.js "$REPO" > r32-combined.json
python compare.py
```
Uses native @napi-rs/canvas for actual material art generation where needed, neutral unrelated image hosts. Closed threshold challenge is expected to be blocked. Human-eye passage and macro dimensions are geometry tests (proxy body ray samples rather than anatomical certification). Chair-front to closed-door approach256/256, closed threshold challenge30/83 blocked, open threshold403/403 to hall, micro behind chair101/101. All local occupancy exact vs base.

All three archived raw reports are gzip-compressed losslessly. Final R32 world SHA31c542ff… includes independent couch seam correction; the real current chair fixture yields the same data as isolated candidate except sourceSHA.
