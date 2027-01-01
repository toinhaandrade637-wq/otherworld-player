// Inputs are the studio subject drawn on transparent black. The wall is
// evaluated only in the final composite. Missing MSAA samples have no depth.
// Each pass binds only the resources its entry point uses. While
// preparing the hair, scene/skin hold groom colour and optical radius.
@group(2) @binding(0) var field: texture_2d<f32>;
@group(2) @binding(1) var<uniform> cut: CutPose;
@group(2) @binding(1) var soft_body: texture_2d<f32>;
@group(2) @binding(2) var soft_hair: texture_2d<f32>;

struct CutPose {
  head: mat4x4f,
  params: vec4f,
  filterParams: vec4f,
}

struct Layer {
  @location(0) rgba: vec4f,
  @location(1) guide: vec2f,
}

fn opacity(light: vec4f, skinZ: f32, samples: vec4f) -> f32 {
  // Skin stores material gain in alpha and lashes attenuate the eye
  // beneath them. Neither changes the opaque surface's MSAA coverage.
  let covered = dot(select(vec4f(0.),vec4f(.25),samples<vec4f(1.)),vec4f(1.));
  return select(max(saturate(light.a),covered),covered,skinZ>0.);
}

fn subject(p: vec4f) -> Layer {
  let at = vec2i(p.xy);
  let depths = read_z(at);
  let c = textureLoad(scene,at,0);
  let s = textureLoad(skin,at,0);
  let alpha = opacity(c,s.a,depths);
  if (alpha<=0.) { return Layer(vec4f(0.),vec2f(0.)); }
  let color = select(resolve_light(p),c.rgb+s.rgb,s.a>0. && alpha<1.);
  // clip.z / clip.w = a + b / distance.
  let rows = transpose(frame.view_proj);
  let a = dot(rows[2].xyz, rows[3].xyz);
  let b = rows[2].w - a*rows[3].w;
  let mask = select(vec4f(0.),vec4f(1.),depths<vec4f(1.));
  let count = dot(mask,vec4f(1.));
  let z = dot(depths,mask)/max(count,1.);
  if (count==0.) { return Layer(vec4f(color,alpha),vec2f(0.)); }
  let radius = clamp(frame.optics.z*(1.-frame.optics.y*(z-a)/b),-frame.optics.w,frame.optics.w);
  return Layer(vec4f(color,alpha),vec2f(radius*alpha,alpha));
}

@fragment fn fs_focus(@builtin(position) p: vec4f) -> Layer {
  return subject(p);
}

// Motion blur samples must also average the matte. Keep depth reads
// confined to taps whose opacity is ambiguous after the MSAA resolve.
fn motion_sample(at: vec2i) -> vec4f {
  let c = textureLoad(scene,at,0);
  let s = textureLoad(skin,at,0);
  var alpha = 1.;
  if (c.a<1. && s.a<frame.optics.x) {
    alpha = opacity(c,s.a,read_z(at));
  }
  return vec4f(c.rgb+s.rgb,alpha);
}

@fragment fn fs_focus_motion(@builtin(position) p: vec4f) -> Layer {
  let s = subject(p);
  let flow = shutter_flow(p);
  let span = length(flow);
  if (span<=.62) { return s; }
  let delta = flow * min(1.,shutter.limit/span);
  let extent = vec2i(frame.viewport.xy)-1;
  let at = vec2i(p.xy);
  var sum = s.rgba;
  let pairs = select(2,4,span>5.);
  for(var i=1;i<=pairs;i++) {
    let tap = vec2i(round(delta*(f32(i)/f32(2*pairs))));
    sum += motion_sample(clamp(at+tap,vec2i(0),extent))
         + motion_sample(clamp(at-tap,vec2i(0),extent));
  }
  let rgba = mix(s.rgba,sum/f32(1+2*pairs),smoothstep(.62,2.4,span));
  return Layer(rgba,s.guide*(rgba.a/max(.00001,s.rgba.a)));
}

struct Pair {
  @location(0) a: vec4f,
  @location(1) b: vec4f,
}
struct Stack {
  @location(0) body: vec4f,
  @location(1) groom: vec4f,
  @location(2) radii: vec4f,
}

