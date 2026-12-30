# Actual native micro-observer avoidance

R24's ordinary paused/pre-render micro walk checks actual posed V37 skin triangles and conservative closed-surface parity, not a solid bounding box. Same actual pose reuses exact skin and cached local triangle queries. Existing human walk and all game-state rules are unchanged. Default moving live micro is disabled with a visible explanation, while live human walk remains available. The explicit `observerCatLive=1` experimental path retains dynamic recovery with a visible performance warning. Playing a director scene closes micro exploration so it does not unintentionally turn into expensive moving observation.

Run with Node and @napi-rs/canvas, using the actual public repository and its runtime assets:

    FROZEN="$PWD" node episodes/ep01/v6/tests/round24-observer-cat/scoped-routing-unit.cjs
    FROZEN="$PWD" OUT=./observer-static.json node episodes/ep01/v6/tests/round24-observer-cat/observer-cat-r23-scoped-native.cjs

The routing test runs actual production function excerpts with DOM fixture; no browser/live score claim. The R23 frozen actual native static near test verifies 80 sweeps, 25 requested endpoints blocked by actual skin, all resulting points legal, actual human unchanged, and one posed build. Native median 0.630ms/p95 4.31ms/max9.20ms; rare initial inside recovery 678.706ms on the test host. These are not hardware browser/GPU FPS. Actual current cat geometry remains the same in the separately frozen R22 full conservative reference equivalence proof, with 557/557 decisions equal, 2,166,736 actual vertices compared max error 9.93e−16m and no actual cluster-bound misses. Rare dynamic live recovery costs remain unqualified.

The historical exact frozen source manifests, raw proof files and test SHA are under evidence/round24-observer-cat, including the separate r22-equivalence directory. The R24 production cache query on the script is an integration-only change, and the root routing fixture accepts that cache query. R23 added real chair/mascot furniture geometry, rechecked in the exact scoped native smoke. No image or visual final acceptance is implied.
