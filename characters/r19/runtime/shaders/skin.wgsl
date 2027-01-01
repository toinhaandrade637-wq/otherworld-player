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

// The separate lip relief is in Lin Xu's own UV window, authored from
// the measured lengths of the upper and lower lip chains (see lips.py).
@group(0) @binding(12) var lip_detail:texture_2d<f32>;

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
  let arch = select(.3491,.3503,side==1u);
  let lid = arch + .0104*u*u-.0022*u+.0011*sin(3.6*u+f32(side))+.008*blink;
  let shape = 1.-smoothstep(.51,1.22,abs(u));
  let bottom = shape*(1.-smoothstep(.001,.005,abs(region.y-.390+.005*u*u+.002*u)));
  let uv = in.uv - vec2f(0., .0035*unfolded*(1.-smoothstep(.001,.007,abs(region.y-lid))));
  var albedo = textureSampleBias(skin_albedo,samp,uv,-.38).rgb;
  var detail = textureSampleBias(skin_detail,samp,uv,-.40);
  let body = textureSampleBias(torso_albedo,samp,in.uv,-.28).rgb;
  // Fade across both UV islands in millimetres. Decode the common anchor
  // in the same colour space as the sRGB face and chest textures.
  let join = 1.-smoothstep(0.,19.,abs(in.pos.y+135.));
  let baseNeck = vec3f(.52712,.30947,.23840);
  albedo = mix(select(albedo,body,torso),baseNeck,join);
  detail = mix(detail,vec4f(128./255.,128./255.,.601,253./255.),max(join,f32(torso)));
  // Fade the stretched crease at the earlobe into the adjoining neck.
  let earRoot = 1.-smoothstep(.13,1.,length((vec3f(abs(in.pos.x),in.pos.yz)-vec3f(57.,-47.,-72.))/vec3f(13.,24.,29.)));
  albedo = mix(albedo,baseNeck*vec3f(1.04,.981,.981),.52*earRoot);
  detail = mix(detail,vec4f(128./255.,128./255.,.56,.98),.47*earRoot);
  // Retain low-frequency blood colour across the upper cheek and nose.
  // Keep the independent roughness, ridge and slope maps at full detail.
  let baseLayer = textureSampleBias(skin_albedo,samp,uv,1.16).rgb;
  let blendLayer = face*(1.-orbit)*(1.-smoothstep(.473,.509,region.y))*(1.-earRoot);
  albedo=mix(albedo,baseLayer,.44*blendLayer);
  // Remove part of the baked side light on the nose. Only compare
  // low-frequency luminance. Pigment and pore slopes stay in their own UVs.
  let nasalBand = (1.-smoothstep(.014,.044,centre))*smoothstep(.335,.367,region.y)
                 *(1.-smoothstep(.442,.464,region.y))*(1.-orbit);
  let luma = vec3f(.2126,.7152,.0722);
  let here = dot(luma, textureSampleLevel(skin_albedo,samp,uv,4.0).rgb);
  let acrossNose = dot(luma, textureSampleLevel(skin_albedo,samp,vec2f(1.-uv.x,uv.y),4.0).rgb);
  albedo *= 1.+nasalBand*clamp(.32*(acrossNose-here)/max(.065,here),-.16,.16);
  let centreLip = centre/.052;
  let p2 = centreLip*centreLip;
  let peak = exp(-pow(abs(centre-.0108)/.0063,2.));
  let upperLine = .5123-.0005*peak+.002*p2+.011*p2*p2;
  let lowerLine = .5424-.004*p2-.010*p2*p2;
  let lipDepth = min(.05-centre,min(region.y-upperLine,lowerLine-region.y));
  let lip = smoothstep(-.0034,.0028,lipDepth);
  let border = exp(-pow(abs(lipDepth+.0008)/.00115,2.)) * (1.-smoothstep(.034,.05,centre));
  let cheek = 1.-smoothstep(.02,.073,length(vec2f(centre-.090,region.y-.438)));
  let forehead = 1.-smoothstep(.043,.14,length(vec2f(centre,region.y-.276)));
  let nose = 1.-smoothstep(.01,.049,length(vec2f(centre,region.y-.44)));
  let temple = smoothstep(.088,.192,centre)*(1.-smoothstep(.28,.41,region.y));
  let ear = smoothstep(-52.,-32.,in.pos.y)*smoothstep(.237,.286,centre)*(1.-smoothstep(.485,.56,region.y));
  let lobe = ear*smoothstep(.383,.421,region.y);
  let neck = smoothstep(.63,.787,region.y);
  let underJaw = smoothstep(.59,.676,region.y)*(1.-smoothstep(.731,.815,region.y));
  let pillar = 1.-smoothstep(.01,.056,length((vec2f(centre,region.y)-vec2f(.048,.535))*vec2f(1.,1.05)));
  albedo *= 1. + vec3f(.018,-.009,-.014)*cheek + vec3f(.02,-.025,-.027)*nose
            - vec3f(.058,.084,.089)*orbit
            - vec3f(.045,.064,.069)*bottom + vec3f(.115,.11,.084)*unfolded
            - .124*underJaw + vec3f(-.007,-.033,-.037)*lip;
  // The actual UV boundaries lie in the folded-in faces of the lip.
  // Tint the two exposed edges separately, including a muted commissure.
  let arcX = centre/.049;
  let cleftY = .5270 - .0024*arcX*arcX + .0021*pow(arcX,4.);
  let dv = region.y-cleftY;
  let contact = (1.-smoothstep(.0004,.0046,abs(dv)))*(1.-smoothstep(.036,.049,centre));
  let bow = (1.-smoothstep(.0002,.0036,abs(dv)))*(1.-smoothstep(.042,.051,centre));
  let corners = 1.-smoothstep(.35,1.,length(vec2f(centre-.046,dv-.001)/vec2f(.009,.008)));
  albedo *= 1.-vec3f(.013,.065,.052)*lip-vec3f(.106,.146,.153)*contact-.073*corners;
  let trough = (1.-smoothstep(.003,.019,abs(region.y-.393+.004*u*u+.001*u)))*shape;
  let shelf = (1.-smoothstep(.001,.017,abs(region.y-.398+.003*u*u)))*shape;
  let lidRoll = region.y-.398+.0037*u*u+.0013*u-.00043*f32(side);
  let foldLength = 1.-smoothstep(.54,1.27,abs(u-.12));
  let lidFold = foldLength*exp(-pow(abs(lidRoll)/.00186,2.));
  let blush = shape*exp(-pow(abs(lidRoll+.0045)/.0077,2.));
  albedo *= 1.-vec3f(.042,.052,.050)*trough+vec3f(.036,.028,.028)*shelf
          -vec3f(.059,.084,.077)*lidFold + vec3f(.012,-.014,-.013)*blush;
  // The physical rolls are in portrait_fit.upper_lid. Only restore
  // relief below the vertex spacing here, using the same path in mm.
  let eyeX = in.pos.x-.18;
  let localX = abs(eyeX);
  let q = (localX-32.)/12.;
  let foldArc = 5.42 + q*(.82 - q*(4.68-.12*q)) - 2.5*blink;
  let crease = in.pos.y-foldArc;
  let cover = face*smoothstep(21.5,27.4,localX)*(1.-smoothstep(39.1,44.8,localX))
            * smoothstep(-18.,-7.,in.pos.z)*(1.-blink)*(1.-.56*blink);
  let width2 = .183 + .14*min(16.,pow(fwidth(crease),2.));
  let trench = cover*exp(-crease*crease/width2);
  let lidPad = cover*exp(-pow(abs(crease+1.53)/1.05,2.));
  let hood = cover*exp(-pow(abs(crease-1.32)/1.41,2.));
  let slopeY = .243*crease*trench/width2 - .125*(crease+1.53)*lidPad/1.1025
                - .12*(crease-1.32)*hood/1.9881;
  let foldAxis = vec3f(sign(eyeX)*(q*(9.36-.36*q)-.82)/12.,1.,0.);
  // The old atlas already has some shadow baked into the tarsal plate.
  // Recover a fraction of the dark bias from the neighbouring skin.
  let neighbour = textureSampleBias(skin_albedo,samp,uv-vec2f(0.,.006),-.38).rgb;
  albedo *= 1.+.34*lidPad*clamp(neighbour.g/max(.06,albedo.g)-1.,0.,.32);
  let underBrow = exp(-pow(abs(crease-1.42)/3.72,2.))*orbit*cover;
  albedo *= 1.-vec3f(.20,.27,.25)*trench-vec3f(.12,.17,.18)*underBrow;

  // Lash root shadow lies on the lash-bearing rim, below the fold.
  let rimDelta = in.pos.y - (3.07 - q*(.45+q*(6.57+.2*q)));
  let rootShadow = cover*exp(-rimDelta*rimDelta/.56);
  albedo *= 1.-vec3f(.37,.44,.45)*rootShadow;
  if (rimOnly) { albedo = vec3f(.415,.208,.155); }
  // Adapt the 1c082d5 surface model to this face chart. Irregular
  // recesses darken the specular component; their bottoms remain warm.
  // No separate layer of opaque follicle dots is superimposed.
  let tile=textureSampleBias(clothes_detail,samp,in.uv*44.,-.35);
  let weight=face*(1.-.93*lip)*(1.-.63*orbit)*(1.-.27*nose)*(1.-.51*ear);
  let pore=(tile.z-.154)*weight;
  let ridge=(tile.w-.118)*weight;
  let hollow=max(.973-detail.w,0.)*weight;
  let lines=smileLines(region,side);
  let patchUV=(in.uv-vec2f(.44,.496))/vec2f(.12,.06);
  let lips=textureSampleGrad(lip_detail,samp,saturate(patchUV),dpdx(patchUV),dpdy(patchUV));
  let groove=lip*min(1.,1.26*(1.-lips.w));
  let skinSlope=(detail.xy-128./255.)*(1.07-.39*lip-.24*unfolded);
  let lipSlope=1.62*lip*(lips.xy-128./255.);
  let slope=skinSlope+lipSlope+(tile.xy-128./255.)*(.57*weight)+.066*lines.xy+
      vec2f(.015*u,-.039)*lidFold*clamp(lidRoll/.0015,-1.,1.);
  // Projected texel coverage controls attenuation on small faces.
  // Preserve tactile detail near the camera, average unresolved sparkle at distance.
  let smallFace = 1. - smoothstep(.58,2.10,frame.params.y);
  let bridgePlane = exp(-pow(centre/.021,2.)-pow(abs(region.y-.388)/.053,2.));
  let roughness=detail.z+.057*bridgePlane+.038*smallFace*face-.023*lip+.022*border+.05*pore-.031*ridge+.082*groove+.084*lines.z+.047*trench-.029*bottom+.066*orbit;
  detail=vec4f(slope+128./255.,clamp(roughness,.304,.79),detail.w*(1.-.108*lines.z));
  let cavity=clamp(max(pore,0.)+(1.75+1.87*nose)*hollow+.6*groove,0.,1.);
  albedo*=1.-((.274+.66*nose)*hollow+.058*max(0.,pore))*vec3f(.41,.86,.96);
  albedo*=1.+lip*(lips.z-.5)*vec3f(.49,.73,.65)-groove*vec3f(.13,.22,.20);
  var relief=clamp(1.-.059*pore+.24*(detail.w-.978)-.173*groove-.23*lines.z,.63,1.11);
  let ng = normalize(in.normal);
  let v = normalize(frame.camera.xyz - in.pos);
  let chartNormal = bump(in.pos, ng, in.uv, detail.xy * 2.0 - 256.0 / 255.0);
  // Join the two separate neck charts in physical millimetres. Sample
  // over the frontal and lateral planes, including the seam itself.
  let throat = smoothstep(83.,116.,-in.pos.y);
  let broad = 1.-smoothstep(183.,261.,-in.pos.y);
  let rotation = smoothstep(.44,.87,abs(ng.x));
  let neckXZ = in.pos.xy+.16*in.pos.z;
  let neckYZ = in.pos.zy-.13*in.pos.x;
  let a0 = textureSampleBias(clothes_detail,samp,neckXZ/17.7,-.27);
  let a1 = textureSampleBias(clothes_detail,samp,neckYZ/17.7,-.27);
  let base0 = textureSampleBias(torso_albedo,samp,neckXZ/71.,-.26).rgb;
  let base1 = textureSampleBias(torso_albedo,samp,neckYZ/71.,-.26).rgb;
  let fine = mix(a0,a1,rotation);
  let delta = (mix(base0,base1,rotation)-baseNeck)/baseNeck;
  let grain = (fine.xy-128./255.)*throat*(.39+.42*broad);
  let axis = normalize(mix(vec3f(1.,0.,0.),vec3f(0.,0.,-sign(ng.x)),rotation));
  let offset = axis*grain.x+vec3f(0.,grain.y,0.);
  let curl = offset-slopeY*foldAxis;
  let n = normalize(chartNormal+curl-dot(curl,ng)*ng);
  albedo *= 1.+throat*(delta*1.25+vec3f(.21,.27,.32)*(fine.w-fine.z+.036));
  relief *= 1.+throat*(.077*(fine.w-fine.z+.036)+.34*delta.g);
  // A pair of shallow, broken lines where the neck bends.
  let arc = -in.pos.y+.0029*in.pos.x*in.pos.x+.47*sin(in.pos.x*.094);
  let creaseMm = min(abs(arc-118.),abs(arc-137.8));
  let banding = exp(-creaseMm*creaseMm/.62)*smoothstep(-71.,-24.,in.pos.z);
  relief *= 1.-(.049+delta.r*.33)*banding;
  albedo *= 1.-vec3f(.02,.049,.05)*banding;
  let dermis = normalize(mix(ng,n,.44+.12*lip));
  let atlas = region;
  let dx = dpdx(n);
  let dy = dpdy(n);
  let portrait = STUDIO && frame.sh[7].w > .5;
  let key = key_at(in.pos);
  let l = select(key.direction, normalize(frame.sun_dir.xyz * frame.sun_dir.w - in.pos), portrait);
  let nv = saturate(dot(n, v));
  // Preserve the directional normal response after skin diffusion.
  let litGrain=dot(n-ng,l)*smoothstep(-.28,.46,dot(ng,l));
  relief*=clamp(1.+(.306-.098*cheek)*(1.-.38*smallFace)*(1.-.51*lip)*litGrain,.77,1.21);

  // Normals that vary inside one pixel widen the highlight instead of flickering (Tokuyoshi and Kaplanyan).
  let a = detail.z * detail.z;
  let variance = dot(dx, dx) + dot(dy, dy);
  let rough = sqrt(sqrt(saturate(a * a + min(select(.5, .104, STUDIO) * variance, .18))));

  // Creases and pores hide the sun at grazing angles, and hide the sky everywhere.
  // Clamped here and below because a triangle that only touches the edge of a pixel is read outside its range.
  let open = saturate(in.ao_thickness.x) * detail.w;
  let nl = saturate(dot(dermis, l));
  // Bumps just past the terminator still catch the sun, further round nothing does and the shadow lookup is skipped.
  let level = dot(ng, l);
  let facing = saturate(level * 6.0 + 0.6);
  var skim = vec3f(0.0);
  var lit = vec3f(0.0);
  var shadow = 1.;
  if (facing > 0.0) {
    // Where the sun skims the skin, every ridge shades the slope behind it.
    let ridge = smoothstep(0.0, 1.4, nl / (max(level, 0.0) + 0.08));
    shadow = diffuse_shadow(in.pos, ng, 2.82+.89*nose+4.25*smoothstep(79.,138.,-in.pos.y));
    skim = frame.sun_color.rgb * (key.gain * facing * shadow * ridge);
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
  let toward = normalize(dermis + v * ((1.24-.81*underJaw) * (1.-smoothstep(.0,.52,slant))));
  var diffuse = (lit * nl + ambient(toward) * bounce) * (1.0 - mirror.x * clear);
  // Sun shining through ears and nostrils. The shadow map knows how far the light has traveled inside, or that the head is in the way.
  if (in.ao_thickness.y < 12.0) {
    let clip = frame.sun_view_proj * vec4f(in.pos, 1.0);
    let entry = textureLoad(shadow_map, vec2i((clip.xy * vec2f(0.5, -0.5) + 0.5) * 2048.0), 0);
    let depth_per_mm = length(vec3f(frame.sun_view_proj[0].z, frame.sun_view_proj[1].z, frame.sun_view_proj[2].z));
    let mm = max(max((clip.z - entry) / depth_per_mm, in.ao_thickness.y), 0.0);
    let transmission = exp(-mm * mix(vec3f(.30,.60,1.2),vec3f(.235,.47,.82),ear));
    diffuse += frame.sun_color.rgb * key.gain * transmission * (.28+.087*lobe)*(1.-dot(ng,l));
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
    // Thin oil layer on top of a broad epidermal lobe. The sheen tracks
    // the pore normals under the moving key rather than the diffuse atlas.
    let filmWeight = saturate(.205+.112*nose+.089*lip+.036*forehead-.026*cheek-.097*ear-.124*neck);
    let tight = ggx(n,v,compactDir,max(.31,rough * .88),F0);
    let wide = ggx(dermis,v,l,min(.91,rough*1.15),F0);
    shine = compact*(filmWeight*tight*relief*(1.-.54*bridgePlane)) + lit*((1.45-.44*filmWeight)*wide)
          + ambient_specular(reflect(-v,n),rough)*mirror*(.76-.23*neck);
    shine*=(1.-.62*cavity)*(1.-.34*groove);
    let edge = 1. - smoothstep(.27, .96, slant);
    // Attenuation under the short sides and the central sweep. The
    // moving groom supplies the directional component of the shadow.
    let hairShade = frame.sh[8].w*max(.29*temple,.26*ear)*smoothstep(.155,.23,atlas.y)*(1.-.49*shadow);
    let browShade = face * exp(-pow(abs(centre-.062)/.057,2.)-pow(abs(region.y-.346)/.038,2.));
    let fill = -.015 - .093*browShade - .010*clamp(ng.x,-.6,.6) + .047*ng.y;
    diffuse *= 1. + face*(fill-edge*vec3f(.112,.137,.158)-hairShade);
    shine *= (1.-face*hairShade)*(1.-.43*unfolded)*(1.-.6*pillar*(1.-lip));
    // Compression follows each side of the face without sliding in world space.
    let lift = frame.smile[side]*face;
    let earLab = ear * smoothstep(.303,.342,atlas.y) * (1.-smoothstep(.324,.36,centre));
    diffuse *= 1.+vec3f(.092,.038,.021)*earLab;
    let cheekAxis = vec2f((centre-.061)/.028,(atlas.y-.518)/.036);
    let furrow = exp(-dot(cheekAxis,cheekAxis))*lift;
    diffuse *= 1.-.115*furrow;
    relief *= 1.-.17*furrow;
    shine *= 1.-.42*furrow;
    if (portrait) {
      let toFill = normalize(vec3f(347.511,-225.553,409.854)-in.pos);
      let toBounce = normalize(vec3f(-514.076,113.562,533.767)-in.pos);
      let room = .085*dot(ng,toFill)+.061*dot(ng,toBounce);
      diffuse *= .957+room-.048*face+.016*lip;
      // Low frontal return on the shadow cheek. Keep occlusion under
      // the brow, nose and mouth. The fill follows the surface normal.
      let sky = max(.0,dot(dermis,normalize(vec3f(.59,.02,1.))));
      diffuse += vec3f(.069,.058,.054)*sky*open*face*(1.-.85*lip);
      // The sebum film spreads the light on the malar plane, with
      // a drier tip and lower lip. Keep small-scale colour after SSS.
      shine *= mix(.73,1.06-.064*cheek-.21*lip-.165*nose-.27*ear,face);
      // Scatter part of the key near its terminator, with a longer red
      // path. This follows both the incident light and the occluder.
      let wrap = saturate((level+.26)/1.26)-saturate(level);
      diffuse += frame.sun_color.rgb*key.gain*vec3f(.39,.251,.155)*wrap*open*shadow*facing;
      let philtrum = 1.-smoothstep(.003,.019,length(vec2f(centre,region.y-.501)));
      diffuse *= 1.-.097*philtrum;
      shine *= 1.-.39*philtrum;
      // The opposing inner lip loops are separate in UV space. Restrict
      // the wet seam to their contact and let the lower lip catch light.
      let rimUV=region.y+.00053*sin(centre*238.)-.0005*p2;
      let vermilion = smoothstep(.5217,.5252,rimUV)*(1.-smoothstep(.5287,.5323,rimUV))*lip*(1.-.58*smoothstep(.024,.05,centre));
      diffuse *= vec3f(1.) - vermilion*vec3f(.29,.42,.41);
      diffuse *= mix(vec3f(1.), vec3f(.98,.903,.891),lip);
      relief *= 1.-.105*vermilion;
    }
  }
  // Contact shadow stays crisp across the diffusion filter. Keep the
  // oily return on the T-zone and lower lip instead of a metallic bridge.
  let noseWing = 1.-smoothstep(.46,1.,length((vec3f(abs(in.pos.x),in.pos.yz)-vec3f(9.,-42.4,19.))/vec3f(5.8,3.6,9.)));
  let below = 1.-smoothstep(.0,.043,abs(region.y-.565));
  diffuse *= 1.-neck*vec3f(.134,.155,.165)-.036*below-.022*noseWing;
  // Rest-space transition along the sternomastoid toward the clavicle.
  // The notch is bounded by both muscle insertions and fades behind the jaw.
  let down = -in.pos.y;
  let horizontal = abs(in.pos.x);
  let band = smoothstep(89.,125.,down)*(1.-smoothstep(178.,209.,down))*smoothstep(-47.,-9.,in.pos.z);
  let across = horizontal-(51.-.393*(down-77.));
  let valley = exp(-pow(abs(across-9.)/7.5,2.));
  let tendon = exp(-pow(abs(across)/7.,2.));
  let clavicle = down-174.+.24*horizontal;
  let collarbone = exp(-pow(abs(clavicle)/5.8,2.))*smoothstep(5.,21.,horizontal);
  let notch = exp(-pow(abs(down-165.)/12.,2.)-pow(horizontal/10.5,2.));
  diffuse *= 1.-band*(.042*valley+.075*notch+.028);
  shine *= 1.+band*(.084*tendon+.11*collarbone-.14*notch);
  // The reflected floor light fills the alar crease; keep the inner nostril occluded.
  let lateral=abs(dot(normalize(frame.eye[1].xyz-frame.eye[0].xyz),v));
  let profile=smoothstep(.30,.97,lateral);
  let portal = centre*2048.-47.;
  let sill=vec2f(portal,region.y*2048.-954.-.20*portal)/vec2f(16.6,10.);
  // A dark inner valve, with the warm illuminated sill kept outside.
  // Depth below the ala follows rest-pose occlusion, as in Claudia's
  // vestibule. The UV ellipse and inner wall are specific to this head.
  let vestibule = (1.-smoothstep(.58,1.26,length(sill)))*
      (1.-smoothstep(.58,.86,in.ao_thickness.x));
  // The lower inner wall has its own span on Lin Xu's atlas. The
  // wearer's skin folds back by 10 mm between the rim and that wall.
  // Occlude the return beneath the rim, without shading the outside ala.
  let floorUV=vec2f(centre*2048.-49.,region.y*2048.-968.);
  let wallUV=vec2f(floorUV.x-.14*floorUV.y,floorUV.y)/vec2f(16.,15.5);
  let chamber=(1.-smoothstep(.55,1.14,length(wallUV)))*
              (1.-smoothstep(.69,.90,in.ao_thickness.x));
  let duct=max(chamber,max(vestibule,exp(-.78*dot(sill,sill))*(1.-smoothstep(.49,.77,open))));
  let bridge=exp(-dot((vec2f(centre,region.y)-vec2f(.025,.457))/vec2f(.018,.021),
                      (vec2f(centre,region.y)-vec2f(.025,.457))/vec2f(.018,.021)));
  diffuse+=(1.-duct)*(.113*bridge+.046*noseWing)*vec3f(1.,.83,.66)*open;
  diffuse*=1.-vec3f(.79,.86,.90)*duct;
  shine*=1.-.99*duct;
  let wingFill=smoothstep(.36,.95,dot(v,l))*(1.-.47*ear);
  diffuse+=profile*(.052+.085*wingFill)*open*face*(cheek+.37*orbit+.27*nose);
  diffuse+=profile*vec3f(.026,.032,.043)*open*(1.-lip)*face;
  let alaFrame=vec2f(centre*2048.-68.,region.y*2048.-957.);
  let outerAla=exp(-pow(abs(alaFrame.x-.35*alaFrame.y)/17.,2.)-pow(abs(alaFrame.y)/23.,2.));
  diffuse += vec3f(.091,.066,.052)*outerAla*(1.-duct);
  let innerWall = smoothstep(.31,.80,open)*vestibule;
  albedo += innerWall*vec3f(.089,.020,.010);
  albedo*=1.-.23*duct;
  shine *= 1.-.055*cheek-.19*nose-.15*forehead;
  // Malar highlight falls off before it reaches the tear trough.
  let malarUV = (vec2f(centre,region.y)-vec2f(.078,.418))/vec2f(.05,.033);
  let malar=exp(-dot(malarUV,malarUV));
  shine *= 1.-.45*malar-.14*cheek;
  let film = lip*smoothstep(.002,.009,dv);
  shine *= (1.-.42*lip+.36*film-.42*contact)*(1.-.17*orbit-.26*nose-.22*neck);
  relief *= 1.-.23*bow-.108*trench-.069*corners-.036*noseWing-.34*duct-.052*lidFold;
  // Split albedo contrast between the diffusion pass and the surface.
  // Preserve the lip edge while scattering more over lobes and the neck.
  let roll = smoothstep(-.013,-.006,dv)*(1.-smoothstep(-.006,.001,dv));
  let meet = (1.-smoothstep(.0025,.0067,abs(dv)))*(1.-smoothstep(.035,.05,centre));
  // The narrow bony bridge gets a broader return than the nasal tip.
  shine *= 1.-.49*bridgePlane;
  let philtrumBed = exp(-pow(centre/.017,2.)-pow(abs(region.y-.498)/.017,2.));
  let chinPlane = (1.-smoothstep(.03,.068,centre))*(1.-smoothstep(.02,.052,abs(region.y-.583)));
  shine *= (1.-.91*philtrumBed)*(1.-.19*cheek-.36*chinPlane-.25*nose);
  albedo *= 1.+border*vec3f(.063,.059,.044)-lip*vec3f(.019,.052,.058)-vec3f(.045,.079,.058)*roll*lip;
  shine *= 1.-.77*trench-.85*rootShadow-.14*underBrow;
  relief *= 1.-.21*meet-.034*roll*lip-.21*trench-.39*rootShadow-.067*underBrow;
  diffuse *= 1.-.055*philtrumBed;
  // Keep a trace of blood at thin ear edges and the alar lobule.
  let helixLight=ear*smoothstep(.22,.68,1.-slant);
  diffuse+=ear*vec3f(.091,.052,.043)*open;
  albedo*=1.+helixLight*vec3f(.125,-.011,-.057);
  // The philtrum receives indirect light through the shadow of the
  // columella. Limit the return beneath the lip and the mandibular edge.
  let softPad = exp(-pow(abs(centre-.014)/.021,2.)-pow(abs(region.y-.494)/.017,2.));
  let padShadow = softPad*(1.-smoothstep(.34,1.,diffuse.g));
  diffuse += vec3f(.095,.066,.046)*padShadow*open*(1.-duct);
  diffuse *= 1.-.13*softPad*(1.-padShadow);
  diffuse += (.053*cheek+.035*orbit)*vec3f(1.,.93,.84)*open*(1.-smoothstep(.27,1.01,diffuse.g));
  // Soft tissue around the socket and the planes of the philtrum
  // receive bounced light from the cheeks. Avoid an isolated waxy streak.
  let returnPad = face * exp(-pow(centre/.042,2.) - pow(abs(region.y-.498)/.023,2.));
  diffuse += returnPad*open*max(vec3f(0.), vec3f(.88,.85,.83)-diffuse)*.56;
  diffuse *= 1.-.094*returnPad*smoothstep(.68,1.05,diffuse.g);
  albedo *= 1.-orbit*vec3f(.081,.113,.091)*(1.-unfolded);
  shine *= 1.-.48*returnPad-.14*smallFace;
  let sharpFraction = .30+.27*lip+.081*orbit-.084*ear-.056*neck;
  // Fade the grazing flare from the hairline to the nape. The
  // front of the jaw stays illuminated at the same exposure.
  let nape = smoothstep(56.,98.,-in.pos.y)*(1.-smoothstep(-69.,-16.,in.pos.z));
  shine *= 1.-.53*nape;
  let rearRim=1.-.76*nape;
  let crisp = pow(dot(albedo, vec3f(0.2126, 0.7152, 0.0722)) * 4.0 + .01,sharpFraction);
  return SceneOut(vec4f(min(shine * clear, vec3f(6.0)), crisp * relief * smoothstep(0.1, 0.8, detail.w)), vec4f((diffuse * albedo + 0.5 * rearRim * rim) / crisp, 1.0 / in.clip.w));
}
