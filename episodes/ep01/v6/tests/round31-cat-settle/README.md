# EP01 optional terminal settle / native evidence
Historical full-room exact source: main commit `2bfba555ec50e34c2eb14efea1f125b8309728b9` (R29), original asset tree `b9ba9ec109c3547a6976a5ebbfd26cc308f693ae`. The optional candidate uses exact v37 transport and unchanged default material, geometry asset, story, root route, actual chip/actor/props. Only explicit `catGait=settle` (single value; no catTerrain) activates the separate loader. Route, turn, rearClear, legacy, dark/grey, boot progress and render diagnostic are independent.

Run from repository root after applying the candidate patch:
```sh
node episodes/ep01/v6/tests/round31-cat-settle/terminal-selector-r29-native.mjs episodes/ep01/v6/src/main.js
BASE_PORTAL=/path/to/current-R29-unmodified-portal.js node episodes/ep01/v6/tests/round31-cat-settle/terminal-portal-r29-native.cjs .
CAT_QUERY='?catGait=settle' node episodes/ep01/v6/tests/round31-cat-settle/terminal-stage-native.mjs .
CAT_QUERY='?catGait=settle' node episodes/ep01/v6/tests/round31-cat-settle/terminal-parity-native.mjs .
CAT_QUERY='?catGait=settle' node episodes/ep01/v6/tests/round31-cat-settle/terminal-live-native.mjs .
CAT_QUERY='?catGait=settle' node episodes/ep01/v6/tests/round31-cat-settle/terminal-stability-native.mjs .
OUT_DIR=./terminal-room-proof CAT_QUERY='?catGait=settle' node --max-old-space-size=3500 episodes/ep01/v6/tests/round31-cat-settle/terminal-room-native.mjs .
```
The room program requires `@napi-rs/canvas` resolvable by Node; actual room textures decoded, cat image handles substituted for headless native geometry, actual V37 GLTF transport/body/actor/prop geometry and real native collision audit. No WebGL shader, visual FPS, true dynamic animal mass or formal story acceptance inferred.

The stage test records both whole skin displacement and actual third-chip triangle contact at 20ms intervals (82 visits). Native references verify the actual authored time 536, not invented contact. Outside the optional window a separate nonchronological proof requires bit equality for full skin/bone/root/contact. Additional uniform-density contact-hull centroid proxy is explicitly not a physics dynamics solver. Candidate remains opt-in, not a default rollout.

R31 integration uses the R30 portal baseline ec8a70fd3d240e4d26bf7397018d75fc782811e8. For actual current portal contract: git show ec8a70f:portal.js > baseline-r30-portal.js; BASE_PORTAL=baseline-r30-portal.js node episodes/ep01/v6/tests/round31-cat-settle/terminal-portal-r30-native.cjs .
The R31 root selector/ESM/portal proof is current; the 82 stage / 25 room / 24 live evidence is explicitly historical R29 production. R30 default door back fitting and opt-in-only desk UV revision do not change the actor/stage asset topology. This is not a new R31 room re-run.
