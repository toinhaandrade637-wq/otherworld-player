// Copyright (C) 2026 David Dalcu. Part of super-real, AGPL-3.0 with a credit clause, see NOTICE.
// Changed for Lin Xu: optical centre, corneal depth, pupil, iris pigment, slit and waterline.
// Eyeballs, and what the lids carry over them: shade, the pink inner corner and tears. The mesh only supplies coverage: the
// cornea, iris and pupil are ray traced from frame.eye and frame.gaze. Colors come from eye_tex.
struct Varyings {
  @builtin(position) clip: vec4f,
  @location(0) pos: vec3f,
  @location(1) normal: vec3f,
  @location(2) uv: vec2f,
  @location(3) @interpolate(flat) side: u32,
  @location(4) @interpolate(flat) kind: u32,
  @location(5) rest_x: f32,
}

// mm along the gaze from the eye center. The cornea is a tighter sphere set into the eyeball.
const EYE_RADIUS = 14.819;
const CORNEA_RADIUS = 8.47525;
const CORNEA_CENTER = 7.98805;
const LIMBUS = 13.77;  // depth where the two spheres meet
const IRIS = 13.24575;     // depth of the iris plane
const F0 = 0.025;
// Layout of eye_tex.
const PUPIL = 1.2;
const IRIS_RADIUS = 5.29;
const IRIS_TILE = 6.5;
const WHITE_TILE = 1.04;
const MIRROR = vec2f(100.0, 60.0); // degrees
const GLARE = 80.0;

const SHADE = 1u;
const FLESH = 2u;

@vertex fn vs(@location(0) pos: vec3f, @location(1) normal: vec3f, @location(2) uv: vec2f, @location(3) ao_aux: vec2f) -> Varyings {
  let side = u32(distance(pos, frame.eye[1].xyz) < distance(pos, frame.eye[0].xyz));
  let kind = u32(ao_aux.y + 0.5);
  var p = pos;
  if (STUDIO && kind == 5u) {
    // Clear the moving cornea along the view ray so the sheet still
    // projects exactly onto its lid edges in oblique views.
    p += normalize(frame.camera.xyz - p) * (1.1 * (1. - smoothstep(.24,.47,abs(uv.x-.5))));
  }
  if (STUDIO && kind == 7u) {
    // Keep the meniscus on top of its lower lid without widening the strip.
    p += normalize(frame.camera.xyz-p)*.24;
  }
  if (kind == SHADE) { // lay the sheet onto the eye, wherever it looks
    let d = normalize(pos - frame.eye[side].xyz);
    let c = dot(d, frame.gaze[side].xyz);
    let q = CORNEA_RADIUS * CORNEA_RADIUS - CORNEA_CENTER * CORNEA_CENTER * (1.0 - c * c);
    p = frame.eye[side].xyz + d * (max(EYE_RADIUS, CORNEA_CENTER * c + sqrt(max(q,0.))) + 0.08);
  }
  return Varyings(frame.view_proj * vec4f(p, 1.0), p, normal, uv, side, kind, ao_aux.x);
}

// `at` runs from -1 to 1 across a tile, y up. `size` = tile size in mm on the surface, which picks the mip level, `sharpen` levels finer.
fn tile(index: vec2f, at: vec2f, size: f32, sharpen: f32) -> vec3f {
  let uv = (index + clamp(at, vec2f(-0.98), vec2f(0.98)) * vec2f(0.5, -0.5) + 0.5) * 0.5;
  return textureSampleLevel(eye_tex, samp, uv, log2(512.0 / (size * frame.params.y)) - sharpen).rgb;
}
// What a wet surface mirrors. A tighter curve squeezes more of the surroundings into a millimetre.
fn mirrored(r: vec3f, radius: f32) -> vec3f {
  let at = vec2f(atan2(r.x, r.z), asin(clamp(r.y, -1.0, 1.0))) * 57.29578 / MIRROR;
  return GLARE * tile(vec2f(1.0), at, radius * 1.75, 1.4);
}
fn fresnel(nv: f32) -> f32 {
  return F0 + (1.0 - F0) * pow(1.0 - nv, 5.0);
}

