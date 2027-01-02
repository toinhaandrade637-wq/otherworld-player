// Copyright (C) 2026 David Dalcu. Part of super-real, AGPL-3.0 with a credit clause, see NOTICE.
// Changed for Zhou Zhizhi: optical centre, corneal depth, pupil, iris pigment, slit and waterline.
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
const IRIS_RADIUS = 6.095;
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
fn windowAxis(l: vec3f) -> vec3f {
  return normalize(vec3f(.768*l.x-.64*l.z,l.y,.64*l.x+.768*l.z)
                   + vec3f(-.19,.08,0.));
}
fn flash(n: vec3f, v: vec3f, l: vec3f, radius: f32) -> vec3f {
  // The portrait shows one window above and to camera left. Both eyes
  // see this same source from different positions and through their
  // own upper lid. Resolve its footprint in the plane of the light.
  let source = windowAxis(l);
  let delta = (reflect(-v,n)-source)*(.5*radius);
  let u = normalize(cross(vec3f(.115,1.,0.),source));
  let xy = vec2f(dot(delta,u),dot(delta,cross(source,u)));
  let blur = fwidth(xy);
  let extent = vec2f(.236,.306);
  let variance = extent*extent + .18*blur*blur;
  let profile = exp(-dot(xy/variance,xy));
  let core = profile*extent.x*extent.y*inverseSqrt(variance.x*variance.y);
  let diffuser = xy + vec2f(.24,.08);
  let halo = exp(-dot(diffuser*vec2f(.93,2.24),diffuser));
  // A weaker high fill stays tied to the light rig during orbit.
  let fillRay = normalize(l+vec3f(.234,.37,0.));
  let dFill = (reflect(-v,n)-fillRay)*(.5*radius);
  let area = .050+.113*dot(blur,blur);
  let fillSpot = .0145/area*exp(-dot(dFill,dFill)/area);
  return vec3f(.98,.98,1.)*((2.54*core+.086*halo)*exp(-.42*dot(delta,delta))+fillSpot);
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
  let center = frame.eye[in.side].xyz - 1.01*up;
  let pupil = clamp(frame.gaze[in.side].w * select(.668,.661,in.side==1u),1.36,3.18);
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
  // Project the entrance pupil on the viewing meridian when the
  // ray approaches tangency, adapted to Zhou Zhizhi's 14.819 mm eyeball.
  let incidence=dot(v,gaze);
  let grazing=1.-smoothstep(.17,.77,incidence);
  let direction=vec2f(dot(v,right),dot(v,up));
  let sine=max(.0001,length(direction));
  let meridian=direction/sine;
  let pos=vec2f(dot(p,right),dot(p,up));
  let meridianHit=dot(pos,meridian);
  let tangential=meridianHit*incidence-(dot(p,gaze)-(IRIS-.28))*sine;
  let spread=sqrt(incidence*incidence+.277*sine*sine);
  let projected=pos+meridian*(tangential/spread-meridianHit);
  let at = mix(vec2f(dot(deep, right), dot(deep, up)),projected,grazing);
  let r = length(at);
  let inner = 1.93;
  let baked = max(inner + (r - pupil) * (irisRadius - inner) / (irisRadius - pupil), 0.0);
  let iris = tile(vec2f(f32(in.side), 0.0), at * (baked / max(r, 0.01) / IRIS_TILE), 2.0 * IRIS_TILE, select(.6,.91,STUDIO));
  let fringe = sqrt(.046 + .17*pow(fwidth(r),2.));
  let aperture = smoothstep(pupil - fringe, pupil + fringe, r);
  // The cornea focuses the sun onto the far side of the iris.
  let across = vec2f(dot(l, right), dot(l, up));
  let caustic = smoothstep(-0.2, 1.0, dot(at, -across) / IRIS_RADIUS) * 2.5 * saturate(dot(gaze, l) + 0.35);
  var iris_light = iris * aperture * (ambient(gaze) + frame.sun_color.rgb * (sunlit * (0.25 * saturate(dot(gaze, l)) + caustic)));

  var white_color = white_light;
  var irisMask = smoothstep(IRIS_RADIUS + 0.5, IRIS_RADIUS - 0.5, r);
  if (STUDIO) {
    let scatter = smoothstep(-.30, .83, dot(-across,at)/irisRadius);
    let indirect = ambient(gaze);
    let fill = indirect + frame.sun_color.rgb * sunlit * saturate(dot(gaze,l)) * (.26 + .31*saturate(-at.y/irisRadius) + .46*scatter);
    // The atlas contains the limbal pigment. Filter the boundary with
    // the translucent sclera once, without a second opaque outline.
    // Diffuse light entering from above also reaches the far iris in
    // the key shadow. Concentrate it on the inner folds of the stroma,
    // in the same radial coordinate as the dilating pigment texture.
    let amber = smoothstep(-.13,.79,dot(at,-across-vec2f(0.,.65))/irisRadius);
    let collar = exp(-pow(abs(baked-2.96)/.86,2.));
    // The far stroma receives a broad arc of refracted key light. Weight
    // the existing crypts and fibres so it never draws a luminous ring.
    let causticBand = exp(-pow(abs(baked-3.98)/1.26,2.));
    let returnLight = indirect*(.37+1.18*collar)*(.44+.87*amber);
    let focused = frame.sun_color.rgb*key.gain*(.18+.62*visibility)
                  *causticBand*amber*saturate(dot(gaze,l));
    let stroma = iris * (fill + returnLight + focused) * vec3f(.922,.737,.722) *
                 mix(vec3f(.98),vec3f(1.15,1.077,1.038),amber);
    let pupilLight = vec3f(.0051,.0036,.0032)*(.68+.93*indirect);
    iris_light = mix(pupilLight,stroma,aperture);
    let transition = .58 + .85*fringe;
    irisMask = 1. - smoothstep(irisRadius-transition,irisRadius+transition,r);
    // The temple side sits in shadow. Anchor the falloff to the eye
    // sockets so that it stays put when the character looks around.
    let inward = normalize(frame.eye[1u-in.side].xyz - center);
    let nasal = smoothstep(-.52,.62,dot(n_white,inward));
    let facing = saturate(dot(n_white,v));
    let edge = 1.-smoothstep(.31,.89,facing);
    white_color *= mix(vec3f(1.12,1.095,1.14),vec3f(1.02,.937,.95),nasal)
                 * mix(vec3f(1.),vec3f(.81,.71,.72),edge);
    white_color += vec3f(.017,.009,.009)*edge;
    // Reduce the scleral albedo in the upper fornix. The separate
    // fitted occlusion sheet follows the lid as it closes.
    let toLid = 1.-smoothstep(-.27,.22,q.y);
    let shadeFromBrow = .565 + .478*toLid;
    // Side lighting from the key rolls across the bridge of the nose.
    let socket = select(.986,.911,in.side==1u);
    white_color *= socket*(1.+.19*oblique);
    iris_light *= socket;
    // Conjunctiva grows warmer toward the canthi. Keep the cooler
    // translucency along the lateral edge of the limbus.
    let roll = smoothstep(.31,.76,abs(q.x));
    let ring = exp(-pow(abs(r-irisRadius-.31)/1.12,2.));
    white_color *= vec3f(.944,.921,.918)*shadeFromBrow
        * (1.-roll*vec3f(.035,.101,.105)-ring*vec3f(.246,.179,.137));
    white_color += roll*vec3f(.016,.005,.004);
    // Light transmitted from the opposite side of the corneoscleral
    // junction survives the bridge and upper lid shadows.
    white_color += indirect*vec3f(.086,.089,.093)*toLid*(1.-.56*roll);
    iris_light *= .79+.28*smoothstep(-.11,.34,-q.y);
    iris_light *= vec3f(.773,.679,.677)*(1.+.187*oblique);
  }
  // Reject a hit on a projected extension of the optical sphere. A
  // refracted pupil is visible only through the front corneal cap and
  // always uses the same coverage as its surrounding iris.
  let cap = smoothstep(.745,.833,dot(n_white,gaze));
  let lens = cap*smoothstep(LIMBUS-1.12,LIMBUS-.58,height)*f32(reach>0.);
  let front=smoothstep(LIMBUS-4.6,LIMBUS-1.55,dot(p,gaze))*smoothstep(-.34,-.02,incidence);
  let nearEye=smoothstep(.45,.98,dot(v,axis)*select(-1.,1.,in.side==1u));
  let sideKey=nearEye*grazing*smoothstep(.29,.92,dot(v,l));
  let upper=smoothstep(-.46,.2,dot(n_white,up));
  white_color*=1.18+.21*sideKey-.28*grazing*upper;
  iris_light*=.83+.63*sideKey*aperture-.18*grazing*upper;
  let body = mix(white_color, iris_light, irisMask*mix(lens,front,grazing));
  let f = fresnel(select(nv,max(.39,nv),STUDIO));
  var wet = mirrored(reflect(-v, n), mix(EYE_RADIUS, CORNEA_RADIUS, clear)) * f
    + min(frame.sun_color.rgb * sunlit * ggx(n, v, l, 0.12, vec3f(F0)), vec3f(12.0));
  if (STUDIO) {
    // At oblique angles the flash can land on the wet sclera.
    let lamp = catch_at(in.pos);
    let power = select(1.,lamp.gain,frame.sh[6].w > 0.);
    // The window has its own incidence. The directional key's
    // shadow only partially clips it. The moving lid layer below supplies
    // the final contact shadow. A low-level sky return rolls off on turns.
    let mirror = reflect(-v,n);
    let sky = smoothstep(-.35,.45,mirror.y)*smoothstep(.19,.86,mirror.z);
    let filmFresnel = min(1.86,f/F0);
    let coat = (vec3f(.0062,.0068,.0081)*sky + vec3f(.00071,.00063,.00062))*filmFresnel;
    let glint = flash(n,v,lamp.direction,mix(EYE_RADIUS,radius,clear));
    // A soft rectangular return shares the direction of the movable
    // catchlight. Keep the lower dome transparent over the brown iris.
    let panelDir=windowAxis(lamp.direction);
    let panelU=normalize(cross(vec3f(.115,1.,0.),panelDir));
    let panelV=cross(panelDir,panelU);
    let window=vec2f(dot(mirror,panelU),dot(mirror,panelV));
    let distanceToPane=length(max(abs(window)-vec2f(.114,.085),vec2f(0.)));
    let windowLight=exp(-126.*distanceToPane*distanceToPane)*smoothstep(.75,.94,dot(mirror,panelDir));
    let mullion=.33+.67*smoothstep(.001,.034,abs(window.x+.046));
    let softPane=.264*mullion*windowLight*(.19+.81*clear)*filmFresnel*power;
    // The far corner of the panel is screened by the lowered lid.
    let panelVisibility = select(.98,.8,in.side==1u)*(1.-.29*frame.sh[in.side].w);
    wet = coat + panelVisibility*(vec3f(.84,.934,1.)*softPane + glint*(.57+.39*visibility)*power*(.067+.93*clear)*(1.-grazing*(.24+.40*upper)));
  }
  return SceneOut(vec4f(body * (1.0 - f) + wet, 1.0), vec4f(0.0));
}

