# Native dark tabby comparison

For R20, run both modes from the repository root. Each run checks the
selected shader, repeatable reach and contact. The original natural dark coat
is now the default; the historical grey-white coat requires an explicit query.

    t=episodes/ep01/v6/tests/round17-cat-coat/tabby-dark-native.mjs
    node "$t"
    EP01_NATIVE_QUERY='?catCoat=grey' node "$t"

## Historical comparison at ab85bd3

Use the R17 checkout, including the original test script, for the original byte comparison.
    tmp="$(mktemp -d)"
    git show a35d4ac:episodes/ep01/v6/src/tabby-domestic.js > "$tmp/tabby-before.js"
    t=episodes/ep01/v6/tests/round17-cat-coat/tabby-dark-native.mjs
    node "$t" "$tmp/tabby-before.js" > "$tmp/baseline.json"
    node "$t" > "$tmp/default.json"
    EP01_NATIVE_QUERY='?catCoat=dark' node "$t" > "$tmp/dark.json"
    cmp "$tmp/baseline.json" "$tmp/default.json"

Actual V37 transport and native GLTF skin, existing motion/contact and cold-open test fixtures, shader source non-rendering compilation callback inspection, image bitmap handles mocked. Default and candidate native cold-open/contact histories are exact. This is not an actual GPU shader compile or raster test.

At historical R17, dark mode only when exact URL parameter catCoat=dark; shader code and cache keys are separate for main skin and seam (default unchanged); original source eye/nose, original UV, no artificial white patches. Existing R15 historical actual screenshots show default silver treatment vs original naturally dark mackerel, but no screenshot of this new optional variant has been produced.