// Compact studio flash reflected by the corneal dome. Filter its angular
// extent over a pixel to retain the catchlight at portrait distance.
fn flash(n: vec3f, v: vec3f, l: vec3f, radius: f32, side: u32) -> vec3f {
  // Evaluate the off-axis softbox on the unit sphere. Its small bright
  // core sits clear of the upper lash shadow. A wider, dim diffuser gives
  // the return a feathered edge even on a subpixel corneal highlight.
  let bias = select(vec3f(1.06,-.96,0.),vec3f(1.16,-.90,0.),side==1u);
  let source = normalize(l+bias*(2./CORNEA_RADIUS));
  let delta = (reflect(-v,n)-source)*(.5*radius);
  let blur = fwidth(delta);
  let extent = vec2f(.192,.153);
  let variance = extent*extent + .18*blur.xy*blur.xy;
  let profile = exp(-dot(delta.xy/variance,delta.xy)-3.5*delta.z*delta.z);
  let core = profile*extent.x*extent.y*inverseSqrt(variance.x*variance.y);
  let rim = delta-vec3f(-.29,.16,0.);
  let halo = exp(-dot(rim,rim)*3.65);
  let soft = delta + vec3f(.53,.04,0.);
  let window = exp(-dot(soft*vec3f(.54,2.7,1.5),soft));
  return vec3f(.94,.98,1.)*(select(2.74,3.19,side==1u)*core+.052*halo+.011*window);
}

