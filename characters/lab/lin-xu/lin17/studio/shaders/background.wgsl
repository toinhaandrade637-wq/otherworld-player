// The studio wall sits 339 mm behind the world origin. Project the live
// shadow map onto it so the silhouette follows turns, tilts and gestures.
struct Backdrop {
  @builtin(position) clip: vec4f,
  @location(0) ray: vec3f,
}

@vertex fn vs(@builtin(vertex_index) i: u32) -> Backdrop {
  let p = vec2f(f32(i & 1u) * 4.0 - 1.0, f32(i & 2u) * 2.0 - 1.0);
  let rows = transpose(frame.view_proj);
  let ray = cross(rows[1].xyz - p.y * rows[3].xyz, rows[0].xyz - p.x * rows[3].xyz);
  return Backdrop(vec4f(p, 1.0, 1.0), ray);
}

@fragment fn fs(in: Backdrop) -> SceneOut {
  if (frame.sh[7].w >= 2.) { return SceneOut(vec4f(vec3f(frame.sh[7].w-2.),1.),vec4f(0.)); }
  if (frame.sh[7].w > .5) { return SceneOut(vec4f(.41,.41,.41,1.),vec4f(0.)); }
  return SceneOut(vec4f(studio_wall(in.clip.xy,in.ray),0.),vec4f(0.));
}
