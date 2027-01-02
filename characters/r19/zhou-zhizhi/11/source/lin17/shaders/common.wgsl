// Copyright (C) 2026 David Dalcu. Part of super-real, AGPL-3.0 with a credit clause, see NOTICE.
// Shared by every pass: hosts prepend this file to each shader. Mirrored by types.Frame in core/types.zig.
// The optional studio portrait shares the renderer and all its buffer layouts.
override STUDIO: bool = false;
struct Frame {
  view_proj: mat4x4f,
  sun_view_proj: mat4x4f,
  camera: vec4f,          // position in mm, w = time in seconds
  sun_dir: vec4f,         // unit vector toward the sun, w = studio flash distance in mm
  sun_color: vec4f,       // linear radiance
  viewport: vec4f,        // width, height, 1/width, 1/height
  eye: array<vec4f, 2>,   // viewer's left then right: center in mm, w = radius
  gaze: array<vec4f, 2>,  // unit gaze direction, w = pupil radius in mm
  sh: array<vec4f, 9>,    // ambient rgb; w of 0,1 = closure, 2,3 = studio blink, 4,5 = look up, 6 = reference flash distance squared in mm², 7 = portrait / matte, 8 = studio hair visible
  params: vec4f,          // x = exposure, y = pixels per mm at the face, z = how far the upper lip is raised, w = gap between the lips; in mm, less when they are pushed forward
  smile: vec4f,          // left and right lift, lip tuck and cheek compression
  eye_smile: vec4f,      // cheek lift xy, lid tightening zw, viewer's left first
  optics: vec4f,         // nearest skin (mm), focus (mm), circle radius factor (px), radius limit (px)
}
// Estimate the local strand tangent as perpendicular to the gradient
// across a premultiplied four-corner footprint. The opacity term keeps the
// tangent meaningful on dark silhouettes. Flat regions need no extra blur.
fn fibre_offset(a:vec4f, b:vec4f, e:vec4f, f:vec4f, pixel:vec2f) -> vec2f {
  let signal=vec4f(.25,.55,.20,.045);
  let u=dot(b-a,signal);
  let v=dot(f-e,signal);
  let t=vec2f(v-u,u+v);
  return t*inverseSqrt(.000012+dot(t,t))*pixel*1.35;
}
struct SceneOut {
  @location(0) color: vec4f, // linear radiance, without skin diffuse
  @location(1) skin: vec4f,  // rgb = skin diffuse radiance, a = view depth in mm on skin, 0 elsewhere
}
@group(0) @binding(0) var<uniform> frame: Frame;
// Live studio key. The v10 meter is a constant squared distance, so
// inverse-square falloff is local to each surface and independent of view.
struct IncidentLight { direction: vec3f, gain: f32 }
fn incident(delta: vec3f, reference2: f32) -> IncidentLight {
  let d2 = max(dot(delta,delta), 1.);
  return IncidentLight(delta * inverseSqrt(d2), reference2 / d2);
}
fn key_at(pos: vec3f) -> IncidentLight {
  if (frame.sh[6].w <= 0.) { return IncidentLight(frame.sun_dir.xyz, 1.); }
  return incident(frame.sun_dir.xyz * frame.sun_dir.w - pos, frame.sh[6].w);
}
// The small near-axis lamp in the Unreal set, metered at 0.82 m.
fn catch_at(pos: vec3f) -> IncidentLight {
  return incident(vec3f(38.131,113.325,751.316) - pos, 820. * 820.);
}
@group(0) @binding(1) var samp: sampler;
@group(0) @binding(2) var shadow_samp: sampler_comparison;
@group(0) @binding(3) var shadow_map: texture_depth_2d;
@group(0) @binding(4) var skin_albedo: texture_2d<f32>;
@group(0) @binding(5) var skin_detail: texture_2d<f32>;
@group(0) @binding(6) var background_tex: texture_2d<f32>;
@group(0) @binding(7) var<storage, read> hair: array<vec4f>;
@group(0) @binding(8) var clothes_albedo: texture_2d<f32>;
@group(0) @binding(9) var clothes_detail: texture_2d<f32>;
@group(0) @binding(10) var eye_tex: texture_2d<f32>; // irises and whites
