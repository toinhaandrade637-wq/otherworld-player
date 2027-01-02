// Copyright (C) 2026 David Dalcu. Part of super-real, AGPL-3.0 with a credit clause, see NOTICE.
// The desert, infinitely far away, and the motorcycle behind him, a picture on a wall that the camera moves past.
// The tool that makes the texture reads BIKE_Z and BIKE from here.
struct Varyings {
  @builtin(position) clip: vec4f,
  @location(0) ray: vec3f,
  @location(1) @interpolate(flat) bike_shown: f32,
}

const BIKE_Z = -1500.0;
const BIKE = vec4f(325.0, 95.0, 1265.0, -1295.0); // left and top edge, width and height (down) in mm

@vertex fn vs(@builtin(vertex_index) i: u32) -> Varyings {
  let p = vec2f(f32(i & 1u) * 4.0 - 1.0, f32(i & 2u) * 2.0 - 1.0);
  // The direction whose projection is p is square to both planes "clip.xy = p * clip.w". It is linear in p.
  let rows = transpose(frame.view_proj);
  let ray = cross(rows[1].xyz - p.y * rows[3].xyz, rows[0].xyz - p.x * rows[3].xyz);
  // From the side the picture would look flat, so the motorcycle leaves before that.
  let aside = normalize(frame.camera.xyz - vec3f(BIKE.xy + 0.5 * BIKE.zw, BIKE_Z)).z;
  return Varyings(vec4f(p, 1.0, 1.0), ray, smoothstep(0.55, 0.75, aside));
}

/// Red, green, blue times opacity, then opacity: four pictures side by side in alpha, stored as 1 - value / 2 because the texture encoder
/// ruins the desert under a low alpha. They end before the yellow road marking, which it would tear at their edges.
fn bike(picture: f32, at: vec2f) -> f32 {
  return 2.0 - 2.0 * textureSampleLevel(background_tex, samp, vec2f(0.24 * (at.x + picture), at.y), 0.0).a;
}

@fragment fn fs(in: Varyings) -> SceneOut {
  var photo = textureSampleLevel(background_tex, samp, background_uv(normalize(in.ray)), 0.0).rgb;
  let reach = (BIKE_Z - frame.camera.z) / in.ray.z;
  let at = (frame.camera.xy + reach * in.ray.xy - BIKE.xy) / BIKE.zw;
  if (reach * in.bike_shown > 0.0 && all(at == saturate(at))) {
    let color = vec3f(bike(0.0, at), bike(1.0, at), bike(2.0, at));
    photo = mix(photo, photo * (1.0 - bike(3.0, at)) + color * color, in.bike_shown);
  }
  return SceneOut(vec4f(photo_to_scene(photo), 1.0), vec4f(0.0));
}
