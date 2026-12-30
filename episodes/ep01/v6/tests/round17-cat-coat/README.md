# Native dark tabby comparison

Place this folder in EP01 tests/round17-cat-coat. From repository root:
    tmp="$(mktemp -d)"
    git show a35d4ac:episodes/ep01/v6/src/tabby-domestic.js > "$tmp/tabby-before.js"
    t=episodes/ep01/v6/tests/round17-cat-coat/tabby-dark-native.mjs
    node "$t" "$tmp/tabby-before.js" > "$tmp/baseline.json"
    node "$t" > "$tmp/default.json"
    EP01_NATIVE_QUERY='?catCoat=dark' node "$t" > "$tmp/dark.json"
    cmp "$tmp/baseline.json" "$tmp/default.json"

Actual V37 transport and native GLTF skin, existing motion/contact and cold-open test fixtures, shader source non-rendering compilation callback inspection, image bitmap handles mocked. Default and candidate native cold-open/contact histories are exact. This is not an actual GPU shader compile or raster test.

Dark mode only when exact URL parameter catCoat=dark; shader code and cache keys are separate for main skin and seam (default unchanged); original source eye/nose, original UV, no artificial white patches. Existing R15 historical actual screenshots show default silver treatment vs original naturally dark mackerel, but no screenshot of this new optional variant has been produced.
