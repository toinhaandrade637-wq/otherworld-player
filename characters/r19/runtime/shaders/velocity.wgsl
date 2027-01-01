// Half resolution motion field from consecutive skinned vertex streams.
// Use the same camera for both samples, so orbiting the inspector stays sharp.
struct Reprojection {
  @builtin(position) clip: vec4f,
  @location(0) previous: vec4f,
}
@vertex fn vs(@location(0) p: vec3f, @location(1) prev: vec3f) -> Reprojection {
  return Reprojection(frame.view_proj*vec4f(p,1.),frame.view_proj*vec4f(prev,1.));
}
@fragment fn fs(v: Reprojection) -> @location(0) vec4f {
  let prev = .5 + vec2f(.5,-.5)*v.previous.xy/v.previous.w;
  let now = v.clip.xy / ceil(frame.viewport.xy*.5);
  return vec4f((now-prev)*frame.viewport.xy,0.,1.);
}
