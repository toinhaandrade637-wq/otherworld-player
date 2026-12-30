# R32 rear query activation correction
Exact R31 base e066b3bf46c93811f97b64a6e833e96d42fa354f incorrectly initialized the selected rearClear loader's terrain only for the unrelated footprint string. Main never called the setter. The fixed optional loader enables it for exact route+rearClear, keeps internal footprint diagnostic compatibility, and strict singleton production selector rejects duplicates. Default/ordinary route/settle/turn/legacy unchanged.
From repo root, after fix:

    node episodes/ep01/v6/tests/round32-cat-rear-query/rear-query-selector-r31-native.mjs episodes/ep01/v6/src/main.js
    node episodes/ep01/v6/tests/round32-cat-rear-query/rear-query-esm-native.mjs .
    OUT_DIR=./rear-fixed CAT_QUERY='?catGait=route&catTerrain=rearClear' node episodes/ep01/v6/tests/round32-cat-rear-query/rear-actual-query-native.mjs .

For historical exact R31 snapshot, run same query without and with HISTORICAL_FORCE=1 (only latter uses explicit setters). No full room, actor, or GPU claim. Current R32 actual main ESM/selector proof separate from R31 extracted-knot proof.
