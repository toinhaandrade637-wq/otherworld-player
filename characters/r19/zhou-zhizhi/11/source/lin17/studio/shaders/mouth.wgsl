// Claudia's mouth has its own UV-mapped teeth, gingiva and tongue.
struct Oral {
  @builtin(position) clip: vec4f,
  @location(0) pos: vec3f,
  @location(1) normal: vec3f,
  @location(2) uv: vec2f,
}

@vertex fn vs(@location(0) p: vec3f, @location(1) n: vec3f, @location(2) uv: vec2f) -> Oral {
  return Oral(frame.view_proj * vec4f(p, 1.), p, n, uv);
}

@fragment fn fs(in: Oral) -> SceneOut {
  let tex = textureSample(clothes_albedo,samp,in.uv).rgb;
  let m = textureSample(background_tex,samp,in.uv);
  let base = normalize(in.normal);
  let v = normalize(frame.camera.xyz-in.pos);
  let lamp = key_at(in.pos);
  let l = lamp.direction;
  let c = cross(base,dpdy(in.pos));
  let d = cross(dpdx(in.pos),base);
  let t = c*dpdx(in.uv.x)+d*dpdy(in.uv.x);
  let b = c*dpdx(in.uv.y)+d*dpdy(in.uv.y);
  let slope = (m.xy-vec2f(128./255.))*.66 + (m.zw-vec2f(128./255.))*.32;
  let n = normalize(base + (t*slope.x-b*slope.y)*inverseSqrt(max(1.e-16,max(dot(t,t),dot(b,b)))));
  // Scatter a little light under the enamel, in tooth UVs to keep it
  // inside the mouth. Incisal edges stay translucent against the gap.
  let p = in.uv*2048.;
  let crown = smoothstep(85.,121.,p.y)*(1.-smoothstep(600.,662.,p.y))
              *(1.-smoothstep(588.,746.,abs(p.x-996.)));
  let lower = smoothstep(328.,390.,p.y);
  let through = textureSampleLevel(clothes_albedo,samp,in.uv,3.8).rgb;
  let diffuse = mix(tex,through,.38*crown);
  let value = dot(diffuse,vec3f(.25,.55,.2));
  // Dentin shows through most at the neck of a tooth. The thin biting
  // edge takes less of its warmth and transmits some of the dark cavity.
  let edge = mix(smoothstep(208.,294.,p.y),1.-smoothstep(439.,520.,p.y),lower);
  let side = smoothstep(92.,288.,abs(p.x-996.));
  let narrow = smoothstep(1.25,1.73,frame.params.z);
  let tint = mix(vec3f(.996,1.,1.033),vec3f(.98,1.,1.075),edge);
  let ivory = mix(vec3f(value),diffuse,.63)*tint;
  // Light through a wide smile falls off most at the back teeth. The
  // narrower poses already include more occlusion in the studio curves.
  let arch = mix(.298,.248,narrow)*side;
  let attenuation = (.984-arch-.093*lower-.094*edge) * (1.-.167*narrow);
  let color = mix(tex,ivory*frame.sun_color.w*attenuation,crown);
  let key = sun_shadow(in.pos,base);
  let aperture = smoothstep(0.,6.,frame.params.w);
  let wrap = mix(saturate(dot(n,l)),saturate((dot(n,l)+.35)/1.35),crown);
  let bounce = (.12+.46*aperture)*1.45/frame.params.z;
  // The cheeks screen more of the environment at the sides of the arch.
  let fill = ambient(base)*bounce*(1.+crown*(.055-.215*side));
  let direct = frame.sun_color.rgb*lamp.gain*(key*wrap+.052*crown*aperture*(1.-key));
  let glint = frame.sun_color.rgb*lamp.gain*key*ggx(n,v,l,.40,vec3f(.018));
  // Mouth coverage in the otherwise unused non-skin alpha channel.
  return SceneOut(vec4f((direct+fill)*color+glint,3.),vec4f(0.));
}
