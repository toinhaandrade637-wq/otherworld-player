// Copyright (C) 2026 David Dalcu. Part of super-real, AGPL-3.0 with a credit clause, see NOTICE.
// Light spreading under the skin: separable blur with the d'Eon and Luebke skin profile (red reaches 5 mm, blue 1 mm).
// skin.a is coverage * view depth, so it is below nearest() only where the pixel is partly skin.
@group(1) @binding(0) var scene: texture_2d<f32>;
@group(1) @binding(1) var skin: texture_2d<f32>;

@vertex fn vs(@builtin(vertex_index) i: u32) -> @builtin(position) vec4f {
  return vec4f(f32(i & 1u) * 4.0 - 1.0, f32(i & 2u) * 2.0 - 1.0, 0.0, 1.0);
}

// The portrait can lean past the rest-pose depth. If fully covered skin is
// misclassified as an edge, the fine detail and hair mask vanish in fs_v.
fn subject_depth() -> f32 {
  if (STUDIO) {
    let eyes = .5 * (frame.eye[0].xyz + frame.eye[1].xyz);
    return (frame.view_proj * vec4f(eyes, 1.)).w;
  }
  return length(frame.camera.xyz);
}

fn nearest() -> f32 {
  if (STUDIO) { return min(subject_depth() - 115., frame.optics.x); }
  return length(frame.camera.xyz + vec3f(0.0, 0.0, 78.0)) - 150.0;
}

struct Sum { rgb: vec3f, weight: vec3f }

fn add(sum: ptr<function, Sum>, uv: vec2f, weight: vec3f, center: f32, near: f32) {
  let s = textureSampleLevel(skin, samp, uv, 0.0);
  // Full weight within 2 mm of depth, none beyond 6 mm. Depth is unknown on partly covered pixels, so those always count.
  let w = weight * select(1.0, saturate(1.5 - 0.25 * abs(s.a - center)), min(s.a, center) >= near);
  (*sum).rgb += s.rgb * w;
  (*sum).weight += w * min(s.a / near, 1.0);
}

fn blur(p: vec2f, dir: vec2f) -> vec4f {
  let c = textureLoad(skin, vec2i(p), 0);
  if (c.a == 0.0) { return vec4f(0.0); }
  let near = nearest();
  let coverage = min(c.a / near, 1.0);
  let mm = dir * frame.viewport.zw * (frame.params.y * subject_depth() / max(c.a, near));
  let uv = p * frame.viewport.zw;
  var s: Sum;
  s.weight = vec3f(0.3601, 0.6643, 0.7964);
  s.rgb = c.rgb * s.weight;
  s.weight *= coverage;
  add(&s, uv - 0.313 * mm, vec3f(0.1650, 0.1586, 0.1007), c.a, near);
  add(&s, uv + 0.313 * mm, vec3f(0.1650, 0.1586, 0.1007), c.a, near);
  add(&s, uv - 1.25 * mm, vec3f(0.1100, 0.0089, 0.0011), c.a, near);
  add(&s, uv + 1.25 * mm, vec3f(0.1100, 0.0089, 0.0011), c.a, near);
  add(&s, uv - 2.813 * mm, vec3f(0.0380, 0.0003, 0.0), c.a, near);
  add(&s, uv + 2.813 * mm, vec3f(0.0380, 0.0003, 0.0), c.a, near);
  add(&s, uv - 5.0 * mm, vec3f(0.0069, 0.0, 0.0), c.a, near);
  add(&s, uv + 5.0 * mm, vec3f(0.0069, 0.0, 0.0), c.a, near);
  return vec4f(s.rgb / s.weight * coverage, c.a);
}

@fragment fn fs_h(@builtin(position) p: vec4f) -> @location(0) vec4f {
  return blur(p.xy, vec2f(1.0, 0.0));
}

// The second pass puts back the fine texture that skin.wgsl kept out of the blur, in scene.a on fully covered pixels.
@fragment fn fs_v(@builtin(position) p: vec4f) -> @location(0) vec4f {
  let s = blur(p.xy, vec2f(0.0, 1.0));
  let gain = textureLoad(scene, vec2i(p.xy), 0).a;
  let near = nearest();
  if (STUDIO) {
    return vec4f(s.rgb * mix(1., gain, smoothstep(near - 24., near, s.a)), s.a);
  }
  return vec4f(s.rgb * select(1., gain, s.a >= near), s.a);
}

override GROOM_FILTER: f32 = 0.;

// Apply hair coverage to both resolved buffers after skin diffusion, including
// partially covered silhouette pixels where the skin depth is discontinuous.
@fragment fn fs_groom(@builtin(position) p: vec4f) -> SceneOut {
  let edge = .5 / vec2f(textureDimensions(scene));
  let uv = clamp(p.xy * frame.viewport.zw, edge, 1. - edge);
  var c = textureSampleLevel(scene, samp, uv, 0.);
  if (GROOM_FILTER > 0.) {
    // Four bilinear taps form a small tent over the resolved strands.
    // Filter coverage and premultiplied light together, before the face
    // enters the composite. Limit the footprint as Auto lowers resolution.
    let d = min(edge * 1.16, frame.viewport.zw * .72);
    let a = clamp(uv - d, edge, 1. - edge);
    let b = clamp(uv + d, edge, 1. - edge);
    let l=textureSampleLevel(scene,samp,a,0.);
    let r=textureSampleLevel(scene,samp,b,0.);
    let u=textureSampleLevel(scene,samp,vec2f(a.x,b.y),0.);
    let v=textureSampleLevel(scene,samp,vec2f(b.x,a.y),0.);
    var tent=.25*(l+r+u+v);
    if (tent.a>0.) {
      let dir=fibre_offset(l,r,u,v,frame.viewport.zw);
      let along=.5*(textureSampleLevel(scene,samp,clamp(uv-dir,edge,1.-edge),0.)+
                    textureSampleLevel(scene,samp,clamp(uv+dir,edge,1.-edge),0.));
      tent=mix(tent,along,.45);
    }
    let closeUp = smoothstep(4., 10., frame.params.y);
    c = mix(c, tent, GROOM_FILTER * (1. - .55 * closeUp));
  }
  return SceneOut(c, vec4f(0., 0., 0., c.a));
}
