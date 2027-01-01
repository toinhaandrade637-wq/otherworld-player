// Modified for Lin Xu. Based on super-real by David Dalcu. See NOTICE.
// A static root-to-tip point stream with a shared live head pose.
// Instance zero draws the clip and backing. Later instances are hair strips.
struct GroomPose {
  head: mat4x4f,
  params: vec4f, // dt, opaque order offset, crop padding in mm, render scale
  filterParams: vec4f, // x = anti-flicker strength, abs(y) = width, negative for simplified curves, zw = clip plane scales
}
struct Point {
  xy: u32,
  z_width_material: u32,
  tangent_bend: u32,
}
@group(1) @binding(0) var<uniform> pose: GroomPose;
@group(1) @binding(1) var<storage, read> points: array<Point>;
struct GuideBend { middle: vec4f, end: vec4f, first: vec4f, second: vec4f }
struct Dynamics { guides: array<GuideBend,252>, slot: array<u32> }
@group(1) @binding(2) var<storage, read> motion: Dynamics;
override SHORT: u32;
override CLIP: u32;
override SHORT_POINTS: u32;
override LONG_POINTS: u32;
override DIRECTIONAL: bool;
override PROXY: bool;
override MASK_OFFSET: u32;
override SHADOW: bool = false;
override FINE: bool = false;

struct StrandOut {
  @builtin(position) clip: vec4f,
  @location(0) @interpolate(perspective, centroid) lit: vec3f,
  @location(1) @interpolate(perspective, centroid) shadowUV: vec3f,
  @location(2) edge: vec2f,
  @location(3) flow: vec2f,
}

override REUSE: bool = false;
struct LightSample { r: f32, g: f32, b: f32 }
@group(1) @binding(3) var<storage, read> lighting: array<LightSample>;

@vertex fn vs(@builtin(vertex_index) v: u32, @builtin(instance_index) instance: u32) -> StrandOut {
  var i = instance;
  if (!SHADOW && !FINE && i != 0u && pose.params.y > 0.) {
    i = motion.slot[u32(pose.params.y)+instance];
  }
  var k = v / 2u;
  if (i != 0u) {
    if (SHADOW && PROXY) {
      k *= 2u;
    } else if (!SHADOW && i <= SHORT && pose.filterParams.y < 0.) {
      let block = min(12u,k/3u);
      let local = k-3u*block;
      let skip = (motion.slot[MASK_OFFSET+i-1u] >> (block*2u)) & 3u;
      k += block + select(0u,1u,block<12u && local>=skip);
    }
    return ribbon(2u*k+(v & 1u),i);
  }
  return ribbon(v,i);
}

