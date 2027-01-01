// Copyright (C) 2026 David Dalcu. Part of super-real, AGPL-3.0 with a credit clause, see NOTICE.
// Teeth, gums, tongue, cheeks and throat. core/mesh_mouth.zig explains `light`: how much comes in through the lips, and which tissue.
struct Varyings {
  @builtin(position) clip: vec4f,
  @location(0) pos: vec3f,
  @location(1) normal: vec3f,
  @location(2) uv: vec2f,
  @location(3) light: f32,
  @location(4) @interpolate(flat) tissue: f32,
  @location(5) @interpolate(flat) tooth: f32,
}

@vertex fn vs(@location(0) pos: vec3f, @location(1) normal: vec3f, @location(2) uv: vec2f, @location(3) light: vec2f) -> Varyings {
  // Baked for lips 6 and 18 mm apart. Closer than that, what comes in shrinks with the gap.
  let gap = frame.params.w;
  let tooth = floor(uv.x);
  var now = light.x * mix(2.0 * fract(light.y) * saturate(gap / 6.0), 1.0, saturate((gap - 6.0) / 12.0));
  // The lower row stands in the shade of the upper one until the jaw drops.
  if (light.y >= 3.0 && tooth > 13.5) { now *= mix(0.3, 1.0, smoothstep(4.0, 6.5, gap - frame.params.z)); }
  return Varyings(frame.view_proj * vec4f(pos, 1.0), pos, normal, uv, now, floor(light.y), tooth);
}

const F0 = vec3f(0.04);
// The bright part of the sky in front of him, as in skin.wgsl.
const SKY_DIR = vec3f(0.17, 0.62, 0.766);
const HORIZON_DIR = vec3f(0.10, 0.17, 0.98);
const SKY_COLOR = vec3f(1.1, 1.2, 1.35);

fn hash(p: vec2f) -> f32 {
  let q = fract(p * vec2f(0.1031, 0.1030));
  let r = q + dot(q, q.yx + 33.33);
  return fract((r.x + r.y) * r.x);
}
fn noise(p: vec2f) -> f32 {
  let i = floor(p);
  let f = p - i;
  let s = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2f(1.0, 0.0)), s.x), mix(hash(i + vec2f(0.0, 1.0)), hash(i + 1.0), s.x), s.y);
}
fn slope(p: vec2f) -> vec2f {
  let h = noise(p);
  return vec2f(noise(p + vec2f(0.4, 0.0)) - h, noise(p + vec2f(0.0, 0.4)) - h);
}

