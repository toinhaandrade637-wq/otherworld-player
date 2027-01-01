// Copyright (C) 2026 David Dalcu. Part of super-real, AGPL-3.0 with a credit clause, see NOTICE.
// Worn leather, cotton jersey and brushed snap studs.
// clothes_detail: xy tangent slope, z roughness, w share of the sky that reaches the point (creases and neighbouring cloth).
struct Varyings {
  @builtin(position) clip: vec4f,
  @location(0) pos: vec3f,
  @location(1) normal: vec3f,
  @location(2) uv: vec2f,
}

@vertex fn vs(@location(0) pos: vec3f, @location(1) normal: vec3f, @location(2) uv: vec2f) -> Varyings {
  return Varyings(frame.view_proj * vec4f(pos, 1.0), pos, normal, uv);
}

struct Surface {
  albedo: vec3f,
  open: f32,
  smooth_n: vec3f, // without the normal map
  rough: f32,
  n: vec3f,
  nv: f32,
  v: vec3f,
  sun: vec3f, // sunlight that gets here, before the cosine
}

fn surface(in: Varyings, fine: vec4f) -> Surface {
  var s: Surface;
  let detail = textureSample(clothes_detail, samp, in.uv);
  s.albedo = textureSample(clothes_albedo, samp, in.uv).rgb * fine.z;
  s.open = saturate((detail.w - 0.25) / 0.75) * fine.w; // stored from 0.25 up, because WebKit premultiplies PNGs
  s.v = normalize(frame.camera.xyz - in.pos);
  // Cloth is seen from both sides. The builtin front_facing is no help: Metal and WebGPU disagree on the default winding.
  let outside = dot(normalize(in.normal), s.v) > -0.3; // some slack, as folds have tiny triangles whose normals lean away
  s.smooth_n = normalize(select(-in.normal, in.normal, outside));
  s.open *= select(0.25, 1.0, outside); // the texture knows the outer face only; the lining sits in shade
  s.n = relief(in.pos, s.smooth_n, in.uv, detail.xy * 2.0 - 256.0 / 255.0 + fine.xy);
  s.nv = saturate(dot(s.n, s.v));
  // Grain smaller than a pixel widens the highlight instead of flickering.
  let dx = dpdx(s.n);
  let dy = dpdy(s.n);
  let a = detail.z * detail.z;
  s.rough = sqrt(sqrt(saturate(a * a + min(0.5 * (dot(dx, dx) + dot(dy, dy)), 0.18))));
  s.sun = frame.sun_color.rgb * sun_shadow(in.pos, s.smooth_n);
  return s;
}

// Same slope convention as the skin: x along +u, y along -v.
fn relief(pos: vec3f, n: vec3f, uv: vec2f, slope: vec2f) -> vec3f {
  let across = cross(n, dpdy(pos));
  let down = cross(dpdx(pos), n);
  let du = dpdx(uv);
  let dv = dpdy(uv);
  let t = across * du.x + down * dv.x;
  let b = across * du.y + down * dv.y;
  let scale = inverseSqrt(max(max(dot(t, t), dot(b, b)), 1e-20));
  return normalize((t * slope.x - b * slope.y) * scale + n * sqrt(max(1.0 - dot(slope, slope), 0.04)));
}

const PLAIN = vec4f(0.0, 0.0, 1.0, 1.0);
/// Up close the leather gets grain finer than its texture: a patch of 240 x 240 texels at (1784, 1500) in clothes_detail, repeated.
/// Returns slope, tone and openness.
fn grain(uv: vec2f) -> vec4f {
  let t = uv * 2048.0 * 2.1; // in texels of the patch
  let dx = dpdx(t);
  let dy = dpdy(t);
  let near = 1.0 - smoothstep(1.0, 2.2, max(length(dx), length(dy)));
  if (near <= 0.0) { return PLAIN; }
  let g = textureSampleGrad(clothes_detail, samp, (vec2f(1784.0, 1500.0) + fract(t / 240.0) * 240.0) / 2048.0, dx / 2048.0, dy / 2048.0);
  return mix(PLAIN, vec4f(g.xy * 2.0 - 256.0 / 255.0, 2.0 * g.z, saturate((g.w - 0.25) / 0.75) * 1.25), near);
}

fn opaque(color: vec3f) -> SceneOut {
  return SceneOut(vec4f(color, 1.0), vec4f(0.0));
}

@fragment fn fs_leather(in: Varyings) -> SceneOut {
  let s = surface(in, grain(in.uv));
  let l = frame.sun_dir.xyz;
  // Dyed hide with a waxed top layer: a broad lobe that follows the grain and a tighter one that skims over it.
  let f0 = vec3f(0.033, 0.042, 0.047);
  let wax_n = normalize(mix(s.smooth_n, s.n, 0.45));
  let wax = s.rough * 0.62;
  let sky = ambient_specular(reflect(-s.v, s.n), s.rough) * env_brdf(max(s.nv, 0.3), s.rough, f0) // rough grain hides the mirror-like sheen of slanted views
    + 0.35 * ambient_specular(reflect(-s.v, wax_n), wax) * env_brdf(saturate(dot(wax_n, s.v)), wax, f0);
  let hot = ggx(s.n, s.v, l, s.rough, vec3f(0.01)) + 0.35 * ggx(wax_n, s.v, l, wax, vec3f(0.01)); // little but Fresnel, so only folds and edges flare
  let glint = hot * 0.4 / (hot + 0.4); // grain shadows itself when the sun skims it; keeps the rim golden
  let diffuse = s.albedo * (s.sun * saturate(dot(s.n, l)) + ambient(s.n) * s.open);
  return opaque(diffuse + (s.sun * glint * 1.6 + sky) * (1.8 * s.open));
}

@fragment fn fs_shirt(in: Varyings) -> SceneOut {
  let s = surface(in, PLAIN);
  let nl = dot(s.n, frame.sun_dir.xyz);
  // Loose fibres catch light where the cloth turns away, and carry the sun a little past the terminator.
  let fuzz = pow(1.0 - saturate(dot(s.smooth_n, s.v)), 3.0);
  // His neck and chin hide the sky above, so light comes from ahead, and least of all to the rim of the collar, which faces up beside the skin.
  let rim = smoothstep(0.35, 0.85, s.smooth_n.y);
  let sky = ambient(normalize(vec3f(s.n.x, min(s.n.y, 0.1), s.n.z))) * s.open * (1.0 - 0.7 * rim);
  let light = s.sun * (saturate((nl + 0.25) / 1.25) + fuzz * saturate(nl + 0.6)) + sky * (1.0 + fuzz);
  return opaque(s.albedo * light + 0.012 * ambient(s.v) * fuzz * s.open * (1.0 - rim));
}

@fragment fn fs_metal(in: Varyings) -> SceneOut {
  let s = surface(in, PLAIN);
  let r = reflect(-s.v, s.n);
  let f0 = s.albedo;
  let sky = photo_to_scene(textureSampleLevel(background_tex, samp, background_uv(r), 14.0 * s.rough).rgb);
  let light = mix(sky, ambient_specular(r, s.rough), 0.6) * env_brdf(s.nv, s.rough, f0) * s.open;
  return opaque(light + s.sun * ggx(s.n, s.v, frame.sun_dir.xyz, s.rough, f0));
}