fn strand(uv: vec2f) -> Layer {
  let c = textureSampleLevel(scene,samp,uv,0.);
  return Layer(c,vec2f(textureSampleLevel(skin,samp,uv,0.).x,c.a));
}
fn groom_at(p: vec4f) -> Layer {
  let uv = p.xy*frame.viewport.zw;
  let color = textureSampleLevel(scene,samp,uv,0.);
  let optical = textureSampleLevel(skin,samp,uv,0.);
  let c = Layer(color,vec2f(optical.x,color.a));
  // Match the groom anti-aliasing footprint on both colour and optical
  // radius, including fractional coverage outside the last solid hair.
  let strength = cut.filterParams.x*(1.-.55*smoothstep(4.,10.,frame.params.y));
  if (strength<=0.) { return c; }
  let d = min(.58/vec2f(textureDimensions(scene)),frame.viewport.zw*.72);
  let k = vec2f(d.x,-d.y);
  // Stretch the tent along the moving strand and reduce its transverse
  // footprint. Cancelled or missing directions revert to the regular tent.
  let flow = optical.yz/max(.001,color.a);
  let mag = length(flow);
  let tangent = flow/max(mag,.001);
  let weight = smoothstep(.08,.55,mag);
  let along = tangent*d*(1.15+.89*smoothstep(.55,1.,mag));
  let across = vec2f(-tangent.y,tangent.x)*d*.68;
  let u = mix(d,along+across,weight);
  let v = mix(k,along-across,weight);
  let a = strand(uv-u);
  let b = strand(uv+u);
  let e = strand(uv-v);
  let f = strand(uv+v);
  var rgb=.25*(a.rgba+b.rgba+e.rgba+f.rgba);
  var depth=.25*(a.guide+b.guide+e.guide+f.guide);
  if (mag<.08 && rgb.a>0.) {
    let dir=fibre_offset(a.rgba,b.rgba,e.rgba,f.rgba,frame.viewport.zw);
    let g=strand(uv-dir);
    let h=strand(uv+dir);
    rgb=mix(rgb,.5*(g.rgba+h.rgba),.45);
    depth=mix(depth,.5*(g.guide+h.guide),.45);
  }
  return Layer(mix(c.rgba,rgb,strength),mix(c.guide,depth,strength));
}

fn pack_cut(p: vec4f, c: Layer) -> Pair {
  return Pair(c.rgba,vec4f(textureLoad(field,vec2i(p.xy),0).rg,c.guide));
}
@fragment fn fs_cut(@builtin(position) p: vec4f) -> Pair {
  return pack_cut(p,groom_at(p));
}
@fragment fn fs_cut_motion(@builtin(position) p: vec4f) -> Pair {
  let c = groom_at(p);
  let d = p.xy-shutter.center;
  let flow = (shutter.travel+d*shutter.scaleRoll.x+vec2f(-d.y,d.x)*shutter.scaleRoll.y)*shutter.exposure;
  let span = length(flow);
  if (span<=.62) { return pack_cut(p,c); }
  let delta = flow * min(1.,shutter.limit/span);
  var sum = c;
  let pairs = select(2,4,span>5.);
  for (var i=1;i<=pairs;i++) {
    let tap = delta*(f32(i)/f32(2*pairs));
    let a = strand((p.xy+tap)*frame.viewport.zw);
    let b = strand((p.xy-tap)*frame.viewport.zw);
    sum.rgba += a.rgba+b.rgba;
    sum.guide += a.guide+b.guide;
  }
  let t = smoothstep(.62,2.4,span);
  let n = 1./f32(1+2*pairs);
  return pack_cut(p,Layer(mix(c.rgba,sum.rgba*n,t),mix(c.guide,sum.guide*n,t)));
}

