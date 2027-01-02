// Copyright (C) 2026 David Dalcu. Part of super-real, AGPL-3.0 with a credit clause, see NOTICE.
// One camera-facing ribbon per types.Strand. Light is computed per point; only the sun shadow is looked up per pixel.
// Point w holds the radius in whole micrometers plus the brightness of the hair there as the fraction, see pack() in core/hair.zig.
struct Varyings {
  @builtin(position) clip: vec4f,
  // Centroid keeps the light in range on hairs that barely touch a pixel, which would flash otherwise.
  @location(0) @interpolate(perspective, centroid) sky: vec4f, // a = radius in px
  @location(1) @interpolate(perspective, centroid) sun: vec4f, // a = opacity
  @location(2) pos_side: vec4f, // w = px from the middle of the hair
  @location(3) @interpolate(flat) root_normal: vec3f,
  @location(4) @interpolate(perspective, centroid) bleed: vec4f, // light that the skin blur adds on the hair, a = px beside it in which it shades the skin
}

const FUZZ = 0.0;
const BROW = 1.0;
const LASH = 2.0;
const SHUT_LASH = 4.0;

// Zhou's upper and lower lashes use different lid edges. The local
// triangular basis can flip as those edges meet. Carry the root with
// the deformed lid but roll its shaft in the common ocular frame.
fn lashPoint(first:u32, k:u32, lid:f32, ex:vec3f, forward:vec3f, up:vec3f) -> vec3f {
  let base = hair[first+1u].xyz;
  let d = hair[first+k].xyz-base;
  let lengthMm = length(hair[first+6u].xyz-base);
  let u = f32(k-1u)*.2;
  let xi = dot(base-.5*(frame.eye[0].xyz+frame.eye[1].xyz),ex);
  let fan = clamp((abs(xi)-24.)/19.,0.,1.);
  let curl = fract(f32(first)*.03942)-.5;
  let upper = smoothstep(2.48,3.21,lengthMm);
  let outward = sign(xi)*(.51*fan-.128+.27*curl);
  let slope = mix(-.47,.57-1.37*lid,upper)+.13*curl+.18*(u-.65);
  let direction = normalize(forward+up*slope+ex*outward);
  let clearance = (.21+.67*u)*forward;
  let rolled = base+direction*length(d)+clearance;
  return mix(hair[first+k].xyz,rolled,smoothstep(.065,.56,lid));
}

