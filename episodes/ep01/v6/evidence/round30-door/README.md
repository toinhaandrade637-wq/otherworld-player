EP01 R29 door support and metric-stroke native candidate. Exact R29 world `f5b11663...`; original V4 geometry/material source e0c24014... . No original private-image pixels copied. Source `inlay.js` is physical support only; `metric.js` includes support and optional `doorSamples=metric`. Apply the independent first patch, optionally second patch. Native proof builds actual local authored wall/hall, door, orange chair with actual production helper source, Grade4 and recessed pulls; unrelated textures placeholder (not actual room photometry); uses real Node `@napi-rs/canvas` Canvas2D raster for door maps. No browser render, image, performance or whole-game claim. User reference reviewed privately, not included. Commands from this directory (set exact repo absolute or relative path):

```
REPO=/path/to/otherworld-player
EMBLEM_JS=baseline.js node door-native.js "$REPO" > baseline-native.json
EMBLEM_JS=inlay.js node door-native.js "$REPO" > support-native.json
EMBLEM_JS=metric.js node door-native.js "$REPO" > default-native.json
QUERY='?doorSamples=metric' EMBLEM_JS=metric.js node door-native.js "$REPO" > metric-native.json
node stroke-width-native.js "$REPO/episodes/ep01/v6/src/three.min.js" > strokes-native.json
python compare.py
```
The hash includes raw Canvas2D bytes generated in this runtime; other Canvas2D implementations can produce different antialias samples. Shape and route physics do not rely on these pixels. Normal camera physical 3.2mm stroke projects ~0.72px at 720p, hence actual distant readability must be assessed on real render and not achieved by fake contrast/light. Dot alias cause remains unproven.

Final combined R30 uses world 55990f15… and V4 4e88246c…; reruns r30-combined-default.json and r30-combined-metric.json differ from historical R29 fixture reports only in worldSHA.