// All four channels use identical weights, including on the empty side
// of an edge. A zero-alpha tap represents uncovered area, not a sample
// to skip. The paired guide stores (radius * coverage, coverage).
fn reduce(tex: texture_2d<f32>, uv: vec2f, h: vec2f) -> vec4f {
  let k = vec2f(h.x,-h.y);
  return .5*textureSampleLevel(tex,samp,uv,0.) +
    .125*(textureSampleLevel(tex,samp,uv+h,0.)+textureSampleLevel(tex,samp,uv-h,0.)
         +textureSampleLevel(tex,samp,uv+k,0.)+textureSampleLevel(tex,samp,uv-k,0.));
}
@fragment fn fs_down(@builtin(position) p: vec4f) -> Stack {
  let size = textureDimensions(scene);
  let uv = p.xy/vec2f(max(size/2u,vec2u(1)));
  let h = .5/vec2f(size);
  return Stack(reduce(scene,uv,h),reduce(skin,uv,h),reduce(field,uv,h));
}

// Recover signed radii for body and hair independently. Outside each
// silhouette propagate only the optical radius, never colour or opacity.
fn radii(g: vec4f) -> vec2f {
  return g.xz / max(g.yw,vec2f(.000001));
}
fn gather_radii(uv: vec2f, local: vec4f) -> vec2f {
  let last = i32(textureNumLevels(field))-1;
  let h = .82/vec2f(textureDimensions(field,last));
  let k = vec2f(h.x,-h.y);
  let m = f32(last);
  var v = local;
  if (all(v.yw>vec2f(.00001))) { return radii(v); }
  let around = textureSampleLevel(field,samp,uv,m)*4.
             + textureSampleLevel(field,samp,uv+h,m)+textureSampleLevel(field,samp,uv-h,m)
             + textureSampleLevel(field,samp,uv+k,m)+textureSampleLevel(field,samp,uv-k,m);
  let missing = v.yw<=vec2f(.00001);
  if (all(!missing | (around.yw<vec2f(.00001)))) { return radii(v); }
  for (var i=1;i<last;i++) {
    let q = textureSampleLevel(field,samp,uv,f32(i));
    v = select(v,q,(v.yyww<=vec4f(.00001)) & (q.yyww>vec4f(.00001)));
  }
  return radii(select(v,around,v.yyww<=vec4f(.00001)));
}

// Fixed, zero-centroid Poisson disk plus the central texel. Keep the
// pattern stable across frames rather than adding temporal noise to hair.
const POISSON = array<vec2f,24>(
  vec2f(0.36752,-0.51502), vec2f(0.43748,0.50385), vec2f(-0.38037,0.87528),
  vec2f(-0.75903,-0.29263), vec2f(-0.75393,0.24524), vec2f(-0.13732,-0.70892),
  vec2f(0.28973,0.10930), vec2f(0.68848,-0.39557), vec2f(0.87104,0.28101),
  vec2f(-0.42853,-0.16290), vec2f(0.23528,0.80354), vec2f(-0.45028,-0.80034),
  vec2f(-0.01923,0.42908), vec2f(0.44894,-0.18050), vec2f(-0.48290,0.54062),
  vec2f(0.50447,-0.79975), vec2f(0.81367,-0.02476), vec2f(-0.34754,0.26785),
  vec2f(0.03177,-0.30948), vec2f(-0.99965,-0.02646), vec2f(0.19035,-0.77256),
  vec2f(-0.75229,-0.62364), vec2f(0.69915,0.66686), vec2f(-0.06680,0.88989),
);