@vertex fn vs(@builtin(vertex_index) v: u32, @builtin(instance_index) i: u32) -> Varyings {
  let first = i * 8u + 1u;
  let look = hair[first - 1u];
  let k = max(v / 2u, 1u);
  var p = hair[first + k];
  var t = normalize(hair[first + clamp(k + 1u, 2u, 6u)].xyz - hair[first + k - min(k - 1u, 1u)].xyz);
  var up = normalize(hair[first + 1u].xyz - hair[first].xyz);
  var lid = 0.;
  if (STUDIO && look.w==LASH && max(frame.sh[2].w,frame.sh[3].w)>.065) {
    let rootPos=hair[first+1u].xyz;
    let eyeSide=select(0u,1u,distance(rootPos,frame.eye[1].xyz)<distance(rootPos,frame.eye[0].xyz));
    lid=saturate(frame.sh[2u+eyeSide].w);
    let ex=normalize(frame.eye[1].xyz-frame.eye[0].xyz);
    let ey=normalize(cross(frame.gaze[eyeSide].xyz,ex));
    let forward=normalize(cross(ex,ey));
    p=vec4f(lashPoint(first,k,lid,ex,forward,ey),p.w);
    t=normalize(lashPoint(first,min(6u,k+1u),lid,ex,forward,ey)-
                lashPoint(first,max(1u,k-1u),lid,ex,forward,ey));
    up=normalize(mix(up,forward,smoothstep(.06,.53,lid)));
  }
  let to_eye = normalize(frame.camera.xyz - p.xyz);
  let key = key_at(p.xyz);
  let l = key.direction;

  // Azimuthal lobes: mirror reflection, light passing through, light bouncing inside (Karis, "Physically Based Hair Shading").
  let sl = dot(l, t);
  let sv = dot(to_eye, t);
  let cl = l - sl * t;
  let cv = to_eye - sv * t;
  let cos_phi = dot(cl, cv) / sqrt(dot(cl, cl) * dot(cv, cv) + 1e-4);
  let around = sqrt(saturate(0.5 + 0.5 * cos_phi));
  let color = look.rgb * fract(p.w);
  let mirror = 0.25 * around * 0.09 * lobe(sl + sv + 0.07, 0.14);
  let through = 1.6 * exp(-3.65 * cos_phi - 3.98) * sqrt(color) * lobe(sl + sv - 0.035, 0.25);
  let inside = exp(17.0 * cos_phi - 16.78) * color * lobe(sl + sv - 0.14, 0.3);
  // Light scattered between neighbouring hairs. Hairs stay lit a little beyond the terminator of the skin.
  let wrap = saturate(dot(up, l) * 0.5 + 0.5) * sqrt(saturate(1.0 - sl * sl));
  let day = smoothstep(-0.12, 0.12, dot(up, l));
  var sun = frame.sun_color.rgb * day * (color * wrap * 0.5 + (mirror + through + inside) * 1.5);

  if (STUDIO) {
    sun = frame.sun_color.rgb * day * (color * wrap * .66 + mirror * .62 + inside * .6);
  }
  let lash = STUDIO && look.w == LASH;
  // Extra coverage near the lash roots, tapering into separate fine tips.
  let spread = mix(1.08,.94,smoothstep(2.,6.,f32(k)))*(1.+.24*lid);
  let brow = STUDIO && look.w == BROW;
  let radius = floor(p.w) * 0.001 * frame.params.y * select(select(1.,1.14,brow),spread,lash);
  // The original portrait only needs fuzz along the outline. The root decides for the whole hair.
  let slant = abs(dot(up, normalize(frame.camera.xyz - hair[first].xyz)));
  var opacity = select(1.0, smoothstep(0.2, 0.1, slant), look.w == FUZZ);
  if (look.w == SHUT_LASH) { opacity = frame.sh[select(0, 1, distance(p.xyz, frame.eye[1].xyz) < distance(p.xyz, frame.eye[0].xyz))].w; }
  // Mostly mirrored sky, so less tinted than the light on skin.
  let fill = ambient(normalize(normalize(cv) + up));
  var sky = color * mix(fill, vec3f(dot(fill, vec3f(0.3, 0.5, 0.2))), 0.7);
  if (STUDIO && look.w != FUZZ) {
    // Let skin show through the thinner, more isolated hairs.
    opacity *= select(.83,.86*(1.-.38*smoothstep(2.,5.,f32(k))),lash);
    if (frame.sh[7].w > .5) {
      sun *= .21;
      opacity *= 1.09;
    }
    if (brow) {
      // Soft secondary reflection along the shaft, strongest over the
      // curved midsection. The skin remains visible at fine tips.
      let rim = lobe(sl + sv - .17,.29) * around * (.5+.5*wrap);
      // Stable cuticle variation, independent of the camera and expression.
      let seed = fract(f32((i*2654435761u)>>8u)/16777216.);
      let flash = select(1.,.32,frame.sh[7].w > .5);
      let gloss = (.006+.025*seed*seed) * lobe(sl+sv-.10*seed,.16+.15*seed);
      sun += frame.sun_color.rgb * day * flash * (gloss + (.004 + .040*sqrt(color)) * rim);
      sky += color * (.12+.82*seed) * mix(.4,1.,smoothstep(1.,3.,f32(k)));
      opacity *= mix(.91,.67,smoothstep(4.,6.,f32(k)));
      let axis = normalize(frame.eye[1].xyz-frame.eye[0].xyz);
      let base = hair[first+1u].xyz - .5*(frame.eye[0].xyz+frame.eye[1].xyz);
      opacity *= (.52+.48*smoothstep(11.,24.,abs(dot(base,axis))))*(1.-.30*smoothstep(45.,57.,abs(dot(base,axis))));
    }
    if (lash) {
      // The outside fan has more overlapping strands. Reduce coverage
      // there, using the root so the tip keeps its taper through a blink.
      let axis = normalize(frame.eye[1].xyz-frame.eye[0].xyz);
      let root = hair[first].xyz - .5*(frame.eye[0].xyz+frame.eye[1].xyz);
      opacity *= 1.-.25*smoothstep(35.,45.,abs(dot(root,axis)));
    }
    sky += select(vec3f(.44),vec3f(1.19,1.32,.93),lash) * color;
    if (frame.sh[7].w > .5) { sky *= .17; }
  }
  if (STUDIO && look.w == FUZZ) {
    // Translucent hairs also catch the flash over the face. Keep the
    // projected radius physical and let the existing coverage fade them.
    let rim = pow(1.0 - slant, 2.0);
    let sheen = lobe(sl + sv - .07, .42);
    let scatter = smoothstep(-.4,.4,dot(up,l));
    sky = sqrt(color) * fill * (.59 + .48 * rim);
    sun = sqrt(color) * frame.sun_color.rgb * scatter * (.48 + .67 * sheen + rim * .56);
    opacity = (.17 + .53 * smoothstep(2.,9.,frame.params.y)) * (.69 + .31 * rim);
  }

  var bleed = select(vec4f(0.0), vec4f(fill * vec3f(0.13, 0.03, 0.015) * saturate(dot(up, to_eye)), 8.0 * radius), look.w == SHUT_LASH);
  // Fade a narrow contact shadow into the lit skin between lash roots.
  if (brow) { bleed.a = 2.8 * radius * (1.-smoothstep(1.,5.,f32(k))); }
  if (lash) { bleed.a = 4.4 * radius * (1.-smoothstep(2.,5.,f32(k))); }
  // Integrate the narrow ribbons over a soft pixel footprint at portrait
  // distance. Preserve their energy and leave the rest of the face sharp.
  if (lash || brow) { bleed.r = select(.35,.03,frame.sh[7].w > .5)*(1.-smoothstep(3.,9.,frame.params.y)); }
  let from_middle = (f32(v & 1u) * 2.0 - 1.0) * (radius + 0.5 + bleed.a + select(0.,bleed.r,STUDIO));
  let pos = p.xyz + normalize(cross(t, to_eye)) * (from_middle / frame.params.y);
  var clip = frame.view_proj * vec4f(pos, 1.0);
  if (opacity == 0.0) { clip = vec4f(0.0, 0.0, -1.0, 1.0); }
  return Varyings(clip, vec4f(sky, radius), vec4f(sun * key.gain, opacity), vec4f(p.xyz, from_middle), up, bleed);
}

