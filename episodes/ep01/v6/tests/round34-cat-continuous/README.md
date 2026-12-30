# EP01 optional continuous route final-step planner
Exact published R32 base 0182b673ae2f58eb4c30f3ceac60dfc7b13359a1, corrected rear terrain gait preserved outside authored 534.6–536 terminal approach. Explicit single catGait=continuous with no catTerrain activates new independent loader/support. Actual target final paw anchors from original real third-chip hovering pose; no root/timing edits, existing original contact at536.
Run from repo root after isolated candidate patch:
    node episodes/ep01/v6/tests/round34-cat-continuous/route-terminal-v3-selector-native.mjs episodes/ep01/v6/src/main.js
    node episodes/ep01/v6/tests/round34-cat-continuous/route-terminal-v3-esm-native.mjs .
    node episodes/ep01/v6/tests/round34-cat-continuous/route-terminal-v3-production-stage-native.mjs .
    node episodes/ep01/v6/tests/round34-cat-continuous/route-terminal-v3-production-parity-native.mjs .
    node episodes/ep01/v6/tests/round34-cat-continuous/route-terminal-v3-production-live-native.mjs .
    OUT_DIR=./continuous-room-proof node --max-old-space-size=3500 episodes/ep01/v6/tests/round34-cat-continuous/route-terminal-v3-room-native.mjs .
Room requires Node @napi-rs/canvas installed/resolvable. Native actual cat GLTF/body/closed skin/actors/props/room, no GPU or force dynamics. Scope JSON distinguishes full room original authored bezel contact from stage-only sample. R32 portal patch historical, rebase after R33 final flags. No default rollout.
