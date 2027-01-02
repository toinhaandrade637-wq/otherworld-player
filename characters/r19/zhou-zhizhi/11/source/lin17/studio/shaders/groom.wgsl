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
  let rest = vec3f(vec3i(vec3u(p.xy << 16u, p.xy, p.z_width_material << 16u)) >> vec3u(16)) / vec3f(128.,64.,128.);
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
  var tangent = normalize(axis.xyz*vec3f(1.,2.,1.));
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
  // Project eye and key onto the plane transverse to the fibre. A
  // tangent facing either ray has a vanishing projected width. Suppress
  // the specular lobe there instead of lighting the entire bald side of
  // a lock when the angle between the two projected rays is undefined.
  let sl = dot(t,l);
  let sv = dot(t,eye);
  let projected = sqrt(saturate((1.-sl*sl)*(1.-sv*sv)));
  let phi = clamp((dot(eye,l)-sl*sv)/max(projected,.02),-1.,1.);
  let radial = sqrt(.5+.5*phi);
  let keySide = radial*smoothstep(.08,.56,projected);
  let seed2 = seed*seed;
  let tilt = fract(seed*13.573+.34)-.5;
  let rough = fract(seed*23.157+.13);
  // The strand id is stable even when the front-to-back order changes.
  // Use it to vary the cuticle independently from the lock's melanin.
  let fibreKey = fract(f32(i)*.61803399+rough*.219);
  // Independent cuticle tilt and pigment. A low-frequency variation
  // stays on the same shaft, breaking up long parallel highlights.
  let arclight = sin(dot(rest,vec3f(.046,.054,.029))+6.28318*fibreKey);
  // Let neighbouring shafts share a slow change of cuticle direction.
  // This field is fixed to the head; the finer variation is per fibre.
  let comb = sin(dot(rest,vec3f(.172,.044,-.128))+.71*arclight);
  // Weathering varies down each shaft. Use its own phase rather than
  // tying specular colour to the pigment seed of an entire guide.
  let intact = smoothstep(.11,.9,fract(fibreKey*3.231+.42*rough));
  let cuticleShift = tilt*.105+(fibreKey-.5)*.174+.057*arclight+.037*comb;
  let halfKey = normalize(eye+l*.992);
  let s = dot(t,halfKey)+cuticleShift;
  // Convolve each tilted lobe with its projected footprint. The area
  // beneath a short glint stays constant when a strand is unresolved.
  let resolved = smoothstep(.043,.205,r);
  let spread = mix(.79,1.,resolved);
  // Broader lobes on weathered ends retain the energy of the sharp ones.
  let polish = .756+.327*rough+.269*intact+.076*arclight-.171*tip;
  let p1 = (s+.059)*14.1*polish*spread;
  let p2 = (s-.112)*(5.58+1.42*rough);
  let surface = exp(-p1*p1)*spread*polish;
  let inner = exp(-p2*p2);
  let visible = smoothstep(.047,.645,openness);
  let exposed = visible*visible;
  let crown = smoothstep(74.,121.,rest.y);
  let rootNormal = normalize(rest - vec3f(0.,7.,-68.));
  let up = smoothstep(.18,.85,rootNormal.y);
  let shelter = smoothstep(-31.,12.,rest.z)*(1.-up);
  let gloss = (.76+.31*up-.33*crown)*(1.-.38*shelter);
  let temple = smoothstep(-88.,-46.,rest.z)*smoothstep(-89.,-28.,rest.y);
  let strand = select(1.,.59,i>SHORT)*(1.-tip*.33)*(1.-.36*temple);
  // Cuticle scale variation follows both arc position and root ID.
  // As a hair becomes unresolved, integrate the bright tail of the
  // distribution towards its mean, preserving lock-to-lock contrast.
  let grain = fract(52.982*fract(dot(rest,vec3f(.0671,.00584,.0231))+fibreKey));
  let grain2 = grain*grain;
  let smoothGrain = saturate((.39+.54*pose.filterParams.x+.28*speed)*(1.-resolved)+.43*temple);
  let fleck = .39+3.05*mix(grain2*grain2,.2,smoothGrain);
  // As in Claudia, prefer sparse bright cuticles over a high base
  // reflectance. Darker locks still retain a subdued broad return.
  // A reflected ray crosses the cuticle before meeting any melanin.
  // Dark shafts can carry a fine clear highlight without lifting the
  // broad shadow between them. Average subpixel variation when distant.
  let scaleLight = mix(.97,.42+1.33*intact*intact,.56+.44*resolved);
  let glint = surface*(.114+.327*seed2)*scaleLight*fleck;
  let grazing = 1.-saturate(dot(halfKey,eye));
  let f2 = grazing*grazing;
  let fresnel = 1.+3.1*f2*f2*grazing;
  let coreLight = mix(.164,1.23,visible);
  let reflection = glint*gloss*key.gain*strand*coreLight*keySide*fresnel;
  // Dark hair transmits a small, warm lobe through a backlit edge.
  // The projection limits it to strands seen across their width.
  let rim = (1.-radial)*projected*visible*key.gain;
  let internal = inner*(.011+.038*keySide*keySide)*key.gain+.066*rim;
  // One broad sky reflection, shaded by the enclosing volume. No
  // camera-facing fill stripe, which would follow the view on orbit.
  let sky = normalize(eye+vec3f(-.267,.938,-.184));
  let roll = (dot(t,sky)+.067+.15*tilt)*6.78;
  let reflectedSky = (.071+.219*seed2)*exp(-roll*roll)*exposed
                   *(.22+.78*up)*strand*(1.-.44*shelter);
  // A long, hanging fibre rarely sees an overhead source at its
  // mirror angle. Integrate two lateral sources at different heights.
  // Tilt is shared with the key, so a bend moves both glints together.
  let fillDirection = vec3f(.881,.387,-.271);
  let bisector = eye+fillDirection;
  let broad = dot(t,bisector)*inverseSqrt(max(.0001,dot(bisector,bisector)));
  let lobe = (broad+.052+cuticleShift)*(9.8+3.65*rough)*spread;
  let band = exp(-lobe*lobe)*(.017+.118*seed2)*fleck*spread*scaleLight*(.94+.2*arclight);
  let cuticle = band*mix(.32,1.04,visible)*strand*(1.-.62*shelter);
  let lowDirection = vec3f(-.937,-.321,.136);
  let lowHalf = eye+lowDirection;
  let lowAngle = dot(t,lowHalf)*inverseSqrt(max(.0001,dot(lowHalf,lowHalf)));
  let lowLobe = (lowAngle+.048+cuticleShift)*(9.+3.6*rough)*spread;
  let incidence = dot(t,lowDirection);
  let lowFacing = sqrt(saturate((1.-incidence*incidence)*(1.-sv*sv)));
  let lowSpec = exp(-lowLobe*lowLobe)*spread*lowFacing;
  let sheen = lowSpec*(.014+.095*seed2)*mix(.19,1.,visible)
             *strand*fleck*scaleLight*(1.-.49*shelter);
  // The exposed edge facing the warm reflector carries transmitted
  // colour. Preserve a near-black, cooler interior between the waves.
  let reveal = smoothstep(.19,.76,openness);
  // Project the lateral lamp into the transverse plane. Only light
  // coming through a fibre gets the strong copper transmission tint.
  // Neither the radius of a lock nor its height should draw a stripe.
  let fillDot = dot(t,fillDirection);
  let spreadFill = sqrt(saturate((1.-fillDot*fillDot)*(1.-sv*sv)));
  let azimuth = clamp((dot(eye,fillDirection)-sv*fillDot)/max(.018,spreadFill),-1.,1.);
  let backlit = .5-.5*azimuth;
  let outward = smoothstep(-.44,.62,dot(fillDirection,rootNormal));
  let exposure = reveal*(.19+.81*outward)*spreadFill*backlit;
  let warmAxis = fillDot+sv-.112+.65*cuticleShift;
  let through = exp(-11.*warmAxis*warmAxis);
  let tintLobe = (.007+.139*seed2)*(.38+1.83*through);
  let edgeTint = tintLobe*exposure*strand*(.48+.52*fleck);
  // Pigment differences stay visible under the brim, with a warmer
  // return on individual exposed fibres, not on the surrounding mass.
  let hue = mix(vec3f(.021,.008,.0105),vec3f(.042,.013,.012),visible*fibreKey);
  let dye = hue*(.097+1.15*seed2)*(.63+.71*fibreKey)*(.98+.126*comb);
  let toe = select(vec3f(.0019,.00125,.00192),vec3f(0.),frame.sh[7].w>.5);
  // Keep the inward layer in the shadow of the upper temple lock.
  let sheltered = smoothstep(46.,75.,rest.x)*(1.-smoothstep(85.,115.,rest.x))
      *smoothstep(6.,47.,-rest.y)*(1.-smoothstep(143.,225.,-rest.y))
      *(1.-smoothstep(161.,206.,-rest.z));
  let scatter = mix(.138,1.11,visible)*(1.-.49*sheltered);
  let pigment = dye*(.93+.28*seed+inner*.31*key.gain)*(1.-.21*shelter);
  // The broad transmitted lobe on loose lengths survives below the shoulders.
  let chestnut = vec3f(.063,.017,.011)*strand*smoothstep(.16,.64,openness)*outward
      *(.31+seed2)*(.34+.66*backlit)*(.46+.54*spreadFill);
  let col = chestnut+toe*mix(.45,1.12,visible)+(pigment+sqrt(dye)*internal)*scatter
          + vec3f(.395,.319,.319)*(reflection+1.03*reflectedSky)
          + vec3f(.57,.394,.36)*cuticle+vec3f(.432,.351,.369)*sheen
          + vec3f(1.11,.386,.231)*edgeTint;
  // Compensate only isolated subpixel peaks, never boost every fibre
  // as the user zooms out. Keep a stable black point at both LODs.
  let amount = (1.-resolved)*(.49+.51*pose.filterParams.x);
  let stable = col*(1.-.52*sheltered)/(1.+amount*max(0.,col.g-.044)*3.56);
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