// Light left on the eye `mm` below the upper lid, `along` from the outer to the inner corner. The colors in eye_tex are divided by the same.
fn shade(mm: f32, along: f32) -> f32 {
  return pow(saturate(mm / 5.0), 1.5) * (0.5 + 0.5 * smoothstep(0.0, 0.28, along));
}

// Studio tear film fitted to Zhou Zhizhi. The four curved wet patches share a local
// coordinate system with the sculpted inner corner on each side.
fn meniscus(in: Varyings, footprint: vec3f) -> vec3f {
  let side = in.side == 1u;
  let s = select(-1.,1.,side);
  let rest = vec2f(in.rest_x,in.uv.y);
  // Centre on the wet sheet at its sixth inner sample. The lower
  // margin slopes toward the nose, more steeply on the second eye.
  let origin = select(vec2f(-19.41,-4.92),vec2f(19.98,-5.03),side);
  let view = normalize(frame.camera.xyz-in.pos);
  let lamp = catch_at(in.pos);
  let h = normalize(view+select(frame.sun_dir.xyz,lamp.direction,frame.sh[6].w > 0.));
  let axis = normalize(frame.eye[1].xyz-frame.eye[0].xyz);
  let slope = vec2f(s*dot(h,axis),h.y)/max(.37,h.z);
  var p = (rest-origin)*vec2f(s,1.);
  p.y -= select(.415,.529,side)*clamp(p.x,-2.4,1.15);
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
  let petal = (p-vec2f(.94,.43))*vec2f(2.75,3.8)-slope;
  let bulb = (p-vec2f(.68,.53))*vec2f(.48,.83);
  var corner = light*select(1.,lamp.gain,frame.sh[6].w > 0.)*vec3f(1.,.85,.77)*sparkle*select(.74,.51,side);
  corner += vec3f(.047,.017,.012)*exp(-dot(bed,bed)) + vec3f(.084,.051,.041)*exp(-arc*arc-fold.y*fold.y);
  corner += vec3f(.089,.066,.057)*exp(-dot(petal,petal));
  corner *= 1.-.33*smoothstep(.22,.74,abs(slope.x));
  corner += vec3f(.048,.019,.014)*exp(-dot(bulb,bulb))*(.78+.21*sparkle);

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
  let width = sqrt(.102*.102+blur*blur);
  let rim = .102/width*exp(-v*v/(width*width));
  let broken = saturate(.64+.25*waves.w+.23*waves.x+.17*waves.y+.12*waves.z);
  let center = t+select(.48,.36,side)-10.6*slope.x;
  let bead = exp(-center*center/.102-slope.x*slope.x/.17);
  let film = edge*(rim*((.155+.65*focus)*broken+.58*bead)+.033*exp(-v*v/.10));
  return smoothstep(.08,.71,h.z)*(.235*corner+vec3f(1.26,1.18,1.14)*film);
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
    let top = 1. - smoothstep(.015,.428,in.uv.y);
    let outer = 1. - smoothstep(.074,.34,in.uv.x);
    // Preserve a small warm pad between the two lids. Pull the
    // surrounding penumbra away from the inner edge of the sclera.
    let inner = smoothstep(.752,.982,in.uv.x-.015*top);
    let caruncle = smoothstep(.827,.943,in.uv.x-.024*top);
    let cushion = sin(3.141593*saturate(in.uv.y));
    let base = smoothstep(.736,1.,in.uv.y);
    let lidCover = 1.-(.987-.887*top)*(1.-.748*outer)*(1.-.536*inner)*(1.-.247*base);
    let cover = mix(lidCover,.936,caruncle);
    // At grazing angles the upper edge folds behind the lower one.
    // Suppress the overlay there before it projects over the skin.
    let view = normalize(frame.camera.xyz-in.pos);
    let facing = smoothstep(.045,.55,dot(view,normalize(in.normal)));
    let dark = cover*(1.-frame.sh[in.side].w)*facing;
    let lacrimal = mix(vec3f(.054,.012,.010),vec3f(.119,.027,.024),cushion*(1.-.6*top));
    let bounce = mix(vec3f(.0068,.0037,.0029)+vec3f(.030,.010,.008)*outer,lacrimal*(1.-.38*top),inner);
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
