// Copyright (C) 2026 David Dalcu. Part of super-real, AGPL-3.0 with a credit clause, see NOTICE.
// Modified for Lin Xu. GNM-v4 parameterization, separate dermis and pore atlases.
struct Varyings {
  @builtin(position) clip: vec4f,
  @location(0) pos: vec3f,
  @location(1) normal: vec3f,
  @location(2) uv: vec2f,
  @location(3) ao_thickness: vec2f,
}

@vertex fn vs(@location(0) pos: vec3f, @location(1) normal: vec3f, @location(2) uv: vec2f, @location(3) ao_aux: vec2f) -> Varyings {
  // The contact shadow is that of open eyes. A closing lid and the skin above it unfold from their crease into the light.
  var lit = 0.0;
  for (var i = 0; i < 2; i++) {
    lit = max(lit, 0.7 * frame.sh[i].w * smoothstep(31.0, 21.0, distance(pos, frame.eye[i].xyz)));
  }
  return Varyings(frame.view_proj * vec4f(pos, 1.0), pos, normal, uv, vec2f(max(ao_aux.x, lit), ao_aux.y));
}

const F0 = vec3f(0.028);
const RIM = vec3f(1.2, 0.6, 0.07);
const GOLD = vec3f(3.0, 1.75, 0.35);
const PALE = vec3f(1.2, 0.95, 1.3);
const SKY_DIR = vec3f(0.17, 0.62, 0.766);
@group(0) @binding(11) var torso_albedo: texture_2d<f32>;
const SKY_COLOR = vec3f(3.40, 1.53, 1.44);

// slope is x along +u, y along -v. The tangent frame comes from screen derivatives, so it follows the animated surface without vertex
// tangents.
fn bump(pos: vec3f, n: vec3f, uv: vec2f, slope: vec2f) -> vec3f {
  let across = cross(n, dpdy(pos));
  let down = cross(dpdx(pos), n);
  let du = dpdx(uv);
  let dv = dpdy(uv);
  let t = across * du.x + down * dv.x;
  let b = across * du.y + down * dv.y;
  let scale = inverseSqrt(max(max(dot(t, t), dot(b, b)), 1e-20));
  return normalize((t * slope.x - b * slope.y) * scale + n * sqrt(max(1.0 - dot(slope, slope), 0.01)));
}

// A sparse field of shallow depressions about 0.1–0.25 mm across. The
// gradient of the same height profile that occludes light turns the normal
// inwards. UV anchors follow expressions and avoid repeating the pore tile.
fn follicle(uv: vec2f) -> vec3f {
  let grid = uv * 348. + .24 * sin(uv.yx * vec2f(478.,387.));
  let cell = floor(grid);
  var r = fract(cell.xyx * vec3f(.1031, .1030, .0973));
  r += dot(r,r.yxz + 33.33);
  r = fract((r.xxy + r.yxx) * r.zyx);
  let p = fract(grid) - (.26 + .48 * r.xy);
  let sigma = .076 + .078 * r.z;
  let t = p * vec2f(1.,.86) / sigma;
  let radius = dot(t,t);
  let depth = smoothstep(.10,.86,fract(r.x * 17.31 + r.y * 5.96));
  let visible = 1. - smoothstep(.16, .69, max(fwidth(grid.x),fwidth(grid.y)));
  let falloff = exp(-.58 * radius) * (1. - smoothstep(.16,.26,max(abs(p.x),abs(p.y))));
  let pit = falloff * depth * visible;
  return vec3f(t * vec2f(-.55,.47) * pit, pit);
}

