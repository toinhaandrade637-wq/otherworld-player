# EP01 R47 review and authored-cat boundary
The deployed R46 Grab3D CC0 shortcoat model remains unchanged. Its actual one-mesh GLB has no skin/animation; actual first-chip and third-chip gates cannot pass from the static loader. An isolated rig candidate passed local first cloth and third disc contact, but was **not included**: actual wider route checks found floor penetration and actual cat points inside upholstered sofa meshes. Do not claim the static model or that candidate has completed gameplay. R46 current actual browser observation and native miss-only observer check are kept here.
R47 changes the external EP01 walking UI to clearly separate human-height and 3cm exploration and upgrades the shared automated acceptance page only for EP01. Actual R46 human-height walk HUD position survived smooth→standard and a further forward movement; this is not an exact yaw, live-clock, micro or final game verification. The new R47 UI needs actual browser inspection. Near unknown visible cat topology is conservatively blocked using its actual transform and bounds; away from the bounds walking remains available. This is not exact static triangle clearance.
Reproduce native checks:
- `node episodes/ep01/v6/tests/r47-static-observer-bound-native.mjs`: actual source GLB position array and four transformed bounds cases.
- `node tools/test_ep01_quality_walk_native.mjs`: pure assertion fixtures only.
- `node episodes/ep01/v6/tests/graphics_quality_native.js`: quality controller guard tests only.
- `node tools/check_scene_ui.cjs`: all ten entry declarations.
For browser acceptance, use the existing project portal and `tools/test_ep01_walk_entry.html` / `tools/test_studio_quality.html#ep01`. No complete physical game acceptance is claimed.