fn ribbon(v:u32, i:u32) -> StrandOut {
  let start = select((i - 1u) * SHORT_POINTS, SHORT * SHORT_POINTS + (i - 1u - SHORT) * LONG_POINTS, i > SHORT);
  let index = select(CLIP + start + v / 2u, v, i == 0u);
  let p = points[index];
  let rest = vec3f(vec3i(vec3u(p.xy << 16u, p.xy, p.z_width_material << 16u)) >> vec3u(16)) / 128.;
  // The accessory still stores its material in the vertex.
  let strandBinding = motion.slot[i];
  if (!SHADOW && i != 0u && pose.params.z > 0.) {
    let center = frame.view_proj * (pose.head * vec4f(rest,1.));
    let padding = (f32(strandBinding >> 16u)*select(1.,2.,pose.filterParams.y<0.)+pose.params.z)*pose.filterParams.zw;
    if (any(abs(center.xy) > vec2f(center.w)+padding)) {
      // Both adjacent segments are wholly beyond the same clip plane.
      // Keep that plane exclusion even if only one endpoint exits early.
      return StrandOut(center,vec3f(0.),vec3f(0.),vec2f(0.),vec2f(0.));
    }
  }
  let material = select((strandBinding >> 8u) & 255u, p.z_width_material >> 24u, i == 0u);
  let kind = material & 3u;
  let seed = f32(material >> 2u) / 63.;
  let axis = unpack4x8snorm(p.tangent_bend);
  var x = rest;
  var tangent = axis.xyz;
  var speed = 0.;
  var tip = 1.;
  let openness = f32((p.z_width_material >> 24u) & 63u)/63.;
  if (i != 0u) {
    let g = motion.guides[strandBinding & 255u];
    let f = f32(((p.tangent_bend >> 22u) & 0x3fcu) | (p.z_width_material >> 30u)) / 1023.;
    tip = smoothstep(.75,.965,f);
    speed = mix(g.middle.w,g.end.w,saturate(2.*f-1.));
    let upper = f <= .5;
    let u = select(2.*f-1.,2.*f,upper);
    let w = select(vec2f(1.+u*u*(u-2.),u*(.5+u*(1.-.5*u))),
                   vec2f(u*u*(3.-2.*u),.5*u*u*(u-1.)),upper);
    let dw = select(vec2f(2.*u*(3.*u-4.),1.+u*(4.-3.*u)),
                    vec2f(12.*u*(1.-u),u*(3.*u-2.)),upper);
    // Head-local Z-up metres to the renderer's Y-up millimetres.
    let toHead = vec3f(1.,1.,-1.);
    let flex = mix(.22,.57,smoothstep(-70.,15.,rest.y));
    let offset = (w.x*g.middle.xyz + w.y*g.end.xyz).xzy * toHead;
    let slope = (dw.x*g.middle.xyz + dw.y*g.end.xyz).xzy * toHead;
    let link = select(g.second.xyz,g.first.xyz,upper).xzy * toHead;
    x += 1000.*flex*offset;
    tangent += flex*slope*dot(link,tangent);
  }
  let t = normalize((pose.head * vec4f(tangent, 0.)).xyz);
  let pos = (pose.head * vec4f(x, 1.)).xyz;
  let key = key_at(pos);
  let l = select(select(key.direction, normalize(frame.sun_dir.xyz * frame.sun_dir.w - pos), frame.sh[7].w > .5), frame.sun_dir.xyz, SHADOW);
  let eye = normalize(frame.camera.xyz - pos);
  let light = frame.sun_view_proj * vec4f(pos + l * 1.7, 1.);
  let uvz = light.xyz * vec3f(.5, -.5, 1.) + vec3f(.5, .5, 0.);
  if (i == 0u) {
    let albedo = select(vec3f(.555, .183, .033), vec3f(.012,.009,.006), kind == 3u);
    let diffuse = .42 + .6 * key.gain * abs(dot(t, l));
    let shine = pow(abs(dot(normalize(l + eye), t)), 28.) * .043;
    let c = select(vec3f(.010, .013, .010), albedo * diffuse + shine * key.gain, kind >= 2u);
    return StrandOut(frame.view_proj * vec4f(pos, 1.), c, uvz, vec2f(0.,2.),vec2f(0.));
  }
  let side = select(-1., 1., (v & 1u) == 1u);
  let width = select(abs(pose.filterParams.y), 1., i > SHORT);
  let radius = f32((p.z_width_material >> 16u) & 255u) / 1024. * width * select(1.,select(4.,6.4,PROXY && i<=SHORT),SHADOW);
  let across = cross(t, select(eye, l, SHADOW));
  let acrossUnit = across * inverseSqrt(max(1.e-6, dot(across, across))) * side;
  if (SHADOW) {
    return StrandOut(frame.sun_view_proj * vec4f(pos + radius * acrossUnit, 1.), vec3f(0.), vec3f(0.), vec2f(0.), vec2f(0.));
  }
  let pixels = frame.params.y * pose.params.w;
  let r = radius * pixels;
  // Minimum projected width only inside dense locks. Fade to the real
  // fibre radius at the tips, silhouette and for every fine strand.
  let core = (1.-smoothstep(.30,.47,openness))*(1.-tip);
  let solidWidth = max(radius,core*.161/pixels);
  let offset = select(solidWidth, (r + .5) / pixels, FINE) * acrossUnit;
  let vertex = frame.view_proj * vec4f(pos + offset,1.);
  let edge = vec2f(side * (r + .5),r);
  // Orient the filter on the actual projected curve. The signed direction
  // is arbitrary, so choose the same hemisphere on neighbouring strands.
  let dt = frame.view_proj * vec4f(t,0.);
  // Normalization cancels the perspective derivative's w² denominator.
  // Keep the numerator finite even for points crossing the camera plane.
  let axisPx = (dt.xy*vertex.w-vertex.xy*dt.w)*frame.viewport.xy*vec2f(1.,-1.);
  let flow = select(vec2f(0.),axisPx * inverseSqrt(max(1.e-7,dot(axisPx,axisPx))) *
      select(-1.,1.,axisPx.y>=0.) * (.55+.45*speed),DIRECTIONAL);
  if (REUSE) {
    let c = lighting[index-CLIP];
    return StrandOut(vertex,vec3f(c.r,c.g,c.b),uvz,edge,flow);
  }
  // Separate pigment from cuticle tilt. Adjacent fibres in one lock
  // share a tone but flash at slightly different points along their arcs.
  let tilt = fract(seed*13.573+.34)-.5;
  let rough = fract(seed*23.157+.13);
  let h = normalize(eye + l*.992);
  let s = dot(t,h)+tilt*.165;
  let p1 = (s+.056)*(10.45+2.85*rough);
  let p2 = (s-.109)*(6.15+1.53*rough);
  let seed2 = seed*seed;
  let seed4 = seed2*seed2;
  let surface = exp(-p1*p1);
  let inner = exp(-p2*p2);
  let visible = smoothstep(.115,.71,openness);
  let exposed = visible*visible;
  let crown = smoothstep(74.,121.,rest.y);
  // The forehead fringe faces away from the broad overhead source.
  // Keep the interior folds dark while allowing the crown to catch it.
  let rootNormal = normalize(rest - vec3f(0.,7.,-68.));
  let up = smoothstep(.18,.85,rootNormal.y);
  let shelter = smoothstep(-31.,12.,rest.z)*(1.-up);
  let gloss = (.75+.24*up-.29*crown)*(1.-.42*shelter);
  let strand = select(1.,.52,i>SHORT);
  let subpixel = 1. - smoothstep(.18,.64,r);
  // Keep brightness coherent along neighbouring shafts. A slowly
  // varying longitudinal response follows the resolved cuticle only.
  let phase = dot(rest,vec3f(.22,.14,.173)) + 31.4*seed;
  let fleck = 1. + .19*(1.-subpixel)*sin(phase);
  let glint = surface*(.088+.265*seed2+.31*seed4)*fleck;
  let grazing = 1.-saturate(dot(eye,h));
  let g2 = grazing*grazing;
  let fresnel = 1.+4.*g2*g2*grazing;
  let transmission = saturate(-dot(eye,l));
  let rim = transmission*transmission*visible*key.gain;
  let facing = smoothstep(-.2,.72,dot(eye,l));
  let band = exp(-.66*p1*p1)*(.031+.022*seed)*facing;
  let reflection = (glint*fresnel+band)*gloss*key.gain*strand*mix(.23,1.21,visible);
  // Broad upper and reflected lower light travel over the waves as
  // the head turns. A long reflection follows an exposed cuticle, then
  // disappears inside the neighbouring lock.
  let sky = normalize(eye+vec3f(-.54,.89,.16));
  let skylight = (dot(t,sky)+.046+tilt*.13)*5.26;
  let fill = (dot(t,eye)+.255+tilt*.149)*5.28;
  // A long softbox above the part gives a coherent secondary lobe
  // instead of noise on individual subpixel samples. Evaluate the
  // half-vector in world space so the reflection slides when orbiting.
  let ceiling = normalize(eye+vec3f(.25,.91,-.31));
  let roll = (dot(t,ceiling)+.074+.155*tilt)*7.92;
  let strip = (.078+.295*seed2)*exp(-roll*roll)*up*exposed;
  let bounce = (.034+.119*seed2)*exp(-skylight*skylight)*exposed
             + (.016+.038*seed2)*exp(-fill*fill)*visible;
  let dye = vec3f(.0161,.0119,.0127)*(.236+.79*seed2);
  let toe = select(vec3f(.0067,.00485,.00595),vec3f(0.),frame.sh[7].w>.5);
  let scatter = mix(.23,1.13,visible);
  let pigment = dye*scatter*(.86+.38*seed+inner*.48*key.gain)*(1.-.25*shelter);
  let internal = sqrt(dye)*(.027*inner+.038*rim)*scatter;
  let col = toe*mix(.45,1.15,visible)+pigment+internal
          + vec3f(.291,.273,.278)*(reflection+(strip+bounce*(1.-.35*shelter))*strand);
  // Roll off only unresolved peaks before the lens filter. Preserve
  // contrast between neighbouring fibres in the low and middle tones.
  let amount = subpixel*pose.filterParams.x;
  let stable = col*((1.+.13*amount)/(1.+amount*max(0.,col.g-.052)*2.27));
  return StrandOut(vertex,stable,uvz,edge,flow);
}

