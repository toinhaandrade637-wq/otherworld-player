// Cotton and edge binding share the shirt draw. Coordinates are in rest mm.
struct Cloth {
  @builtin(position) clip: vec4f,
  @location(0) pos: vec3f,
  @location(1) normal: vec3f,
  @location(2) weave: vec3f,
}

@vertex fn vs(@location(0) p: vec3f, @location(1) n: vec3f, @location(2) uv: vec2f, @location(3) aux: vec2f) -> Cloth {
  return Cloth(frame.view_proj * vec4f(p,1.), p, n, vec3f(uv,aux.y));
}

fn cotton(in: Cloth) -> SceneOut {
  let n = normalize(in.normal);
  let v = normalize(frame.camera.xyz - in.pos);
  let ng = select(-n,n,dot(n,v) > 0.);
  let edge = in.weave.z;
  let thread = (in.weave.x + .28*sin(.08*in.weave.y)) * 2.65;
  let relief = sin(thread) * (1.-smoothstep(1.6,3.8,fwidth(thread))) * (1.-.85*edge);
  let strap = smoothstep(56.,68.,abs(in.weave.x));
  let rib = mix(cos(3.62*in.weave.x), sin(2.95*in.weave.y+.41*abs(in.weave.x)), strap);
  let hem = 1.+mix(.026,.11,strap)*edge*rib;
  let color = hem * mix(vec3f(.616,.747,.912),vec3f(.75,.81,.875),edge) * (1.+.095*relief);
  let lamp = key_at(in.pos);
  let key = lamp.gain * sun_shadow(in.pos,ng) * saturate(.28+.72*dot(ng,lamp.direction));
  let light = ambient(ng) + key * frame.sun_color.rgb;
  let shoulder = smoothstep(-240.,-139.,in.pos.y);
  let indirect = vec3f(.994,.893,.807) * (1.-.59*shoulder);
  return SceneOut(vec4f(color*light*select(vec3f(1.),indirect,frame.sh[7].w > .5),1.),vec4f(0.));
}
@fragment fn fs_shirt(in: Cloth) -> SceneOut { return cotton(in); }
@fragment fn fs_leather(in: Cloth) -> SceneOut { return cotton(in); }
@fragment fn fs_metal(in: Cloth) -> SceneOut { return cotton(in); }