@fragment fn fs(in: Varyings) -> SceneOut {
  let gaze = normalize(frame.gaze[in.side].xyz);
  let axis = normalize(frame.eye[1].xyz - frame.eye[0].xyz);
  let right = select(normalize(cross(vec3f(0.,1.,0.),gaze)), normalize(axis - dot(axis,gaze)*gaze), STUDIO);
  let up = cross(gaze, right);
  // Per-eye registration in the rotating frame. The rest gaze is +z.
  // Measured openings centre below the bone pivot. Keeping this physical
  // offset during eye turns avoids a rising or wandering entrance pupil.
  // The rig already solves binocular convergence. A second per-eye
  // horizontal correction here would move the pupil off its optical axis.
  let center = frame.eye[in.side].xyz - .59*up;
  let pupil = clamp(frame.gaze[in.side].w * select(.692,.676,in.side==1u),1.36,3.37);
  let radius = CORNEA_RADIUS;
  let v = normalize(frame.camera.xyz - in.pos);
  let oblique = 1.-saturate(dot(gaze,v));
  let irisRadius = IRIS_RADIUS-.04*oblique;
  let key = key_at(in.pos);
  let l = key.direction;

  // Where the view ray enters the cornea sphere.
  let p = in.pos - center;
  let o = p - gaze * CORNEA_CENTER;
  let b = dot(o, v);
  let reach = b * b - dot(o, o) + radius * radius;
  let hit = o + v * (sqrt(max(reach, 0.0)) - b);
  let height = dot(hit, gaze) + CORNEA_CENTER;
  let clear = select(0.0, smoothstep(LIMBUS - 0.55, LIMBUS + 0.35, height), reach > 0.0);

  let n_white = normalize(in.pos - frame.eye[in.side].xyz);
  let n = normalize(mix(n_white, hit / radius, clear));
  let nv = saturate(dot(n, v));

  let visibility = sun_shadow(in.pos, n_white);
  let sunlit = visibility * key.gain;

  let q = vec2f(dot(n_white, right) * (f32(in.side) * 2.0 - 1.0), dot(n_white, up));
  let white = tile(vec2f(0.0, 1.0), q / WHITE_TILE, 2.0 * WHITE_TILE * EYE_RADIUS, 0.6);
  let white_light = white * (ambient(n_white) + frame.sun_color.rgb * (sunlit * saturate(dot(n_white, l) * 0.7 + 0.3) * 0.8));

  // Iris, seen through the cornea. The pupil squeezes the baked pattern outward.
  let bent = refract(-v, hit / radius, 1.0 / 1.336);
  let enter = hit + gaze * CORNEA_CENTER;
  // The root of the iris recedes into the ciliary body. Correct the
  // plane intersection once at its rim so the limbus still has depth
  // in profile, while a ray through the aperture keeps its focal plane.
  let slope = bent / min(dot(bent, gaze), -.1);
  let flatHit = enter + slope*(IRIS-height);
  let root = smoothstep(3.9,6.3,length(flatHit-gaze*IRIS));
  let deep = flatHit - slope*(.32*root);
  let at = vec2f(dot(deep, right), dot(deep, up));
  let r = length(at);
  let inner = 1.93;
  let baked = max(inner + (r - pupil) * (irisRadius - inner) / (irisRadius - pupil), 0.0);
  let iris = tile(vec2f(f32(in.side), 0.0), at * (baked / max(r, 0.01) / IRIS_TILE), 2.0 * IRIS_TILE, select(.6,.91,STUDIO));
  let aperture = smoothstep(pupil - 0.2, pupil + 0.15, r);
  // The cornea focuses the sun onto the far side of the iris.
  let across = vec2f(dot(l, right), dot(l, up));
  let caustic = smoothstep(-0.2, 1.0, dot(at, -across) / IRIS_RADIUS) * 2.5 * saturate(dot(gaze, l) + 0.35);
  var iris_light = iris * aperture * (ambient(gaze) + frame.sun_color.rgb * (sunlit * (0.25 * saturate(dot(gaze, l)) + caustic)));

  var white_color = white_light;
  var irisMask = smoothstep(IRIS_RADIUS + 0.5, IRIS_RADIUS - 0.5, r);
  if (STUDIO) {
    let scatter = smoothstep(-.30, .83, dot(-across,at)/irisRadius);
    let fill = ambient(gaze) + frame.sun_color.rgb * sunlit * saturate(dot(gaze,l)) * (.26 + .31*saturate(-at.y/irisRadius) + .46*scatter);
    // Dark umber stroma. Keep the collarette and the thin, dense limbal
    // pigment distinct even when the portrait is sampled at two pixels/mm.
    let annulus = 1.-.54*smoothstep(irisRadius-.96,irisRadius-.18,r);
    let amber = smoothstep(.08,.83,dot(at,vec2f(-.46,-.89))/irisRadius);
    let stroma = iris * fill * vec3f(.575,.294,.225) * annulus *
                 mix(vec3f(.94),vec3f(1.25,1.18,1.07),amber);
    let pupilLight = vec3f(.00116,.00068,.00045)*(.72+.92*ambient(gaze));
    iris_light = mix(pupilLight,stroma,aperture);
    irisMask = 1. - smoothstep(irisRadius-.53,irisRadius+.47,r);
    // The temple side sits in shadow. Anchor the falloff to the eye
    // sockets so that it stays put when the character looks around.
    let inward = normalize(frame.eye[1u-in.side].xyz - center);
    let nasal = smoothstep(-.52,.62,dot(n_white,inward));
    let facing = saturate(dot(n_white,v));
    let edge = 1.-smoothstep(.26,.86,facing);
    white_color *= mix(vec3f(1.12,1.095,1.14),vec3f(1.02,.937,.95),nasal)
                 * mix(vec3f(1.),vec3f(.81,.71,.72),edge);
    white_color += vec3f(.017,.009,.009)*edge;
    // Reduce the scleral albedo in the upper fornix. The separate
    // fitted occlusion sheet follows the lid as it closes.
    let toLid = 1.-smoothstep(-.27,.22,q.y);
    let shadeFromBrow = .57 + .47*toLid;
    // Side lighting from the key rolls across the bridge of the nose.
    let socket = select(.79,.98,in.side==1u);
    white_color *= socket*(1.+.19*oblique);
    iris_light *= socket;
    white_color *= vec3f(.735,.713,.696)*shadeFromBrow;
    iris_light *= vec3f(.97,.959,.948)*(1.+.21*oblique);
  }
  // Reject a hit on a projected extension of the optical sphere. A
  // refracted pupil is visible only through the front corneal cap and
  // always uses the same coverage as its surrounding iris.
  let cap = smoothstep(.745,.833,dot(n_white,gaze));
  let lens = cap*smoothstep(LIMBUS-1.12,LIMBUS-.58,height)*f32(reach>0.);
  let body = mix(white_color, iris_light, irisMask*lens);
  let f = fresnel(select(nv,max(.39,nv),STUDIO));
  var wet = mirrored(reflect(-v, n), mix(EYE_RADIUS, CORNEA_RADIUS, clear)) * f
    + min(frame.sun_color.rgb * sunlit * ggx(n, v, l, 0.12, vec3f(F0)), vec3f(12.0));
  if (STUDIO) {
    // At oblique angles the flash can land on the wet sclera.
    let lamp = catch_at(in.pos);
    let power = select(1.,lamp.gain,frame.sh[6].w > 0.);
    // The near-axis lamp has its own incidence. The directional key's
    // shadow only partially clips it. The moving lid layer below supplies
    // the final contact shadow. A low-level sky return rolls off on turns.
    let mirror = reflect(-v,n);
    let sky = smoothstep(-.22,.58,mirror.y)*smoothstep(.19,.86,mirror.z);
    let coat = vec3f(.0042,.0052,.0063)*sky + vec3f(.00032,.00034,.0004);
    let glint = flash(n,v,lamp.direction,mix(EYE_RADIUS,radius,clear),in.side);
    wet = coat + glint*(.48+.52*visibility)*power*(.065+.765*clear);
  }
  return SceneOut(vec4f(body * (1.0 - f) + wet, 1.0), vec4f(0.0));
}