// Three shallow folds outside the canthus. The longitudinal taper and
// transverse profile are in skin texels, so the creases move with the face.
// Return the normal slope in tangent space and a small cavity term.
fn smileLines(uv: vec2f, side: u32) -> vec3f {
  let p = vec2f(abs(uv.x-.5),uv.y)*2048. - vec2f(202.,765.);
  let footprint = fwidth(p);
  let lift = smoothstep(.30,.99,frame.eye_smile[side]);
  if (lift<=0. || p.x< -34. || p.x>112. || abs(p.y)>80.) { return vec3f(0.); }
  let signU = select(-1.,1.,side==1u);
  let squeeze = smoothstep(.08,.44,frame.eye_smile[side+2u]);
  let amount = .67*lift*(.72+.28*squeeze);
  // A short upper fold, the main crease and a softer one below it.
  let t = p.x;
  let start = vec3f(-1.,-11.,-22.);
  let end = vec3f(78.,106.,74.) + signU*vec3f(-5.,4.,6.);
  let taper = smoothstep(start,start+vec3f(25.,32.,32.),vec3f(t))
            * (1.-smoothstep(end*vec3f(.47,.46,.32),end,vec3f(t)));
  let curve = vec3f(.0009,-.0017,-.0030);
  let slope = vec3f(-.19,.20,.63) + signU*vec3f(.025,-.03,.04);
  let axis = vec3f(-5.,5.,15.) + t*(slope+curve*t);
  let tangent = slope+2.*t*curve;
  let width = vec3f(2.05,2.65,2.7);
  let pixel = footprint.y+abs(tangent)*footprint.x;
  let sigma = sqrt(width*width+.10*pixel*pixel);
  let d = (p.y-axis)/sigma;
  let grooves = amount*vec3f(.74,1.,.87)*taper*exp(-.5*d*d)*width/sigma;
  let gradient = d*grooves*width/sigma;
  return vec3f(signU*dot(gradient,tangent),dot(gradient,vec3f(1.)),dot(grooves,vec3f(1.)));
}

