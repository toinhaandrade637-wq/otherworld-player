# Interfaces

How the parts of super-real fit together: a Zig core compiled to WebAssembly, WGSL shaders, and a small browser host.

This document describes the original [super-real demo](SUPER-REAL.md). The [Claudia studio guide](studio/README.md) covers the alternative character, motion, hair and camera on the [`claudia` branch](https://github.com/hidoba/claudia.actor/tree/claudia). Claudia runs from recorded motion and does not request camera or microphone access.

## Space
Millimetres. Origin between the outer eye corners, +x to the viewer's right, +y up, +z out of the face. Right handed, counter-clockwise
front faces, clip depth 0..1, depth test less. "Left" always means the viewer's left (x < 0). Colors are linear Rec.709 in shaders.

`core/fit.zig` holds the camera poses of the five reference pictures (view 0 = front) and 3D landmarks. Read it and never copy its numbers.

## Head standard
The skin is the mesh of [GNM Head 4](https://github.com/google/GNM), with its vertex numbers and texture layout, and facial movements carry
its 68 OpenXR names in its order (`Channel` in core/types.zig). There `_l` and `_r` are his own left and right, so `_l` is at x > 0.
- `core/gnm.bin` holds the standard: 11800 of its quads (the ones that show), texture places, and the vertex loops around eyes and mouth.
- `core/face.bin` holds the person: where each vertex rests, thickness, baked occlusion, and his shapes. 31 of the 68 have one, all that
  core/rig.zig uses. The others are empty and do nothing.
- core/gnm.zig splits every quad into four. The new vertices keep a small offset of their own, which gives 47761 vertices.
- Eyeballs, tears, teeth and tongue are not GNM's; core/mesh_eye.zig and core/mesh_mouth.zig build them to fit the loops.
For another person on GNM, replace face.bin, the skin textures, and what is measured on him: core/fit.zig, `eye_center` in core/types.zig
and the brow hairs in core/brows.bin.

## Following a face
web/follow.js opens the camera after a click and lets him do what the user does, mirrored. One picture at a time goes to web/face/worker.js.
- The landmark model of GNM Head 4 (448 x 448 pixels, 729 landmarks) runs in LiteRT.js: on WebGPU when a gray picture gives the right answer there, else
  on the processor, also when that is faster. `patch.bin` works around an error of LiteRT 2.6.0 on WebGPU, see `patched` in the worker.
- web/face/fit.js finds the head from the landmarks that hardly move with the face. What the others do beyond that, compared with the user's own face at
  rest, gives the weights of his named movements (web/weights.js). `face.bin`, all f32: the 729 landmarks on GNM's head in mm, how steady each is, and
  the table for the weights, whose inputs are the x and y each landmark moves, in mm.

## Skin UV (texture 3072 x 3072)
The layout of GNM with v running down, so a texture made for GNM is upright and fits as it is. The inside of the mouth is an island at the top
right. Read places from the mesh. Fill 24 texels around each island with the nearest color so mipmaps do not bleed.

## Finer lips
web/lipsync.js hears his voice, or the user's from the microphone, with callable-lipsync and turns each face it answers with into weights of
his named movements (web/weights.js). The face is chosen for what will be heard once the GPU has finished the frame, for which web/avatar.js
measures how long that takes, and his voice is held back to match.
`lipsync.bin` is the table for that, f32, laid out as the constructor of `Weights` reads it. Its inputs are the 100 numbers for the expression and the
9 of the jaw's matrix less its ones, which callable-lipsync's own `models/gnm/gnm.bin` turns into places of GNM's vertices. With s the shapes of his
movements, d how far those vertices move, and w how much each vertex counts (most around the lips), `overlap` is sum(w s s) and `pull` sum(w s d) for
one of each input. The gap between the lips enters both as nine more such places, heavily weighted. It has to be made anew when his shapes in
core/face.bin or the order of `Channel` change.

## Core ABI
`avatar_init()`, `avatar_update(dt_seconds: f32)`, `avatar_buffer(kind: u32) -> pointer`, `avatar_buffer_len(kind: u32) -> bytes`.
Pointers and lengths never change after init. Kinds:
0 Frame (each update) | 1 Vertex stream (each update) | 2 Static stream | 3 u32 indices | 4 Draw list, in draw order |
5 Strand array (each update) | 6 input, f32 array written by the host:
[0] viewport width px, [1] height px, [2] orbit yaw rad, [3] orbit pitch rad, [4] zoom (1 = reference framing), [5] [6] look target x y
in -1..1, [7] look target active, [8] camera (0 = orbit, 1..5 = exact reference view), [9] freeze (1 = rest pose, no animation; 2 = the same with channel weights from [16..]),
[10] audio sample count this update, [11] mood (0 none, 1 smile, 2 grin, 3 surprise, 4 sad, 5 angry, 6 kiss, 7 wink, 8 nod, 9 shake), [16..] up to 4096 mono samples at 16 kHz.
Recorded or generated speech: hand the samples over 60 to 80 ms before they are played, so the lips close in time for m, b and p.
7 guide, f32 array written by the host, for somebody else who leads him: `types.Guide`, zero while he moves by himself. [0] he does only what the
guide does, [1] his mouth and the nods of speech are the guide's and the rest of it comes on top of his own, both 0..1. [2..4] turn of the head in rad (toward the viewer's right, down,
counter-clockwise), [5..7] how far it moves in mm, [8..10] turn of the upper body, [11..12] gaze from the straight ahead of the head in rad (toward
the viewer's right, up), [13..14] how far each eye is shut, the one on the viewer's left first, [15..82] channel weights.
In the page, write it from a function in `beforeFrame` (web/avatar.js).
core/mesh.zig (head) and core/clothes.zig build the geometry as a list of `types.Part`. Indices are local to the part; the core offsets them.

In the Claudia build, kind 8 holds the groom transform and kind 9 holds the read-only facial hair anchors (144 bytes each). After setting up the WebGPU compute pass, call `avatar_gpu_fibres(1)` to skip CPU updates of kind 5. Calling `avatar_gpu_fibres(0)` repopulates it for the current pose and restores CPU updates. In the performance build, use `avatar_reframe()` while paused to update the camera and depth bounds without changing the pose or advancing the clocks.

## Rendering
Vertex slot 0: types.Vertex (location 0 pos, 1 normal). Slot 1: types.Static (location 2 uv, 3 = (ao, aux)). aux on skin = thickness in mm.
Vertices arrive already deformed in world space. Shaders are `common.wgsl` + one file. Entry points are `vs` and `fs` unless noted.
Under MSAA, interpolated values overshoot their range where a triangle only touches the edge of a pixel. That gave NaN in the brows and
flickering dots on the skin. Clamp baked per-vertex values where you read them (ao: saturate, aux: max 0). Do not use centroid on skin: it adds
flicker there (on the thin hair ribbons it helps).
1. shadow: depth32float 2048 x 2048, `shadow.wgsl` (vs only), all opaque materials. Its bind group has binding 0 only.
2. scene: 4x MSAA, two rgba16float targets (SceneOut) + depth32float, cleared to 0. Order: `background.wgsl` (3 vertices, no buffers,
   no depth write), skin `skin.wgsl`, eyeball `eye.wgsl`, mouth `mouth.wgsl`, leather/shirt/metal `clothes.wgsl` (`fs_leather`,
   `fs_shirt`, `fs_metal`), hair `hair.wgsl` (no vertex buffers, triangle strip of 14 vertices per instance, one instance per Strand,
   premultiplied blend like the tear, no depth write), tear `eye.wgsl` `fs_tear` (premultiplied blend on targets 0 and 1, rgb only, no depth write).
3. sss: `sss.wgsl` `fs_h` then `fs_v`, full screen, rgba16float. Group 1: binding 0 = resolved scene color, 1 = skin (or the previous pass).
4. post: `post.wgsl` composites color + blurred skin (same group 1), tonemaps, writes sRGB-encoded values to bgra8unorm.
Textures in `web/textures/`, as AVIF. A detail map is four gray images, one per channel (-x -y -z -w), which the host joins again:
skin-albedo (sRGB, no baked light), skin-detail (linear: xy tangent normal, z roughness, w cavity),
background (sRGB), clothes-albedo (sRGB), clothes-detail (linear, same channels), eye (sRGB, irises and whites, group 0 binding 10). Mipmapped, repeat in u, clamp in v, anisotropic.

## Conventions
- No runtime libraries. Zig 0.17.1: pass allocators in, allocate nothing per frame, use @Vector, noalias and struct-of-arrays in hot loops.
- Code that runs once at start stays in slow baseline code until it returns. Put its hot loops in `noinline` functions that are called
  many times, and avoid scalar @min/@max there (WASM calls a library for them).