// Light left on the eye `mm` below the upper lid, `along` from the outer to the inner corner. The colors in eye_tex are divided by the same.
fn shade(mm: f32, along: f32) -> f32 {
  return pow(saturate(mm / 5.0), 1.5) * (0.5 + 0.5 * smoothstep(0.0, 0.28, along));
}

// Studio tear film fitted to Lin Xu. The four curved wet patches share a local
// coordinate system with the sculpted inner corner on each side.
fn meniscus(in: Varyings, footprint: vec3f) -> vec3f {
  let side = in.side == 1u;
  let s = select(-1.,1.,side);
  let rest = vec2f(in.rest_x,in.uv.y);
  let origin = select(vec2f(-21.26,-4.23),vec2f(21.43,-4.21),side);
  let view = normalize(frame.camera.xyz-in.pos);
  let lamp = catch_at(in.pos);
  let h = normalize(view+select(frame.sun_dir.xyz,lamp.direction,frame.sh[6].w > 0.));
  let axis = normalize(frame.eye[1].xyz-frame.eye[0].xyz);
  let slope = vec2f(s*dot(h,axis),h.y)/max(.37,h.z);
  var p = (rest-origin)*vec2f(s,1.);
  p += vec2f(.024*sin(6.7*p.x+10.2*p.y+s),.029*sin(7.9*p.x)+.015*sin(18.7*p.y));
  let patches = array(vec4f(-.8,-.01,1.35,.90),vec4f(.46,-.135,1.26,.91),
                      vec4f(-.26,1.19,.99,.88),vec4f(1.62,.03,.85,.78));
  let lobes = array(vec3f(.145,.08,.53),vec3f(.08,.18,1.15),vec3f(.28,.11,.72),vec3f(.18,.04,.62));
  var light = 0.;
  for (var i=0u;i<4u;i++) {
    let local = (p-patches[i].xy)/patches[i].zw;
    let delta = local+lobes[i].xy-slope;
    let blur = .29 * footprint.xy/patches[i].zw;
    let variance = vec2f(.251*.251,.219*.219)+blur*blur;
    let response = exp(-dot(delta/variance,delta))*.251*.219*inverseSqrt(variance.x*variance.y);
    light += response*lobes[i].z*(1.-smoothstep(.33,1.58,dot(local,local)));
  }
  let sparkle = .75+.21*sin(14.4*p.x+5.7*p.y)*sin(11.*p.y-s)+.11*sin(p.y*6.4+p.x*8.);
  let bed = p*vec2f(.68,1.67);
  let fold = (p-vec2f(1.47,.72))/vec2f(.26,.64);
  let arc = fold.x+.42*fold.y*fold.y-slope.x;
  let petal = (p-vec2f(.94,1.22))*vec2f(2.75,3.8)-slope;
  let bulb = (p-vec2f(.68,.53))*vec2f(.48,.83);
  var corner = light*select(1.,lamp.gain,frame.sh[6].w > 0.)*vec3f(1.,.85,.77)*sparkle*select(.43,.88,side);
  corner += vec3f(.119,.032,.019)*exp(-dot(bed,bed)) + vec3f(.084,.051,.041)*exp(-arc*arc-fold.y*fold.y);
  corner += vec3f(.24,.18,.16)*exp(-dot(petal,petal));
  corner *= 1.-.33*smoothstep(.22,.74,abs(slope.x));
  corner += vec3f(.081,.022,.015)*exp(-dot(bulb,bulb))*(.78+.21*sparkle);

  // The lower strip has its own U range on each side. Filter the thin
  // moving return to preserve energy when it is narrower than one pixel.
  let span = select(.0281,.0317,side);
  let band = (in.uv.x-select(.13354,.38305,side))/span;
  let along = abs(rest.x);
  let t = along-31.45;
  let edge = smoothstep(20.3,23.5,along)*(1.-smoothstep(40.9,45.1,along));
  let waves = sin(vec4f(1.79,4.63,7.13,.83)*t+vec4f(.44,1.2,-2.16,-.51)*s);
  let curve = .069*t+.047*waves.x+.023*waves.y;
  let focus = exp(-pow(abs((curve-slope.x)/.237),2.));
  let v = band-.60+.042*waves.w+.018*waves.x+.015*waves.y-.14*(slope.y-.12);
  let blur = .33*footprint.z/span;
  let width = sqrt(.127*.127+blur*blur);
  let rim = .127/width*exp(-v*v/(width*width));
  let broken = saturate(.64+.25*waves.w+.23*waves.x+.17*waves.y+.12*waves.z);
  let center = t+select(.48,.36,side)-10.6*slope.x;
  let bead = exp(-center*center/.102-slope.x*slope.x/.17);
  let film = edge*(rim*((.12+.89*focus)*broken+1.25*bead)+.018*exp(-v*v/.10));
  return smoothstep(.08,.71,h.z)*(.69*corner+vec3f(.83,.86,.87)*film);
}

