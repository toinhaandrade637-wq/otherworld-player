# EP01 R19 — isolated director shoe camera cut
Baseline commit: 5a79b893d33c94c0f9482e38174128b4da63de8c. Candidate adds the separately validated shoe_handoff review camera and a bounded director-only storyLens choice at [1288,1290] and [1368,1372]. No actor, rule, item, live control, clock, rendering or path interpolation changes. Existing director frame cut detection switches between fixed presets; no world-space camera movement inserted.

Requirements: Node.js with @napi-rs/canvas available in its module lookup. Both baseline and candidate snapshots must preserve repository structure and authorized official EP01 runtime assets, plus exact shared EP07 character script. No private inputs needed. cut-source.sha256 is code-only snapshot manifest; original images/model assets loaded locally from public repository tree. Changing any module requires rerun.

Example commands:

    BASELINE=/path/to/baseline FROZEN=/path/to/candidate node cut-routing.cjs > routing.json
    FROZEN=/path/to/candidate OUT=boundaries.json node camera-cut-boundaries.cjs

cut-routing.cjs extracts actual production storyLens, seekStory, reviewStation and frame prefix and uses real layout/story/state with test-double DOM/camera sinks. Checks exact route selection and no auto switch in live, paused explicit review, or path overlay; not real UI/WebGL. Native boundary probe loads actual Three geometry and exact V37 native shape with source-derived base-color/normal image textures, actual coat geometry and real stage actors. Shader-based guard fibres marked non-solid by real implementation are not ray blockers. Triangle centroid samples test external opaque obstruction only (target self-occlusion omitted), and camera-center parity on actual closed opaque meshes only. Wide and portrait projections do not measure UI overlays or pixels, nor prove continuous geometry/animation. Never label these native tests as browser/WebGL acceptance.
