// Match the native surface for occlusion at the scalp buffer's sample positions.
@vertex fn vs(@location(0) pos: vec3f) -> @builtin(position) vec4f {
  return frame.view_proj * vec4f(pos,1.);
}
@fragment fn fs() -> @location(0) vec4f {
  return vec4f(0.);
}