// Neighbouring strands behind the cheek are missing where the cheek
// occludes them. Exclude that portion of the aperture when estimating
// the hidden hair, but retain truly empty samples along the outer edge.
fn visibility(g: vec4f, radius: f32) -> f32 {
  let behind = smoothstep(.1,1.1,radius-g.x/max(g.y,.00001));
  return max(g.w,1.-behind*g.y);
}
// A distant ear and the hair in front of it can both lose coverage
// at the same silhouette. Track the empty part of the aperture through
// both layers together, so lost overlap cannot reveal a hidden wall.
fn uncovered(g: vec4f) -> f32 {
  return (1.-g.y)*(1.-g.w);
}
fn gather(uv: vec2f,r: f32,hairLayer: bool,center: vec4f, aperture: ptr<function,vec2f>) -> vec4f {
  var base: vec4f;
  if (hairLayer) { base = textureSampleLevel(skin,samp,uv,0.); }
  else { base = textureSampleLevel(scene,samp,uv,0.); }
  if (abs(r)<=2.) {
    (*aperture).y = max((*aperture).y,uncovered(center));
    return base;
  }
  let lod = clamp(log2(abs(r)/8.),0.,f32(textureNumLevels(field)-1u));
  let footprint = 2.*exp2(lod);
  let step = sqrt(max(0.,r*r-footprint*footprint))*frame.viewport.zw;
  var sum = base;
  var total = 1.;
  var seen = visibility(center,r);
  var empty = uncovered(center);
  for (var i=0u;i<24u;i++) {
    let coord = uv+POISSON[i]*step;
    let g = textureSampleLevel(field,samp,coord,lod);
    let sampleGuide = select(g.xy,g.zw,hairLayer);
    let mismatch = abs(r*sampleGuide.y-sampleGuide.x);
    let scale = max(1.5,.9*abs(r));
    let w = 1.-sampleGuide.y*smoothstep(.35*scale,scale,mismatch);
    if (hairLayer) {
      sum += w*textureSampleLevel(skin,samp,coord,lod);
      seen += w*visibility(g,r);
    } else {
      sum += w*textureSampleLevel(scene,samp,coord,lod);
    }
    empty += w*uncovered(g);
    total += w;
  }
  if (hairLayer) { (*aperture).x = saturate(1.-seen/total); }
  (*aperture).y = max((*aperture).y,empty/total);
  return sum/total;
}
struct Defocus {
  @location(0) face: vec4f,
  @location(1) groom: vec4f,
  @location(2) radius: vec4f,
}
@fragment fn fs_poisson(@builtin(position) p: vec4f) -> Defocus {
  let uv = p.xy/vec2f(textureDimensions(scene));
  let g = textureLoad(field,vec2i(p.xy),0);
  let r = gather_radii(uv,g);
  // x tracks occluded groom samples, y tracks uncovered background.
  var aperture = vec2f(0.);
  let face = gather(uv,r.x,false,g,&aperture);
  let groom = gather(uv,r.y,true,g,&aperture);
  return Defocus(face,groom,vec4f(r,aperture));
}

@group(2) @binding(3) var soft_radius: texture_2d<f32>;
@fragment fn fs_lens(@builtin(position) p: vec4f) -> @location(0) vec4f {
  let uv = p.xy*frame.viewport.zw;
  let at = vec2i(p.xy);
  let g = textureLoad(field,at,0);
  let info = textureSampleLevel(soft_radius,samp,uv,0.);
  let r = mix(info.xy,radii(g),smoothstep(vec2f(.01),vec2f(.8),g.yw));
  let t = smoothstep(vec2f(.55),vec2f(2.),abs(r));
  let body = mix(textureLoad(scene,at,0),textureSampleLevel(soft_body,samp,uv,0.),t.x);
  let visible = mix(textureLoad(skin,at,0),textureSampleLevel(soft_hair,samp,uv,0.),t.y);
  // A larger signed radius is farther from the lens. Hair touching the
  // face already passed its depth test. Only move it behind the body
  // where there is a real separation, as at the cheek and jaw.
  // Interpolate the occluded fraction before dividing. A sliver of
  // surviving hair must not turn opaque at a depth discontinuity.
  let back = smoothstep(.35,2.4,info.y-info.x)*t.y;
  let strands = visible / max(max(.02,visible.a),1.-back*info.z);
  let layer = mix(strands+body*(1.-strands.a),body+strands*(1.-body.a),back);
  // Use the more exposed of the two footprints. Where there is only
  // one surface its own blurred alpha already describes the silhouette.
  let overlap = smoothstep(0.,.12,min(body.a,visible.a))*min(t.x,t.y);
  let alpha = mix(layer.a,max(layer.a,1.-info.w),overlap);
  var light = layer.rgb*(alpha/max(.000001,layer.a));
  if (alpha<1.) {
    let ndc = uv*vec2f(2.,-2.)+vec2f(-1.,1.);
    let rows = transpose(frame.view_proj);
    let ray = cross(rows[1].xyz-ndc.y*rows[3].xyz,rows[0].xyz-ndc.x*rows[3].xyz);
    light += studio_wall(p.xy,ray)*(1.-saturate(alpha));
  }
  return display_light(p,light);
}
