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
    tip = smoothstep(.87,.98,f);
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
  let solidWidth = max(radius,core*.215/pixels);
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
  // Two lobes travelling along the tangent, a pale surface reflection
  // and a wider one tinted by pigment. Variation follows the entire strand.
  let copper = false;
  let h = normalize(eye + l * .992);
  let s = dot(t, h) + (seed - .5) * select(.261,.138,copper);
  let primary = (s + select(.055, .114, copper)) * select(1.31/.121, 11., copper);
  let secondary = (s - .104) * 7.5;
  let seed2 = seed * seed;
  let glint = exp(-primary * primary) * select(mix(.094, .64, seed2 * seed2), .145 + seed2 * 1.62, copper);
  // The broad reflection in the fill remains visible on the back of the cut.
  let ambientLobe = 9. * (dot(t, eye) + .24 + (seed - .5) * .11);
  let fill = exp(-ambientLobe * ambientLobe) * (.11 + .44 * seed);
  let tint = exp(-secondary * secondary);
  let dye = select(vec3f(.0135,.0086,.0091), vec3f(.46, .062, .013), copper);
  let sheen = select(vec3f(.228,.197,.217), vec3f(1.34, .61, .26), copper);
  let crown = smoothstep(86.,135.,rest.y);
  let gloss = select(.75 + .10*smoothstep(25.,75.,rest.y) - .20*crown,
                     .10 + .9*smoothstep(14.,39.,rest.y), copper);
  // Dark fibres absorb most of the incident light. Let individual
  // cuticles catch the flash, especially along the outer silhouette.
  let absorption = select(.23+.48*seed,.35 + .70*seed,copper);
  let grain = fract(52.982 * fract(dot(rest,vec3f(.0671,.00584,.0231)) + seed));
  let strand = select(1.,.51,i > SHORT);
  // A sample of grain^4 can change the brightness of a subpixel hair by
  // an order of magnitude. Fade towards its mean (1/5) before rasterizing,
  // keeping strand-to-strand variation and both moving specular lobes.
  let subpixel = 1. - smoothstep(.18, .64, r);
  let grain2 = grain * grain;
  let fleck = mix(grain2 * grain2, .2, saturate(pose.filterParams.x*(1.+.62*speed)) * subpixel);
  let highlight = select((.063 + 2.12 * seed2) * (.21 + 4.3*fleck) * strand,
                         .19 + 3.7 * fleck, copper);
  // Interactive and playback use a different transfer curve without
  // the portrait film toe. Keep the same black point on those views.
  let toe = select(vec3f(.0088,.006,.0078),vec3f(0.),copper || frame.sh[7].w > .5);
  // Approximate surface reflection, transmitted light and tinted internal
  // reflection in the existing vertex pass. Use the exposed solid angle
  // for indirect attenuation and keep the cast shadow map for the key.
  let visible = smoothstep(.16,.69,openness);
  let grazing = 1.-saturate(dot(eye,h));
  let g2 = grazing*grazing;
  let fresnel = 1.+4.*g2*g2*grazing;
  let transmission = saturate(-dot(eye,l));
  let scatter = mix(select(.31,.84,copper),1.08,visible);
  let rim = transmission*transmission*visible*key.gain;
  let pigment = dye*absorption;
  let internal = sqrt(pigment)*(.011*tint+.026*rim);
  // Recover the flash as a smooth band across neighbouring fibres. Keep
  // the response modest at the ends and fade it when the key is behind.
  let facing = smoothstep(-.2,.72,dot(eye,l));
  let exposure = mix(.55+.21*facing,1.08,visible);
  let broad = select(.016+.013*smoothstep(0.,60.,rest.y),.15,copper)*strand;
  let band = exp(-.72*primary*primary)*broad*facing;
  // Fresnel glints become visible on exposed locks. Tip fibres over
  // other locks should not read as one continuous flash reflection.
  let reflection = gloss*key.gain*(glint*highlight*fresnel*exposure+band)
                 * mix(.46,1.14,visible);
  let col = toe*mix(.53,1.24,visible) + pigment*scatter*(.75+seed*.51+tint*.6*key.gain)
          + sheen*(reflection+select(fill*.061*scatter,0.,copper)) + internal*scatter;
  // A hard, bright specular lobe crossing one sample can dominate an
  // entire pixel. Roll off only the unresolved peaks, before resolving.
  let amount = subpixel*pose.filterParams.x;
  let energy = 1.+.14*amount;
  // Copper carries bright pigment as well as specular light. Applying the
  // black hair's shoulder to both made that lock look dull in direct light.
  let shoulder = select(2.75,.57,copper);
  let stable = col * (energy/(1.+amount*max(0.,col.g-.045)*shoulder));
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
