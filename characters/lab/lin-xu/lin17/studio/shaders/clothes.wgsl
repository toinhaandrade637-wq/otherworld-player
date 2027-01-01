// Cotton and edge binding share the shirt draw. Coordinates are in rest mm.
struct Cloth {
  @builtin(position) clip: vec4f,
  @location(0) pos: vec3f,
  @location(1) normal: vec3f,
  @location(2) weave: vec3f,
  @location(3) ao: f32,
}

@vertex fn vs(@location(0) p: vec3f, @location(1) n: vec3f, @location(2) uv: vec2f, @location(3) aux: vec2f) -> Cloth {
  return Cloth(frame.view_proj * vec4f(p,1.), p, n, vec3f(uv,aux.y),aux.x);
}

fn cotton(in: Cloth) -> SceneOut {
  let n = normalize(in.normal);
  let v = normalize(frame.camera.xyz - in.pos);
  let ng = select(-n,n,dot(n,v) > 0.);
// Lin Xu · graphite twill / cotton collar. Bandlimit both the weave and the pinstripe.
  let uv = in.weave.xy;
  let edge = in.weave.z;
  let thread = uv.x * 7.45 + uv.y * 4.56;
  let relief = sin(thread)*(1.-smoothstep(1.6,4.8,fwidth(thread)));
  let s = uv.x*.139;
  let w = clamp(fwidth(s)*.55,.027,.23);
  let stripe = mix(1.-smoothstep(.085-w,.085+w,abs(fract(s)-.5)),.17,smoothstep(.21,.64,fwidth(s)));
  let collar = mix(vec3f(.756,.742,.759), vec3f(.046,.042,.056), stripe);
  let tone = mix(mix(vec3f(.092,.083,.096),collar,smoothstep(.1,.9,edge)),vec3f(.49,.472,.495),smoothstep(1.1,1.9,edge));
  let lamp = key_at(in.pos);
  let key = lamp.gain * sun_shadow(in.pos,ng) * saturate(.18+.82*dot(ng,lamp.direction));
  let light = ambient(ng) + key * frame.sun_color.rgb;
  let fuzz = pow(1.-abs(dot(ng,v)),4.) * .066;
  let g = floor(uv*vec2f(1.41,1.98));
  let fleck = fract(52.982 * fract(dot(g,vec2f(.06711056,.00583715))))-.5;
  let tooth = .072*fleck*(1.-smoothstep(.73,2.5,max(fwidth(uv.x),fwidth(uv.y))));
  let albedo = tone*(1.+.08*relief+tooth+.021*sin(.69*uv.x+.11*uv.y)) + vec3f(fuzz);
  return SceneOut(vec4f(albedo*light*in.ao,1.),vec4f(0.));
}
@fragment fn fs_shirt(in: Cloth) -> SceneOut { return cotton(in); }
@fragment fn fs_leather(in: Cloth) -> SceneOut { return cotton(in); }
@fragment fn fs_metal(in: Cloth) -> SceneOut {
  let v = normalize(frame.camera.xyz - in.pos);
  let n = normalize(in.normal);
  let lamp = key_at(in.pos);
  let r = reflect(-v,n);
  let glint = pow(saturate(dot(r,lamp.direction)),52.);
  let strip = pow(saturate(dot(r,normalize(vec3f(.9,.3,.55)))),22.);
  let key = glint * lamp.gain * sun_shadow(in.pos,n);
  let col = mix(vec3f(.067,.053,.05),vec3f(.5,.51,.54),smoothstep(-.14,.55,r.y));
  return SceneOut(vec4f((col+key*frame.sun_color.rgb*3.+.82*strip)*in.ao,1.),vec4f(0.));
}