fn lobe(x: f32, width: f32) -> f32 {
  return exp(-0.5 * x * x / (width * width)) / (2.5066 * width);
}

@fragment fn fs(in: Varyings) -> SceneOut {
  let lit = sun_shadow(in.pos_side.xyz + in.root_normal, in.root_normal);
  // Share of the pixel that the hair covers, so hairs thinner than a pixel fade out evenly. The limits matter on partly covered pixels,
  // where multisampling evaluates the inputs a little outside the ribbon.
  let from_middle = abs(in.pos_side.w);
  let halfPixel = .5 + select(0.,in.bleed.r,STUDIO);
  let alpha = saturate(min(in.sky.a + halfPixel - from_middle, 2.0 * in.sky.a)/(2.*halfPixel)) * saturate(in.sun.a);
  let shaded = 0.4 * saturate(in.sun.a) * min(in.bleed.a, 1.0) * saturate((in.sky.a + 0.5 + in.bleed.a - from_middle) / (in.bleed.a + 0.5));
  let side = min(from_middle / max(in.sky.a, 0.5), 1.0);
  let round = 0.45 + 0.7 * sqrt(1.0 - side * side);
  let occlude = select(max(alpha, shaded), 0., STUDIO);
  let coverage = alpha + select(0., .135*shaded*(1.-alpha), STUDIO);
  let tint = select(in.bleed.rgb,vec3f(0.),STUDIO);
  return SceneOut(vec4f((max(in.sky.rgb + in.sun.rgb * lit, vec3f(0.0)) * round - tint) * alpha, coverage), vec4f(0.0, 0.0, 0.0, occlude));
}
