R33 EP01 strict optional door local material order diagnosis, base R32 0182b67 actual world31c542ff... and V4 4e88246c..., candidate V4 49714bc9... . User-authorized original image reviewed privately previously; no image pixels included. `doorDepth=layered` exact singleton only. Keep default source behavior; duplicate/invalid reject. Swap only two actual adjacent material allocation orders, per leaf. No renderOrder, material properties, textures, geometry, shader, lighting, camera, depth bias or game collision change. All material IDs relative to other materials unchanged. Real source Three opaque render sort by material ID, LEQUAL, HDR UnsignedInt depth texture→WebGL2 DEPTH_COMPONENT24; projection/ray depth model shows many distant micro-camera 0.8mm inlay/veneer equal-depth witnesses where later wood wins. Native geometry and depth quantization/float32-projection models, NOT actual GPU fragment raster, no claim new shader or visible image tested. True inlay front remains same. The rejected all-wood-earlier renderOrder variant creates 1,800+ other incorrect outcomes; not included. Existing normal eye poses have zero such depth conflicts. Physical 4mm seam projects below 1 pixel in many views and the real existing egg_seat camera has observed projected geometric sample-center misses; normal-view alias is separate and not cured by this option. Actual same-camera browser A/B still needed.

```
REPO=/path/to/R32-checkout
git -C "$REPO" show 0182b67:episodes/ep01/v6/src/world.js > current-world.js
WORLD_JS=current-world.js EMBLEM_JS=baseline-v4.js node door-depth-native.js "$REPO" > depth-baseline-pair.json
WORLD_JS=current-world.js EMBLEM_JS=layered-v4.js QUERY='?doorDepth=layered' node door-depth-native.js "$REPO" > depth-strict-layered.json
WORLD_JS=current-world.js EMBLEM_JS=layered-v4.js node door-depth-native.js "$REPO" > depth-strict-default.json
FAST=1 WORLD_JS=current-world.js EMBLEM_JS=layered-v4.js QUERY='?doorDepth=layered&doorDepth=layered' node door-depth-native.js "$REPO" > strict-duplicate.json
FAST=1 WORLD_JS=current-world.js EMBLEM_JS=layered-v4.js QUERY='?doorDepth=unknown' node door-depth-native.js "$REPO" > strict-invalid.json
WORLD_JS=current-world.js EMBLEM_JS=baseline-v4.js node material-door-native.js "$REPO" > material-baseline.json
WORLD_JS=current-world.js EMBLEM_JS=layered-v4.js QUERY='?doorDepth=layered' node material-door-native.js "$REPO" > material-strict-layered.json
WORLD_JS=current-world.js EMBLEM_JS=layered-v4.js node material-door-native.js "$REPO" > material-strict-default.json
node seam-pixel-sampling.js "$REPO" > seam-pixel-coverage.json
python compare.py
```
Actual local room floor/wall/hall/complete egg chair, Grade4 then V4/recessed pull; neutral hosts for unrelated textures, actual procedural Canvas2D emblem color/roughness/metalness. Material-door native includes physical 18,228 occupancy points and true 47-angle sweep, no whole-room/game/actors or GPU execution. 13 cameras include actual presets (some door out of frame), exact native geometry, negative hall-back/open/normal and hardware seam. True physical projection sample coverage separate. Requires @napi-rs/canvas.

Large archived original reports are losslessly gzipped; compare.py reads compressed or raw JSON.

The final R33 combined world d191e036… and Grade4 cc75cd34… were rerun locally for default and layered depth plus material/route; exact reports r33-final-* differ from R32 native strict reports only in worldSHA. No new actual GPU claim.