@fragment fn fs(in: Varyings) -> SceneOut {
  let light = saturate(in.light);

  var shade = vec3f(1.0);
  var albedo: vec3f;
  var rough: f32;
  var dent: vec2f; // slope across and up
  if (in.tissue > 2.5) {
    let tooth = in.tooth;
    let x = in.uv.x - tooth - 0.5;
    let v = in.uv.y; // 0 at the gum, 1 at the edge
    let place = abs(tooth % 14.0 - 6.5) - 0.5; // 0 at the front, 6 at the last molar
    // Dentin shows through at the neck, and the worn edge is paler. Lower teeth are more golden than upper ones.
    albedo = select(vec3f(0.87, 0.76, 0.51), vec3f(0.84, 0.70, 0.46), tooth > 13.5);
    albedo *= mix(vec3f(0.80, 0.66, 0.48), vec3f(1.0), smoothstep(-0.1, 0.4, v));
    albedo = mix(albedo, vec3f(0.76, 0.75, 0.57), 0.8 * smoothstep(0.90, 0.99, v + 0.05 * noise(in.uv * vec2f(7.0, 1.0))));
    // Canines are the yellowest, back teeth the darkest, and coffee settles where teeth touch.
    albedo *= mix(vec3f(1.0), vec3f(0.95, 0.90, 0.80), max(1.0 - abs(place - 2.0), 0.1 * place));
    albedo *= 0.93 + 0.12 * hash(vec2f(tooth, 7.0));
    albedo *= mix(vec3f(1.0), vec3f(0.62, 0.45, 0.28), smoothstep(0.37, 0.50, abs(x)));
    albedo *= 0.92 + 0.11 * noise(in.uv * vec2f(6.0, 5.0)) + 0.025 * noise(in.uv * vec2f(23.0, 2.0));
    // Hairline cracks run from the edge toward the gum.
    let crack = abs(x + 0.10 * noise(vec2f(tooth, v * 5.0)) - 0.55 * hash(vec2f(tooth, 3.0)) + 0.2);
    albedo *= 1.0 - 0.07 * smoothstep(0.012, 0.0, crack) * smoothstep(0.2, 0.6, v);
    // The upper lip hangs over the upper teeth until it is raised. The little light below it is brown.
    if (tooth < 13.5) {
      let lifted = smoothstep(0.5, 1.7, frame.params.z + v - 0.85);
      shade = pow(vec3f(mix(0.28, 1.0, lifted)), vec3f(0.72, 1.0, 1.35));
    }
    // Three soft lobes down the front, and growth lines across.
    dent = vec2f(0.10 * sin(x * 19.0) * smoothstep(0.1, 0.5, v), 0.0) + slope(in.uv * vec2f(4.0, 5.0)) * 0.22 + vec2f(0.0, 0.05) * slope(in.uv * vec2f(5.0, 34.0));
    rough = 0.36 + 0.10 * noise(in.uv * vec2f(9.0, 7.0));
  } else {
    let q = in.uv * 10.0; // mm
    dent = slope(q * 0.9) * 0.35;
    rough = 0.30;
    if (in.tissue > 1.5) {
      // Rough papillae hold a pale film that is thickest along the middle.
      let film = smoothstep(9.0, 1.0, abs(q.x)) * noise(q * 0.6);
      albedo = mix(vec3f(0.50, 0.125, 0.13), vec3f(0.58, 0.20, 0.195), film) * (0.72 + 0.32 * noise(q * 1.9) + 0.24 * noise(q * 0.8 + 50.0));
      albedo *= 1.0 - 0.6 * exp(-2.0 * q.x * q.x) * noise(vec2f(9.0, q.y * 0.35));
      dent += slope(q * vec2f(2.4, 0.9)) * 0.7; // long from front to back, as we look along it
      rough = 0.36;
    } else if (in.tissue > 0.5) {
      albedo = mix(vec3f(0.60, 0.21, 0.18), vec3f(0.70, 0.30, 0.26), noise(q * 0.7));
    } else {
      albedo = mix(vec3f(0.36, 0.13, 0.115), vec3f(0.46, 0.19, 0.165), noise(q * 0.5));
    }
  }

  let smooth_n = normalize(in.normal);
  let across = normalize(vec3f(smooth_n.z, 0.0, -smooth_n.x) + vec3f(1e-4, 0.0, 0.0));
  let n = normalize(smooth_n - across * dent.x - cross(smooth_n, across) * dent.y);
  let v = normalize(frame.camera.xyz - in.pos);
  let nv = saturate(dot(n, v));

  // All light comes in from the front. What has bounced inside is red.
  let sky = ambient(vec3f(0.0, 0.2, 0.98));
  let diffuse = albedo * sky * mix(vec3f(1.0, 0.66, 0.5), vec3f(1.0), saturate(light * 2.4)) * (light + 0.006) * shade;
  // The low bright horizon gives teeth and tongue a soft sheen, broken up by the film of saliva.
  let sheen = SKY_COLOR * ggx(n, v, HORIZON_DIR, rough + 0.1, F0) * (0.10 + 0.25 * noise(in.uv * 13.0));
  let wet = (ambient_specular(reflect(-v, n), rough) * env_brdf(nv, rough, F0) + SKY_COLOR * ggx(n, v, SKY_DIR, rough, F0) + sheen) * light * shade.g;
  return SceneOut(vec4f(diffuse + min(wet, vec3f(3.0)), 1.0), vec4f(0.0));
}