@fragment fn fs(in: Varyings) -> SceneOut {
  // Lin Xu has a single GNM-v4 face island and a separate neck. The
  // fitted crease and vermilion lines are measured in his own atlas.
  let torso = in.ao_thickness.y > 15.5;
  let rimOnly = in.ao_thickness.y > 17.5;
  let region = select(in.uv,vec2f(0.,1.),torso);
  let side = u32(region.x>.5);
  let centre = abs(region.x-.5);
  let face = 1.-smoothstep(.69,.87,region.y);
  let orbitXY = (vec2f(centre,region.y)-vec2f(.070,.372))*vec2f(1.,1.65);
  let orbit = 1.-smoothstep(.02,.057,length(orbitXY));
  let u = (centre-.070)/.032;
  let blink = saturate(max(frame.sh[side].w,frame.sh[side+2u].w));
  let unfolded = blink*orbit;
  let lid = .350 + .0073*u*u-.0022*u + .009*blink;
  let shape = 1.-smoothstep(.51,1.22,abs(u));
  let top = shape*(1.-smoothstep(.0006,.0036,abs(region.y-lid)));
  let bottom = shape*(1.-smoothstep(.001,.005,abs(region.y-.390+.005*u*u+.002*u)));
  let uv = in.uv - vec2f(0., .0035*unfolded*(1.-smoothstep(.001,.007,abs(region.y-lid))));
  var albedo = textureSampleBias(skin_albedo,samp,uv,-.38).rgb;
  var detail = textureSampleBias(skin_detail,samp,uv,-.40);
  let body = textureSampleBias(torso_albedo,samp,in.uv,-.28).rgb;
  let nape = smoothstep(.83,.948,region.y);
  // Match the lower neck to the sternum using the same pigment range.
  let fold = (1.-smoothstep(-135.,-111.,in.pos.y));
  let baseNeck = pow(vec3f(.75294,.58824,.52156),vec3f(2.2));
  albedo = select(mix(albedo,baseNeck,.75*fold),mix(baseNeck,body,smoothstep(0.,24.,-135.-in.pos.y)),torso);
  detail = mix(detail,vec4f(128./255.,128./255.,.625,253./255.),nape);
  // Fade the stretched crease at the earlobe into the adjoining neck.
  let earRoot = 1.-smoothstep(.13,1.,length((vec3f(abs(in.pos.x),in.pos.yz)-vec3f(57.,-47.,-72.))/vec3f(13.,24.,29.)));
  albedo = mix(albedo,baseNeck,.73*earRoot);
  detail = mix(detail,vec4f(128./255.,128./255.,.56,.98),.65*earRoot);
  let centreLip = centre/.052;
  let p2 = centreLip*centreLip;
  let upperLine = .512-.002*p2+.014*p2*p2;
  let lowerLine = .5425-.003*p2-.01*p2*p2;
  let lip = smoothstep(-.003,.003,min(.05-centre,min(region.y-upperLine,lowerLine-region.y)));
  let cheek = 1.-smoothstep(.02,.073,length(vec2f(centre-.090,region.y-.438)));
  let forehead = 1.-smoothstep(.043,.14,length(vec2f(centre,region.y-.276)));
  let nose = 1.-smoothstep(.01,.049,length(vec2f(centre,region.y-.44)));
  let temple = smoothstep(.088,.192,centre)*(1.-smoothstep(.28,.41,region.y));
  let ear = smoothstep(-51.,-34.,in.pos.y)*smoothstep(.244,.292,centre)*(1.-smoothstep(.485,.56,region.y));
  let underJaw = smoothstep(.59,.676,region.y)*(1.-smoothstep(.731,.815,region.y));
  let pillar = 1.-smoothstep(.01,.056,length((vec2f(centre,region.y)-vec2f(.048,.535))*vec2f(1.,1.05)));
  albedo *= 1. + vec3f(.02,-.018,-.022)*cheek + vec3f(.02,-.025,-.027)*nose
            - vec3f(.062,.098,.113)*orbit - vec3f(.22,.25,.28)*top*(1.-.82*blink)
            - vec3f(.045,.064,.069)*bottom + vec3f(.115,.11,.084)*unfolded
            - .094*underJaw + vec3f(.023,-.073,-.062)*lip;
  if (rimOnly) { albedo = vec3f(.415,.208,.155); }
  // The RG planes hold tangent-space normal components. The same height
  // field supplies the cavity, local oil and raised perimeter measurements.
  let tile = textureSampleBias(clothes_detail,samp,in.uv*select(12.,9.,torso),-.32);
  let weight = (.58+.42*face)*(1.-.86*lip)*(1.-.61*orbit)*(1.-.18*forehead)*
     mix(.65,1.,smoothstep(1.7,5.,frame.params.y));
  let pore = (tile.z-.19)*weight;
  let ridge = (tile.w-.14)*weight;
  let pits = follicle(in.uv)*weight*(.33+.34*nose+.54*cheek);
  let lines = smileLines(region,side);
  let slope = (detail.xy-128./255.)*(1.20+.08*lip-.28*unfolded)
            + (tile.xy-128./255.)*(.69*weight)+.49*pits.xy+.064*lines.xy;
  let roughness = detail.z + .026*nose + .009*lip + .046*smoothstep(.54,.57,region.y) + .042*pore-.048*ridge+.068*pits.z+.084*lines.z+.013*top-.026*bottom;
  detail = vec4f(slope+128./255.,clamp(roughness,.31,.82),detail.w*(1.-.108*lines.z));
  var relief = clamp(1.-.39*pore+.19*ridge+.46*(detail.w-.99)-.45*pits.z-.25*lines.z,.56,1.12);
  let ng = normalize(in.normal);
  let v = normalize(frame.camera.xyz - in.pos);
  let n = bump(in.pos, ng, in.uv, detail.xy * 2.0 - 256.0 / 255.0);
  let atlas = region;
  let dx = dpdx(n);
  let dy = dpdy(n);
  let portrait = STUDIO && frame.sh[7].w > .5;
  let key = key_at(in.pos);
  let l = select(key.direction, normalize(frame.sun_dir.xyz * frame.sun_dir.w - in.pos), portrait);
  let nv = saturate(dot(n, v));

  // Normals that vary inside one pixel widen the highlight instead of flickering (Tokuyoshi and Kaplanyan).
  let a = detail.z * detail.z;
  let variance = dot(dx, dx) + dot(dy, dy);
  let rough = sqrt(sqrt(saturate(a * a + min(select(.5, .104, STUDIO) * variance, .18))));

  // Creases and pores hide the sun at grazing angles, and hide the sky everywhere.
  // Clamped here and below because a triangle that only touches the edge of a pixel is read outside its range.
  let open = saturate(in.ao_thickness.x) * detail.w;
  let nl = saturate(dot(n, l));
  // Bumps just past the terminator still catch the sun, further round nothing does and the shadow lookup is skipped.
  let level = dot(ng, l);
  let facing = saturate(level * 6.0 + 0.6);
  var skim = vec3f(0.0);
  var lit = vec3f(0.0);
  var shadow = 1.;
  if (facing > 0.0) {
    // Where the sun skims the skin, every ridge shades the slope behind it.
    let ridge = smoothstep(0.0, 1.4, nl / (max(level, 0.0) + 0.08));
    shadow = sun_shadow(in.pos, ng);
    let light = mix(shadow, 1., select(0., .45 * smoothstep(.69,.78,atlas.y), STUDIO));
    skim = frame.sun_color.rgb * (key.gain * facing * light * ridge);
    lit = skim * saturate(nl + 2.0 * open * open - 1.0);
  }
  // Light bounced inside a crease picks up skin color (Jimenez et al., "Practical Realtime Strategies for Accurate Indirect Occlusion").
  let bounce = max(vec3f(open), ((open * (2.0404 * albedo - 0.3324) + (-4.7951 * albedo + 0.6417)) * open + (2.7552 * albedo + 0.6903)) * open);

  let mirror = env_brdf(nv, rough, F0);
  // Nothing bright is left to mirror inside a fold, and reflections in the last sliver before an outline flicker.
  // What is not reflected there enters the skin.
  let slant = saturate(dot(ng, v));
  let clear = open * open * saturate(4.0 * slant);
  // Toward an outline the skin turns to what lies behind it, like the lip under the nose, whose light the ambient term lacks.
  let toward = normalize(n + v * (2.0 * smoothstep(0.6, 0.0, slant)));
  var diffuse = (lit * nl + ambient(toward) * bounce) * (1.0 - mirror.x * clear);
  // Sun shining through ears and nostrils. The shadow map knows how far the light has traveled inside, or that the head is in the way.
  if (in.ao_thickness.y < 12.0) {
    let clip = frame.sun_view_proj * vec4f(in.pos, 1.0);
    let entry = textureLoad(shadow_map, vec2i((clip.xy * vec2f(0.5, -0.5) + 0.5) * 2048.0), 0);
    let depth_per_mm = length(vec3f(frame.sun_view_proj[0].z, frame.sun_view_proj[1].z, frame.sun_view_proj[2].z));
    let mm = max(max((clip.z - entry) / depth_per_mm, in.ao_thickness.y), 0.0);
    diffuse += frame.sun_color.rgb * key.gain * exp(-mm * vec3f(0.3, 0.6, 1.2)) * (0.28 - 0.28 * dot(ng, l));
  }

  // When the sun stands behind him, light enters at the edge and leaves toward the camera: a golden rim that sss.wgsl gives a
  // soft inner border, partly kept sharp for the texture. The glints are gold there too, and as pale as the sun from every other side.
  let against = saturate(-dot(v, l)) * saturate(-dot(v, l));
  let rim = skim * RIM * (against * open * pow(1.0 - slant, 1.3));
  let glint = lit * mix(PALE, GOLD, against) * ggx(n, v, l, rough, F0);

  // The bright sky in front of him is too compact for the ambient term, so its reflection is a second, soft light, wider than
  // the skin alone would make it. Forehead and nose are oily, folds and cheeks dry: twice the shine per 0.14 of roughness.
  let oil = exp2((0.54 - detail.z) * 7.0);
  var shine = glint + 0.5 * rim + ambient_specular(reflect(-v, n), rough) * mirror + SKY_COLOR * oil * ggx(n, v, SKY_DIR, min(rough * 1.2, 1.0), F0);
  if (STUDIO) {
    // A compact flash reflection over a broader skin sheen. The fine
    // normal affects the highlights even where subsurface light spreads.
    var compact = lit;
    var compactDir = l;
    if (frame.sh[6].w > 0.) {
      // Split out the nearby catchlight from the calibrated direct light.
      // Studio166 uses 9.15 lm with diffuse scale .098. Relative to the
      // 24.5 lm rectangular key this supplies ~7% at the opening mark.
      let lamp = catch_at(in.pos);
      let cosine = saturate(dot(n,lamp.direction));
      compactDir = lamp.direction;
      compact = frame.sun_color.rgb * vec3f(1.,.931,.826) * lamp.gain
              * shadow * facing * saturate(cosine + 2. * open * open - 1.);
      diffuse += .07 * (compact * cosine - lit * nl) * (1. - mirror.x * clear);
    }
    let tight = ggx(n,v,compactDir,max(.257,rough * .84),F0);
    let wide = ggx(normalize(mix(n,ng,.58)),v,l,rough * 1.16,F0);
    shine = compact * (.24 * tight * relief) + lit * (1.32 * wide) + ambient_specular(reflect(-v,n),rough)*mirror;
    let edge = 1. - smoothstep(.27, .96, slant);
    // Attenuation under the short sides and the central sweep. The
    // moving groom supplies the directional component of the shadow.
    let hairShade = frame.sh[8].w*max(.29*temple,.26*ear)*smoothstep(.155,.23,atlas.y)*(1.-.49*shadow);
    let fill = -.015 + .016*clamp(ng.x,-.6,.6) + .047*ng.y;
    diffuse *= 1. + face*(fill-edge*vec3f(.112,.137,.158)-hairShade);
    shine *= (1.-face*hairShade)*(1.-.43*unfolded)*(1.-.6*pillar*(1.-lip));
    // Compression follows each side of the face without sliding in world space.
    let lift = frame.smile[side]*face;
    let earLab = ear * smoothstep(.303,.342,atlas.y) * (1.-smoothstep(.324,.36,centre));
    diffuse *= 1.+vec3f(.18,.075,.042)*earLab;
    let cheekAxis = vec2f((centre-.061)/.028,(atlas.y-.518)/.036);
    let furrow = exp(-dot(cheekAxis,cheekAxis))*lift;
    diffuse *= 1.-.115*furrow;
    relief *= 1.-.17*furrow;
    shine *= 1.-.42*furrow;
    if (portrait) {
      let toFill = normalize(vec3f(347.511,-225.553,409.854)-in.pos);
      let toBounce = normalize(vec3f(-514.076,113.562,533.767)-in.pos);
      let room = .085*dot(ng,toFill)+.061*dot(ng,toBounce);
      diffuse *= .94+room-.066*face+.05*lip;
      // The sebum film spreads the light on the malar plane, with
      // a drier tip and lower lip. Keep small-scale colour after SSS.
      shine *= mix(.77,1.09+.23*cheek-.28*lip-.29*nose,face);
      let skinPlane = smoothstep(-151.,-118.,in.pos.y);
      let textureWeight = mix(.31,1.,skinPlane)*(.19+.10*cheek+.064*forehead);
      let grain = clamp((tile.w-.17)*.59-(tile.z-.19)*1.13,-.45,.35);
      relief *= 1.+grain*textureWeight;
      let flush = clamp((detail.z-.5)*.27,-.05,.05);
      diffuse *= vec3f(1.)+vec3f(.45,-.37,-.55)*flush;
      let softBounce = max(dot(ng,normalize(vec3f(-1.1,.27,-.86))),0.);
      diffuse += vec3f(.049,.052,.061)*softBounce*open;
      let philtrum = 1.-smoothstep(.003,.015,length(vec2f(centre,region.y-.502)));
      diffuse *= 1.-.06*philtrum;
      // The opposing inner lip loops are separate in UV space. Restrict
      // the wet seam to their contact and let the lower lip catch light.
      let rimUV=region.y+.00053*sin(centre*238.)-.0005*p2;
      let vermilion = smoothstep(.5217,.5252,rimUV)*(1.-smoothstep(.5287,.5323,rimUV))*lip*(1.-.58*smoothstep(.024,.05,centre));
      diffuse *= vec3f(1.) - vermilion*vec3f(.38,.51,.49);
      diffuse *= mix(vec3f(1.), vec3f(.98,.903,.891),lip);
      relief *= 1.-.105*vermilion;
    }
  }
  // Half of the texture's brightness variation skips the blur in sss.wgsl, so freckles and pores stay crisp.
  // Creases are darkened after the blur, which would fill them with light again.
  let crisp = sqrt(dot(albedo, vec3f(0.2126, 0.7152, 0.0722)) * 4.0 + 0.01);
  return SceneOut(vec4f(min(shine * clear, vec3f(6.0)), crisp * relief * smoothstep(0.1, 0.8, detail.w)), vec4f((diffuse * albedo + 0.5 * rim) / crisp, 1.0 / in.clip.w));
}
