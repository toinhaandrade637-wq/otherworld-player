# Optional key insertion and six-palm review cameras

The exact R20 published runtime was frozen and the two optional layout presets applied. No automatic camera selection, actors, stage, items, scores or story logic changed. The native proof uses actual three-dimensional room and skinned cat/cast, real source-derived texture pixels and opaque external triangle-ray probes; no WebGL raster, actual UI overlay or interactive game acceptance. Target self-occlusion is excluded, so clear probes are not screen pixels.

Run from a public repository checkout with Node and `@napi-rs/canvas` installed. Set FROZEN to the absolute checkout containing the R20 baseline plus the optional camera patch (or a current checkout for a fresh, separately scoped result):

    FROZEN="$PWD" OUT=./portrait-camera-proof.json node episodes/ep01/v6/tests/round21-portrait-camera/camera-r20.cjs
    FROZEN="$PWD" OUT=./portrait-ring-proof.json node episodes/ep01/v6/tests/round21-portrait-camera/camera-r20-ring-corrected.cjs

Raw proof, exact source manifests and scope are in evidence/round21-portrait-camera. At final time all six actual ring groups project in the portrait frame using seal_group, but their visible surfaces remain physically obscured by the actors/plate; no claim they are externally visible or scored. Current R20 shoe camera combined smoke is also included as historical evidence recorded immediately after publication.