fn shade_strand(in: StrandOut) -> vec4f {
  let lit = textureSampleCompareLevel(shadow_map, shadow_samp, in.shadowUV.xy, in.shadowUV.z);
  let a = select(1., saturate(min(in.edge.y * 2., in.edge.y + .5 - abs(in.edge.x))), FINE);
  return vec4f(in.lit * (.56 + .44 * lit) * a, a);
}

@fragment fn fs_layer(in: StrandOut) -> @location(0) vec4f {
  return shade_strand(in);
}

// Transparent hairs must not write Z, but do contribute to the lens.
// Fragment position.w is reciprocal view distance, including for wisps
// over an empty backdrop. Blend radius with exactly the colour coverage.
struct LensStrand {
  @location(0) color: vec4f,
  @location(1) radius: vec4f,
}
@fragment fn fs_layer_lens(in: StrandOut) -> LensStrand {
  let c = shade_strand(in);
  let r = clamp(frame.optics.z*(1.-frame.optics.y*in.clip.w),-frame.optics.w,frame.optics.w);
  return LensStrand(c,vec4f(r*c.a,in.flow*c.a,c.a));
}

@fragment fn fs(in: StrandOut) -> SceneOut {
  let color = shade_strand(in);
  return SceneOut(color, vec4f(0.,0.,0.,color.a));
}