// Additive water film and premultiplied lid occlusion.
@fragment fn fs_tear(in: Varyings) -> SceneOut {
  let footprint = fwidth(vec3f(in.rest_x,in.uv.yx));
  if (STUDIO && in.kind == 7u) {
    let open = 1. - frame.sh[in.side].w;
    return SceneOut(vec4f(meniscus(in,footprint)*open,0.),vec4f(0.));
  }
  if (in.kind == 5u) {
    // The studio occlusion sheet already moves with both lids. v is
    // distance between the lid edges and u runs from temple to tear duct.
    let top = 1. - smoothstep(.024,.568,in.uv.y);
    let outer = 1. - smoothstep(.015,.325,in.uv.x);
    let inner = smoothstep(.715,.983,in.uv.x);
    let base = smoothstep(.795,1.,in.uv.y);
    let cover = 1.-(.989-.795*top)*(1.-.57*outer)*(1.-.69*inner)*(1.-.26*base);
    // At grazing angles the upper edge folds behind the lower one.
    // Suppress the overlay there before it projects over the skin.
    let view = normalize(frame.camera.xyz-in.pos);
    let facing = smoothstep(.045,.55,dot(view,normalize(in.normal)));
    let dark = cover*(1.-frame.sh[in.side].w)*facing;
    let bounce = mix(vec3f(.0016,.0008,.0006),vec3f(.128,.046,.036),inner);
    return SceneOut(vec4f(bounce*dark,dark),vec4f(0.));
  }
  if (in.kind == SHADE) {
    let dark = 1.0 - shade(in.uv.y, in.uv.x);
    let bounce = vec3f(0.0035, 0.0018, 0.0008) * smoothstep(0.0, 1.0, in.uv.y); // from the skin around
    return SceneOut(vec4f(bounce * dark, dark), vec4f(vec3f(0.0), dark));
  }
  let open = 1.0 - frame.sh[in.side].w; // closed lids hide the wet edge, and only the lashes show
  let v = normalize(frame.camera.xyz - in.pos);
  let n = normalize(in.normal);
  // The bright sky he faces, as one soft spot: the curves are too small for a picture of it.
  let facing = saturate(dot(n, normalize(v + vec3f(0.24, 0.34, 0.9))));
  let key = key_at(in.pos);
  let gloss = frame.sh[0].rgb * (1.5 * exp((facing - 1.0) * 9.0)) + min(frame.sun_color.rgb * (key.gain * sun_shadow(in.pos, n) * ggx(n, v, key.direction, 0.2, vec3f(F0))), vec3f(8.0));
  if (in.kind == FLESH) {
    let cover = 0.85 * open * smoothstep(0.0, 0.9, in.uv.y);
    let color = vec3f(0.36, 0.26, 0.27) * ambient(n) * (0.4 + 0.6 * smoothstep(0.0, 0.3, in.uv.x)) + gloss * 0.05;
    return SceneOut(vec4f(color * cover, cover), vec4f(vec3f(0.0), cover));
  }
  let film = open * smoothstep(0.0, 0.3, in.uv.y);
  return SceneOut(vec4f(gloss * film * in.uv.x, 0.12 * film), vec4f(vec3f(0.0), 0.12 * film));
}
