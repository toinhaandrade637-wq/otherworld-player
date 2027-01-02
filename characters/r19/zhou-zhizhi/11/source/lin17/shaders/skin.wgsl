// Copyright (C) 2026 David Dalcu. Part of super-real, AGPL-3.0 with a credit clause, see NOTICE.
// Modified for Zhou Zhizhi. GNM-v4 parameterization, separate dermis and pore atlases.
// @claudia vertex
const SKY_COLOR = vec3f(3.40, 1.53, 1.44);

// @claudia tangent
// The separate lip relief is in Zhou Zhizhi's own UV window, authored from
// the measured lengths of the upper and lower lip chains (see lips.py).
@group(0) @binding(12) var lip_detail:texture_2d<f32>;

// Three shallow folds outside the canthus. The longitudinal taper and
// transverse profile are in skin texels, so the creases move with the face.
// Return the normal slope in tangent space and a small cavity term.
fn smileLines(uv: vec2f, side: u32) -> vec3f {
  let p = vec2f(abs(uv.x-.5),uv.y)*2048. - vec2f(202.,765.);
  let footprint = fwidth(p);
  let lift = .21+.35*smoothstep(.12,.90,frame.eye_smile[side]);
  if (lift<=0. || p.x< -34. || p.x>112. || abs(p.y)>80.) { return vec3f(0.); }
  let signU = select(-1.,1.,side==1u);
  let squeeze = smoothstep(.08,.44,frame.eye_smile[side+2u]);
  let amount = .67*lift*(.72+.28*squeeze);
  // A short upper fold, the main crease and a softer one below it.
  let t = p.x;
  let start = vec3f(-1.,-11.,-22.);
  let end = vec3f(57.,81.,59.) + signU*vec3f(-5.,4.,6.);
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
  // Zhou Zhizhi has a single GNM-v4 face island and a separate neck. The
  // fitted crease and vermilion lines are measured in her own atlas.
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
  albedo *= 1.+vec3f(.097,.149,.161)*smoothstep(96.,128.,-in.pos.y);
  detail = mix(detail,vec4f(128./255.,128./255.,.601,253./255.),max(join,f32(torso)));
  // Fade the stretched crease at the earlobe into the adjoining neck.
  let earRoot = 1.-smoothstep(.13,1.,length((vec3f(abs(in.pos.x),in.pos.yz)-vec3f(57.,-47.,-72.))/vec3f(13.,24.,29.)));
  albedo = mix(albedo,baseNeck*vec3f(1.04,.981,.981),.52*earRoot);
  detail = mix(detail,vec4f(128./255.,128./255.,.56,.98),.47*earRoot);
  // Retain low-frequency blood colour across the upper cheek and nose.
  // Keep the independent roughness, ridge and slope maps at full detail.
  let baseLayer = textureSampleBias(skin_albedo,samp,uv,1.16).rgb;
  let blendLayer = face*(1.-orbit)*(1.-smoothstep(.473,.509,region.y))*(1.-earRoot);
  albedo=mix(albedo,baseLayer,.11*blendLayer);
  let centreLip = centre/.052;
  let p2 = centreLip*centreLip;
  let peak = exp(-pow(abs(centre-.0108)/.0063,2.));
  let upperLine = .5130-.0009*peak+.004*p2+.012*p2*p2;
  let lowerLine = .5424-.004*p2-.010*p2*p2;
  let lipDepth = min(.05-centre,min(region.y-upperLine,lowerLine-region.y));
  let lip = smoothstep(-.0034,.0028,lipDepth);
  let border = exp(-pow(abs(lipDepth+.0008)/.00115,2.)) * (1.-smoothstep(.034,.05,centre));
  let cheek = 1.-smoothstep(.02,.073,length(vec2f(centre-.090,region.y-.438)));
  let forehead = 1.-smoothstep(.043,.14,length(vec2f(centre,region.y-.276)));
  let nose = 1.-smoothstep(.01,.049,length(vec2f(centre,region.y-.44)));
  let temple = smoothstep(.088,.192,centre)*(1.-smoothstep(.28,.41,region.y));
  let ear = smoothstep(-55.,-42.,in.pos.y)*smoothstep(.224,.264,centre)
         *(1.-smoothstep(.481,.56,region.y))*(1.-smoothstep(1.,17.,in.pos.y));
  let lobe = ear*smoothstep(.383,.421,region.y);
  let neck = mix(smoothstep(.63,.787,region.y),1.,join);
  let underJaw = smoothstep(.59,.676,region.y)*(1.-smoothstep(.731,.815,region.y))*(1.-join);
  let pillar = 1.-smoothstep(.01,.056,length((vec2f(centre,region.y)-vec2f(.048,.535))*vec2f(1.,1.05)));
  albedo *= 1. + vec3f(-.018,.019,.004)*cheek + vec3f(.02,-.025,-.027)*nose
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
  albedo *= 1.-vec3f(-.045,.111,.060)*lip-vec3f(.106,.146,.153)*contact-.027*corners;
  let trough = (1.-smoothstep(.003,.019,abs(region.y-.393+.004*u*u+.001*u)))*shape;
  let shelf = (1.-smoothstep(.001,.017,abs(region.y-.398+.003*u*u)))*shape;
  let lidRoll = region.y-.398+.0037*u*u+.0013*u-.00043*f32(side);
  let foldLength = 1.-smoothstep(.54,1.27,abs(u-.12));
  let lidFold = foldLength*exp(-pow(abs(lidRoll)/.00186,2.));
  let blush = shape*exp(-pow(abs(lidRoll+.0045)/.0077,2.));
  albedo *= 1.-vec3f(.042,.052,.050)*trough+vec3f(.036,.028,.028)*shelf
          -vec3f(.034,.046,.045)*lidFold + vec3f(.012,-.014,-.013)*blush;
  // The physical rolls are in portrait_fit.upper_lid. Only restore
  // relief below the vertex spacing here, using the same path in mm.
  // Undo the roll in the eye frame. Both lid relief and the lash root
  // sit on the same local arc as the animated rim vertices.
  let socketAxis=normalize(frame.eye[1].xy-frame.eye[0].xy);
  let ex0=socketAxis*.999996 + vec2f(-socketAxis.y,socketAxis.x)*.002826;
  let localHead=in.pos.xy-(frame.eye[1].xy+frame.eye[0].xy)*.5;
  let socket=vec2f(dot(localHead,ex0),dot(localHead,vec2f(-ex0.y,ex0.x)));
  let eyeX = socket.x-.18;
  let localX = abs(eyeX);
  let q = (localX-31.71)/14.28;
  let restDrop = select(0.,.452,eyeX>0.);
  // Different temporal fall on the two photographed lids. Carry the
  // derivative into the fold normal so it turns with the fitted arc.
  let fall = select(.215,.98,eyeX>0.);
  let sweep = saturate((q+.291)/1.016);
  let tailDrop = fall*sweep*sweep*(3.-2.*sweep);
  let tailSlope = 6.*fall*sweep*(1.-sweep)/1.016;
  let foldArc = 5.20 + q*(.54 - q*(5.15-.48*q)) - restDrop - tailDrop - 2.5*blink;
  let crease = socket.y-foldArc;
  let cover = face*smoothstep(19.6,26.4,localX)*(1.-smoothstep(40.2,46.2,localX))
            * smoothstep(-18.,-7.,in.pos.z)*(1.-blink)*(1.-.56*blink);
  let width2 = .183 + .14*min(16.,pow(fwidth(crease),2.));
  let trench = cover*exp(-crease*crease/width2);
  let lidPad = cover*exp(-pow(abs(crease+1.53)/1.05,2.));
  let hood = cover*exp(-pow(abs(crease-1.32)/1.41,2.));
  let slopeY = .243*crease*trench/width2 - .125*(crease+1.53)*lidPad/1.1025
                - .12*(crease-1.32)*hood/1.9881;
  let foldAxis = vec3f(sign(eyeX)*(q*(10.3-1.44*q)-.54+tailSlope)/14.28,1.,0.);
  let underBrow = exp(-pow(abs(crease-1.42)/3.72,2.))*orbit*cover;
  albedo *= 1.-vec3f(.179,.248,.231)*trench-vec3f(.094,.15,.142)*underBrow;

  // Lash root shadow lies on the lash-bearing rim, below the fold.
  // Fit through the two upper meshes in the rest eye frame. The
  // outer rim falls more steeply on the viewer-right side.
  let lashArc = select(3.21+q*(.136+q*(-6.743+q*(1.563-.626*q))),
                       2.751+q*(-.459+q*(-7.253+q*(1.773-.273*q))),eyeX>0.);
  let sweepOut = smoothstep(.18,.84,q);
  let lidRise=-select(.207,.567,eyeX>0.)*exp(-pow(abs(q-.14)/.69,2.));
  let rimDelta = socket.y - (lashArc+.09+lidRise-.32*sweepOut-.126*frame.eye_smile[side]);
  let rootShadow = cover*exp(-rimDelta*rimDelta/(1.36+.58*q+.57*sweepOut));
  // A short soft penumbra on the outward face of the tarsal plate.
  // Taper it before either canthus and keep it off the ocular sheet.
  let outerLid = exp(-pow(abs(q-.805)/.348,2.)-pow(abs(rimDelta+.44)/2.35,2.));
  let socketShade = outerLid*face*(1.-blink)*smoothstep(-16.,-4.,in.pos.z);
  albedo *= 1.-socketShade*vec3f(.38,.507,.426);
  albedo *= 1.-vec3f(.697,.764,.712)*rootShadow;
  // Turn the epicanthal fold down with the nasal end of the lid.
  // Its underside is narrow. Do not carry a horizontal pigment stripe
  // across the exposed nasal wall beside the lacrimal lake.
  let ductX=localX-select(17.15,17.30,eyeX>0.);
  let ductY=socket.y+select(5.60,6.16,eyeX>0.);
  let innerCrease=exp(-pow(abs(ductX-.46*ductY-.19)/.61,2.)-pow(abs(ductY-.61)/1.49,2.))
                  *smoothstep(-12.,-6.,in.pos.z)*(1.-blink);
  albedo*=1.-vec3f(.147,.235,.204)*innerCrease;
  let nasalFold=exp(-pow(abs(ductX+1.57)/1.62,2.)-pow(abs(ductY-.32)/1.98,2.))
                  *smoothstep(-12.,-6.,in.pos.z);
  albedo*=1.+vec3f(.036,.086,.062)*nasalFold;
  if (rimOnly) { albedo = vec3f(.415,.208,.155); }
  // Adapt the 1c082d5 surface model to this face chart. Irregular
  // recesses darken the specular component; their bottoms remain warm.
  // No separate layer of opaque follicle dots is superimposed.
  let tile=textureSampleBias(clothes_detail,samp,in.uv*44.,-.35);
  let weight=face*(1.-.93*lip)*(1.-.63*orbit)*(1.-.27*nose)*(1.-.51*ear);
  let pore=(tile.z-.19)*weight;
  let ridge=(tile.w-.14)*weight;
  let hollow=max(.98-detail.w,0.)*weight;
  let lines=smileLines(region,side);
  let patchUV=(in.uv-vec2f(.44,.496))/vec2f(.12,.06);
  let lips=textureSampleGrad(lip_detail,samp,saturate(patchUV),dpdx(patchUV),dpdy(patchUV));
  let groove=lip*min(1.,1.26*(1.-lips.w));
  // Keep the medium-scale pore atlas independent of the studio
  // microtile. Gradually filter the added slope at long distances.
  let resolved = 1.-smoothstep(.31,.88,fwidth(socket.y));
  let midSkin = face*(1.-lip)*(1.-.84*orbit)*(1.-.47*ear)*(1.-.58*nose);
  let skinSlope=(detail.xy-128./255.)*(1.18+.48*midSkin*resolved-.61*lip-.31*unfolded);
  let lipSlope=1.42*lip*(lips.xy-128./255.);
  let slope=skinSlope+lipSlope+(tile.xy-128./255.)*(.70*weight)+.134*lines.xy+
      vec2f(.015*u,-.039)*lidFold*clamp(lidRoll/.0015,-1.,1.);
  // Projected texel coverage controls attenuation on small faces.
  // Preserve tactile detail near the camera, average unresolved sparkle at distance.
  let smallFace = 1. - smoothstep(.58,2.10,frame.params.y);
  let bridgePlane = exp(-pow(centre/.021,2.)-pow(abs(region.y-.388)/.053,2.));
  // Oil is concentrated on the tip and bridge. Broaden the specular
  // footprint on the neighbouring dry planes to keep two bright
  // reflections from merging across the cheek in three-quarter view.
  let dryCheek = exp(-pow(abs(localX-34.)/25.,2.)-pow(abs(socket.y+29.)/24.,2.))*face;
  // The lower lid has a broad dry plane next to a wet meniscus.
  // Follow the contracting cheek muscle, never the camera.
  let liftPad = smoothstep(.06,.89,frame.eye_smile[side]);
  let lidPadY = socket.y+8.6-2.4*q*q-.72*liftPad;
  let cushion = face*exp(-pow(abs(lidPadY)/4.32,2.)-pow(abs(q-.075)/.925,4.))
              * smoothstep(-19.,-5.,in.pos.z);
  let roughness=detail.z+(.095+.024*liftPad)*cushion+.029*dryCheek+.026*bridgePlane+.016*smallFace*face-.014*lip+.022*border+.05*pore-.031*ridge+.082*groove+.084*lines.z+.047*trench-.029*bottom+.066*orbit;
  detail=vec4f(slope+128./255.,clamp(roughness,.304,.79),detail.w*(1.-.108*lines.z));
  let cavity=clamp(max(pore,0.)+(2.42+2.78*nose)*hollow+.6*groove,0.,1.);
  albedo*=1.-((.67+.91*nose)*hollow+.065*max(0.,pore))*vec3f(.41,.86,.96);
  albedo*=1.+lip*(lips.z-.5)*vec3f(.49,.73,.65)-groove*vec3f(.13,.22,.20);
  var relief=clamp(1.-.064*pore+.33*(detail.w-.98)-.173*groove-.23*lines.z,.63,1.11);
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
  let grain = (fine.xy-128./255.)*throat*(.23+.25*broad);
  let axis = normalize(mix(vec3f(1.,0.,0.),vec3f(0.,0.,-sign(ng.x)),rotation));
  let offset = axis*grain.x+vec3f(0.,grain.y,0.);
  let curl = offset-slopeY*foldAxis;
  let n = normalize(chartNormal+curl-dot(curl,ng)*ng);
  albedo *= 1.+throat*(delta*.74+vec3f(.057,.071,.082)*(fine.w-fine.z+.036));
  relief *= 1.+throat*(.041*(fine.w-fine.z+.05)+.15*delta.g);
  // The throat follows the relaxed curve of the jaw.
  let dermis = normalize(mix(ng,n,.44+.21*midSkin+.12*lip));
  let atlas = region;
  let dx = dpdx(n);
  let dy = dpdy(n);
  let portrait = STUDIO && frame.sh[7].w > .5;
  let key = key_at(in.pos);
  let l = select(key.direction, normalize(frame.sun_dir.xyz * frame.sun_dir.w - in.pos), portrait);
  let nv = saturate(dot(n, v));
  // Preserve the directional normal response after skin diffusion.
  let litGrain=dot(n-ng,l)*smoothstep(-.28,.46,dot(ng,l));
  relief*=clamp(1.+(.136+.265*midSkin*resolved)*(1.-.54*smallFace)*(1.-.51*lip)*litGrain,.74,1.23);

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
    shadow = diffuse_shadow(in.pos, ng, 3.21+.89*nose+4.25*smoothstep(79.,138.,-in.pos.y)+13.9*smoothstep(-2.,14.,socket.y)*face);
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
    // The two original studio lobes run on the fitted normals and
    // gloss map, retaining the same cavity response at every distance.
// @claudia film
    shine *= (1.-.39*groove)*(1.-.47*neck-.36*ear);
    let edge = 1. - smoothstep(.27, .96, slant);
    // Attenuation under the short sides and the central sweep. The
    // moving groom supplies the directional component of the shadow.
    let hairShade = frame.sh[8].w*max(.29*temple,.26*ear)*smoothstep(.155,.23,atlas.y)*(1.-.49*shadow);
    let browShade = face * exp(-pow(abs(centre-.062)/.057,2.)-pow(abs(region.y-.346)/.038,2.));
    let fill = -.015 - .074*browShade - .010*clamp(ng.x,-.6,.6) + .047*ng.y;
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
      shine *= mix(.68,.92-.16*lip-.19*ear,face);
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
      diffuse *= vec3f(1.) - vermilion*vec3f(.193,.344,.307);
      diffuse *= mix(vec3f(1.), vec3f(.98,.903,.891),lip);
      relief *= 1.-.105*vermilion;
    }
  }
  // Contact shadow stays crisp across the diffusion filter. Keep the
  // oily return on the T-zone and lower lip instead of a metallic bridge.
  let noseWing = 1.-smoothstep(.46,1.,length((vec3f(abs(in.pos.x),in.pos.yz)-vec3f(9.6,-40.9,16.))/vec3f(5.8,3.6,9.)));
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
  // The lower inner wall has its own span on Zhou Zhizhi's atlas. The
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
  shine *= 1.-.09*nose-.10*forehead;
  // Malar highlight falls off before it reaches the tear trough.
  let malarUV = (vec2f(centre,region.y)-vec2f(.078,.418))/vec2f(.05,.033);
  let malar=exp(-dot(malarUV,malarUV));
  shine *= 1.-.031*malar;
  let film = lip*smoothstep(.002,.009,dv);
  shine *= (1.-.37*lip+.33*film-.43*contact)*(1.-.14*orbit+.03*nose-.22*neck);
  relief *= 1.-.15*bow-.108*trench-.041*corners-.036*noseWing-.34*duct-.025*lidFold;
  // Split albedo contrast between the diffusion pass and the surface.
  // Preserve the lip edge while scattering more over lobes and the neck.
  let roll = smoothstep(-.013,-.006,dv)*(1.-smoothstep(-.006,.001,dv));
  let meet = (1.-smoothstep(.0025,.0067,abs(dv)))*(1.-smoothstep(.035,.05,centre));
  // The narrow bony bridge gets a broader return than the nasal tip.
  shine *= 1.-.16*bridgePlane;
  let philtrumBed = exp(-pow(centre/.017,2.)-pow(abs(region.y-.498)/.017,2.));
  let chinPlane = (1.-smoothstep(.03,.068,centre))*(1.-smoothstep(.02,.052,abs(region.y-.583)));
  shine *= (1.-.74*philtrumBed)*(1.-.19*chinPlane-.12*nose);
  albedo *= 1.+border*vec3f(.063,.059,.044)-lip*vec3f(.019,.052,.058)-vec3f(.045,.079,.058)*roll*lip;
  shine *= 1.-.68*trench-.849*rootShadow-.096*underBrow;
  relief *= 1.-.098*meet-.024*roll*lip-.21*trench-.39*rootShadow-.067*underBrow;
  diffuse *= 1.-.055*philtrumBed;
  // Keep a trace of blood at thin ear edges and the alar lobule.
  let helixLight=ear*smoothstep(.22,.68,1.-slant);
  diffuse+=ear*vec3f(.085,.056,.047)*open*open;
  albedo*=1.+helixLight*vec3f(.125,-.011,-.057);
  // The philtrum receives indirect light through the shadow of the
  // columella. Limit the return beneath the lip and the mandibular edge.
  let softPad = exp(-pow(abs(centre-.014)/.021,2.)-pow(abs(region.y-.494)/.017,2.));
  let padShadow = softPad*(1.-smoothstep(.34,1.,diffuse.g));
  diffuse += vec3f(.095,.066,.046)*padShadow*open*(1.-duct);
  diffuse *= 1.-.13*softPad*(1.-padShadow);
  diffuse += (.060*cheek+.071*orbit)*vec3f(1.,.93,.84)*open*(1.-smoothstep(.27,1.01,diffuse.g));
  // Soft tissue around the socket and the planes of the philtrum
  // receive bounced light from the cheeks. Avoid an isolated waxy streak.
  let returnPad = face * exp(-pow(centre/.042,2.) - pow(abs(region.y-.498)/.023,2.));
  diffuse += returnPad*open*max(vec3f(0.), vec3f(.84,.81,.79)-diffuse)*.38;
  diffuse *= 1.-.087*returnPad*smoothstep(.68,1.05,diffuse.g);
  albedo *= 1.-orbit*vec3f(.072,.099,.081)*(1.-unfolded);
  shine *= 1.-.48*returnPad-.14*smallFace;
  let smileRim = exp(-pow(abs(centre-.047)/.0091,2.)-pow(abs(region.y-.527)/.0066,2.));
  albedo*=1.-smileRim*vec3f(.026,.077,.058);
  let smilePad = exp(-pow(abs(centre-.054)/.019,2.)-pow(abs(region.y-.518)/.025,2.));
  diffuse *= 1.-smilePad*vec3f(.036,.051,.047);
  // Feather the colour transition beside the lip. The pale muscle
  // around the mouth receives the same soft red glow as the cheeks.
  let lowerCheek = exp(-pow(abs(centre-.057)/.039,2.)-pow(abs(region.y-.516)/.040,2.))*(1.-lip);
  albedo*=1.-lowerCheek*vec3f(.012,.016,.011);
  albedo*=1.+lip*vec3f(.001,-.046,-.031);
  // Low, broad reflected light from the malar pads softens the
  // lateral nasal plane. Keep it clear of the alae and inner lid.
  let sidewall=exp(-pow(abs(centre-.021)/.014,2.)-pow(abs(region.y-.403)/.044,2.));
  diffuse+=.086*sidewall*open*(1.-orbit)*(1.-smoothstep(.43,.459,region.y));
  // One wide source with a narrow, moving reflection at grazing
  // incidence. No fixed highlight on the zygomatic arch.
  let softEdge=1.-smoothstep(.28,.89,dot(v,ng));
  shine*=(1.-.55*softEdge*face)*(1.-.117*orbit-.093*lip);
  // Pigment at the horizontal lid arc and alar crease. Widths and
  // angle follow anatomical coordinates even while the camera turns.
  let infra=abs(socket.x);
  let padY=socket.y+10.5-.013*(infra-33.)*(infra-33.);
  let pad=exp(-pow(abs(infra-31.)/13.6,2.))*exp(-pow(abs(padY)/2.94,2.))*face;
  albedo*=1.-pad*vec3f(.022,.039,.037);
  // The crease runs around the contracting cheek. The subject's
  // image-right dimple is higher and more pronounced in the still.
  let raised = smoothstep(-1.,1.,socket.x);
  let smileArc=infra-(15.3+.67*(-socket.y-43.));
  let nasolabial=exp(-pow(abs(smileArc)/2.75,2.)-pow(abs(socket.y+53.)/9.8,2.))*face;
  diffuse*=1.-vec3f(.027,.054,.048)*nasolabial;
  let dimpleX=infra-(30.2+1.8*raised)+.19*(socket.y+58.);
  let dimple=exp(-pow(abs(dimpleX)/1.94,2.)-pow(abs(socket.y+59.1-1.5*raised)/4.54,2.))*face;
  diffuse*=1.-dimple*vec3f(.169,.214,.191)*(.35+1.15*raised);
  let philtrumTone=exp(-pow(abs(socket.x)/6.,2.)-pow(abs(socket.y+53.)/6.14,2.))*face;
  diffuse*=1.-.083*philtrumTone;
  albedo*=1.+vec3f(.017,-.036,-.019)*cheek;
  // Diffuse return from the ivory visor above the brows.
  let underBill = exp(-pow(abs(socket.y-10.)/17.,2.))*face;
  diffuse+=vec3f(.072,.059,.043)*underBill*open;
  let lowerRoll = exp(-pow(abs(socket.y+66.)/5.3,2.)-pow(abs(infra)/20.,2.))*lip;
  albedo*=1.+vec3f(.041,-.045,.007)*lowerRoll;
  let softRim=pow(saturate(dot(ng,normalize(vec3f(-.82,.16,-.58)))),2.);
  diffuse+=.29*softRim*vec3f(1.,.891,.764)*open*face;
  // Do not carry the softbox specular lobe across the malar
  // cushion at grazing angles. Keep the small nose and lip reflections.
  let peach=exp(-pow(abs(infra-35.)/20.,2.)-pow(abs(socket.y+25.)/16.,2.))*face;
  shine*=1.-.081*peach-.047*nose-.077*orbit;
  albedo*=1.+peach*vec3f(.006,-.018,-.009);
  // A deep commissure is a tapered crease, with the warm colour
  // restricted to the contact edge. Relax the muscular pad around it.
  let oralEdge = smoothstep(.026,.049,centre)*lip;
  let oralLine = exp(-pow(abs(dv)/.0028,2.))*oralEdge;
  albedo*=1.+(oralEdge-oralLine)*vec3f(.102,.29,.24);
  relief*=1.-.162*oralLine;
  let mentalCrease = exp(-pow(abs(socket.y+77.)/3.65,2.)-pow(abs(infra)/15.,2.))*face;
  diffuse*=1.-mentalCrease*vec3f(.067,.093,.077);
  let moist = exp(-pow(abs(dv-.0048)/.0025,2.))*lip;
  shine*=1.+.22*moist;
  // Diffuse light reflected by the shoulder on the shadow side.
  // The bounce is independent of the camera and falls off before the ear.
  let shoulderBounce=pow(max(0.,dot(ng,normalize(vec3f(.77,-.38,.56)))),2.)*open;
  diffuse+=.097*shoulderBounce*face*vec3f(1.,.824,.678)*(1.-.78*lip-.67*ear);
  // Broad indirect fill under the cap. Darken the contact at the
  // corner of the mouth without darkening the whole upper lip.
  let templeBounce=exp(-pow(abs(socket.y-17.)/10.7,2.))*face;
  diffuse+=vec3f(.051,.044,.039)*open*templeBounce*(1.-shadow);
  let cleftShade=exp(-pow(abs(dv)/.0021,2.))*lip;
  let cornerPinch=exp(-pow(abs(infra-27.8)/3.9,2.)-pow(abs(socket.y+60.9)/2.87,2.))*face;
  relief*=1.-.072*cornerPinch-.071*cleftShade;
  diffuse*=1.-vec3f(.051,.084,.077)*cornerPinch;
  albedo*=1.+lip*vec3f(.039,-.022,.015);
  let infraorbitalReturn=exp(-pow(abs(socket.y+12.)/7.1,2.)-pow(abs(infra-33.)/17.4,2.))*face;
  diffuse+=vec3f(.061,.057,.047)*open*infraorbitalReturn;
  shine*=1.-.25*infraorbitalReturn;
  // Draw the ambient gradient from the cheek plane into the jaw.
  // The lower lid and upper lip retain their own specular lobes.
  let lantern = saturate(dot(dermis,normalize(vec3f(-.77,-.04,.53))));
  diffuse+=vec3f(.136,.109,.077)*lantern*open*face*(1.-lip*.89)*(1.-.98*duct);
  diffuse*=1.-.112*smoothstep(-.12,.65,dermis.x)*face;
  // Warm, irregular contact through the centre. The two short
  // commissures retain greater depth as they fold into the cheek.
  let seamBreak=smoothstep(.21,.86,lips.z+.22*lips.w);
  albedo*=1.+cleftShade*vec3f(.32,.127,.102)*seamBreak;
  let lipRoll=exp(-pow(abs(dv-.0042)/.006,2.))*lip;
  albedo*=1.+lipRoll*vec3f(.066,-.021,-.008);
  // A large near-side card and a flagged top light. Measure the local
  // response in millimetres so the inverse falloff, penumbra and damp
  // highlights stay on the actor while the view rotates.
  let frontMask = smoothstep(-47.,-12.,in.pos.z)*face;
  let visorShade = smoothstep(-12.,21.,socket.y)*frontMask;
  let valleyMask = exp(-pow(abs(socket.y+12.)/14.,2.)-pow(abs(infra-33.)/17.,2.))*frontMask;
  let shadowSide = smoothstep(-.28,.59,dot(dermis,normalize(vec3f(.87,.23,-.18))));
  let wrapDown = exp(-pow(abs(socket.y+62.)/29.,2.))*frontMask*smoothstep(11.,44.,infra);
  let upperCheek = exp(-pow(abs(socket.y+21.)/21.,2.)-pow(abs(infra-33.)/23.,2.))*frontMask;
  let cheekFill = smoothstep(-.39,.99,dot(dermis,normalize(vec3f(-.85,-.46,.32))));
  let cheekReturn = mix(.72,1.22,cheekFill);
  // A matte flag takes the near fill off the far cheek. Its
  // transition depends on the position of the key, not the camera.
  let keyAcross = -dot(vec3f(socket.x,0.,0.),l);
  let flag = smoothstep(-1.4,16.,keyAcross);
  let cheekPlane = exp(-pow(abs(infra-33.)/24.,2.)-pow(abs(socket.y+29.)/25.,2.))*frontMask;
  // The plane above the cheek is turning away from the large card.
  // Preserve the mobile inner cheek, easing the outer specular band.
  let zygoma = exp(-pow(abs(infra-56.)/14.,2.)-pow(abs(socket.y+23.)/21.,2.))
               * face*(1.-ear)*smoothstep(-57.,-19.,in.pos.z);
  shine*=1.-.261*zygoma;
  diffuse*=1.-.083*zygoma;
  let flagged = flag*(.075*cheekPlane+.095*upperCheek);
  let returnCard = mix(1.,.87,flag*smoothstep(-82.,-29.,socket.y));
  diffuse*=1.-.42*visorShade-.109*valleyMask;
  diffuse*=1.-.084*upperCheek*shadowSide;
  diffuse+=vec3f(.152,.142,.13)*wrapDown*cheekReturn*returnCard*open*(1.-.92*lip);
  diffuse+=vec3f(.041,.045,.049)*cheekFill*(.6*wrapDown+.96*peach)*open;
  let taperBrow=smoothstep(12.,23.,infra)*(1.-smoothstep(35.,51.,infra));
  let browCurve=13.94+2.19*sin((infra-16.)*.084)-sign(socket.x)*(.31+.87*smoothstep(30.,46.,infra));
  let browBase=exp(-pow(abs(socket.y-browCurve)/3.76,2.))*taperBrow*frontMask;
  albedo*=1.-vec3f(.581,.619,.606)*browBase;
  // Preserve a narrow, irregular water rim and separate the lip edge
  // from the beaded highlight at its centre.
  let lipBand=exp(-pow(abs(infra-7.3)/10.1,2.)-pow(abs(socket.y+68.)/3.15,2.))*lip;
  diffuse*=1.-vec3f(.158,.253,.246)*lip;
  let lipTuck = exp(-pow(abs(infra-26.3)/6.2,2.)-pow(abs(socket.y+60.)/4.8,2.))*frontMask;
  diffuse+=vec3f(.066,.041,.038)*lipTuck*(1.-.76*contact);
  // Compact glints retain normal detail at grazing angles. Keep the
  // tip moist and push the cheeks onto the wider second lobe.
  let noseBead=exp(-pow(abs(infra)/8.6,2.)-pow(abs(socket.y+37.)/7.6,2.))*frontMask;
  let sourceToSkin=normalize(vec3f(-724.,354.,1771.)-in.pos);
  // The narrow reflection is split by the pores. It sits above the
  // wider source, strongest on the tip. Filter roughness with the
  // projected normal variance before mixing back at portrait scale.
  let oilPad=cheekPlane*(1.-cushion)*(1.-orbit)*(1.-lip)*(1.-softEdge);
  let tinyReflection=ggx(n,v,sourceToSkin,clamp((.85-.082*noseBead)*rough,.27,.54),vec3f(.038,.036,.034));
  shine+=tinyReflection*(.34*noseBead+.194*lipBand+.09*bridgePlane+.083*oilPad)*shadow*open*(1.-.62*cavity);
  shine*=1.-.26*visorShade;
  diffuse*=1.-flagged*vec3f(.859,.953,.944);
  shine*=1.-.46*flagged-.033*cheekPlane;
  let lateralNose=exp(-pow(abs(infra-13.)/6.2,2.)-pow(abs(socket.y+43.)/6.7,2.))*frontMask;
  diffuse+=vec3f(.094,.084,.079)*lateralNose*flag*(1.-duct);
  // Warmth of the thinner skin at the tip and nostril rim.
  albedo*=1.-vec3f(.029,.06,.041)*(noseBead+.41*lateralNose);
  diffuse*=1.-vec3f(.091,.191,.152)*duct;
  let browTone=exp(-pow(abs(socket.y-17.)/10.6,2.))*frontMask;
  diffuse*=1.-vec3f(.166,.24,.20)*browTone;
  let eyelidFill=exp(-pow(abs(socket.y-6.)/3.3,2.))*orbit;
  diffuse+=vec3f(.182,.137,.095)*eyelidFill*open;
  let labialPocket=exp(-pow(abs(infra-27.)/3.16,2.)-pow(abs(socket.y+59.4)/3.5,2.))*frontMask;
  diffuse*=1.-(.13+.17*flag)*labialPocket;
  // The smiling cheek turns away near the philtrum. The little
  // triangular plane over the chin is only exposed on the lit side.
  let laughFold = exp(-pow(abs(infra-18.8)/6.75,2.)-pow(abs(socket.y+53.)/7.9,2.))*frontMask;
  let planeBelowLip = exp(-pow(abs(infra-19.)/12.5,2.)-pow(abs(socket.y+78.)/9.6,2.))*frontMask;
  let chinBall = exp(-pow(abs(infra)/17.,2.)-pow(abs(socket.y+91.)/10.1,2.))*frontMask;
  diffuse*=1.-.219*flag*laughFold-.105*planeBelowLip*flag;
  diffuse*=1.-vec3f(.078,.152,.144)*chinBall;
  diffuse+=vec3f(.113,.124,.133)*planeBelowLip*(1.-flag)*open*(1.-lip);
  albedo*=1.+vec3f(-.015,.009,.013)*cheekPlane;
  diffuse*=1.-.061*(1.-flag)*valleyMask;
  shine*=1.+.148*lipBand-.109*noseBead;
  // Separate the narrow warm contact line from the dry lip roll.
  // A damp lower lip has a broken, pigmented edge, most visible when
  // the upper roll narrows in a closed smile.
  let tuck=1.-smoothstep(.001,.0047,abs(dv+.00048*(lips.z-.54)));
  let pinch=exp(-pow(abs(infra-26.2)/3.65,2.)-pow(abs(socket.y+60.7)/2.3,2.))*frontMask;
  diffuse*=1.-vec3f(.245,.31,.27)*pinch*(1.-.58*flag);
  albedo*=1.+vec3f(.13,.061,.039)*tuck*lip*(1.-oralEdge);
  // A short contact line tapers into two soft, illuminated lip rolls.
  let junction=1.-smoothstep(.00032,.00295,abs(dv+.00067*(lips.z-.54)));
  let centreMeet=1.-smoothstep(9.,23.,infra);
  let rollReturn=smoothstep(7.,17.,infra)*(1.-smoothstep(21.,27.,infra));
  albedo*=1.-vec3f(.35,.581,.467)*junction*lip*(.55+.45*centreMeet)*(.71+.52*lips.w);
  diffuse*=1.+vec3f(.179,.395,.32)*lip*rollReturn*(1.-.81*flag);
  relief*=1.-(.043+.065*groove)*lip*tuck;
  shine*=1.-.27*lipBand-.55*pinch;
  // The near cheek reflects the soft card, the far nasolabial fold
  // and nasal bridge remain in partial shade under the visor.
  let creaseBed=exp(-pow(abs(infra-18.)/8.,2.)-pow(abs(socket.y+53.)/8.,2.))*frontMask;
  let radixShade=exp(-pow(abs(infra-8.)/6.,2.)-pow(abs(socket.y+20.)/15.,2.))*frontMask;
  let chinReturn=exp(-pow(abs(infra-37.)/18.,2.)-pow(abs(socket.y+70.)/14.,2.))*frontMask;
  diffuse*=1.-flag*(.124*creaseBed+.116*radixShade);
  diffuse+=vec3f(.081,.073,.072)*chinReturn*open*(.42+.58*flag);
  let alar=exp(-pow(abs(infra-14.9)/5.5,2.)-pow(abs(socket.y+42.6)/6.5,2.))*frontMask;
  diffuse+=vec3f(.054,.058,.057)*alar*open*(1.-duct);
  let rimOcclusion=exp(-pow(abs(infra-9.83)/3.83,2.)-pow(abs(socket.y+42.5)/2.41,2.))*frontMask;
  diffuse*=1.-vec3f(.364,.511,.417)*rimOcclusion*(1.-.65*duct);
  albedo*=1.-vec3f(.029,.042,.058)*cheekPlane;
  // The fold from the wing of the nose to the lifting cheek lies
  // under a broader specular lobe. Oil stays local to the wing.
  let softFold=exp(-pow(abs(infra-20.)/9.,2.)-pow(abs(socket.y+40.)/14.,2.))*frontMask;
  shine*=1.-.21*alar-.339*softFold;
  let jawUnder=exp(-pow(abs(infra-14.)/21.,2.)-pow(abs(socket.y+84.)/20.,2.))*frontMask;
  diffuse*=1.-jawUnder*(.032+.147*flag);
  diffuse*=1.-vec3f(.077,.092,.094)*cheekPlane*(1.-.814*flag);
  // Warm light from the visor rolls into the upper lip on the lit side.
  diffuse+=vec3f(.105,.073,.056)*lip*(1.-flag)*(1.-tuck)*(1.-smoothstep(-.004,.002,dv));
  relief*=1.-.102*oralLine*(.38+.62*raised);
  // Light from the chest is warmer than the cap. Do not leave a dark
  // collar where the shoulder and head charts meet.
  let throatPlane=exp(-pow(abs(socket.y+116.)/28.,2.))*(1.-smoothstep(32.,74.,infra));
  diffuse+=vec3f(.034,.026,.021)*throatPlane*open*nl*smoothstep(-84.,-34.,in.pos.z);
  // Limit the broad card at its grazing angle. The pinna has
  // lower specular energy, deep conchal shadows and a thin rim.
  let auricleMask=ear*smoothstep(52.,68.,infra)*smoothstep(-119.,-100.,in.pos.z)
                     *(1.-smoothstep(-73.,-51.,in.pos.z));
  let cartilageThin=1.-smoothstep(2.,10.,in.ao_thickness.y);
  let cupShade=auricleMask*(1.-smoothstep(.24,.78,open));
  albedo*=1.+auricleMask*vec3f(.053,-.013,-.043)*cartilageThin;
  relief*=1.-.157*cupShade;
  // Colour and occlusion track the helix and the thin mobile lobe.
  // Keep the pinna rim and tragus distinct at a grazing view.
  let underside=auricleMask*smoothstep(27.,44.,-socket.y);
  let rimBounce=pow(saturate(dot(ng,normalize(vec3f(.16*sign(socket.x),.76,.63)))),2.);
  // Only the outer helix sees the warm card. The concha and the
  // intertragic notch retain the cavity signal from the actual pinna.
  let edgeLight = auricleMask*open*open*smoothstep(.55,.91,open);
  diffuse+=edgeLight*vec3f(.118,.103,.091)*(.26+.58*nl+1.07*rimBounce);
  let fossa = auricleMask*(1.-smoothstep(.45,.83,in.ao_thickness.x));
  let cartilageTint=auricleMask*cartilageThin;
  let raisedRim=cartilageTint*smoothstep(.62,.91,in.ao_thickness.x);
  diffuse*=1.-fossa*vec3f(.26,.36,.376);
  diffuse+=raisedRim*open*vec3f(.124,.064,.043)*(.47+.56*rimBounce);
  albedo*=1.+cartilageTint*vec3f(.026,-.038,-.051);
  shine*=1.-.43*fossa-.114*cartilageTint;
  relief*=1.-.154*fossa;
  diffuse*=1.-.146*cupShade;
  albedo*=1.+vec3f(.036,-.027,-.041)*underside;
  let edgeFalloff=1.-smoothstep(.27,.85,slant);
  shine*=1.-.11*auricleMask-.24*edgeFalloff*orbit;
  // Keep natural variation visible after subsurface diffusion.
  // Preserve the wet mouth and eyes and let under-sampled pixels
  // converge to the wide-lobe average.
  let midtoneSkin=face*(1.-.94*lip)*(1.-.77*orbit)*(1.-.72*ear);
  let textureDifference=textureSampleBias(skin_albedo,samp,uv,-.19).rgb
                        -textureSampleBias(skin_albedo,samp,uv,2.17).rgb;
  relief*=1.+clamp(dot(textureDifference,vec3f(.071,.133,.039)),-.052,.048)*midtoneSkin;
  diffuse*=1.-.063*midtoneSkin*cheekPlane*(1.-.84*flag);
  // Keep the low-amplitude pigment in the shadow of the temple.
  // A broad skin-coloured return follows the profile instead of
  // following the edge of the screen as the face turns.
  let templeSkin = (1.-smoothstep(.05,.85,abs(ng.z)))*midtoneSkin
                 * smoothstep(-83.,-47.,in.pos.z)*smoothstep(-109.,-68.,in.pos.y);
  let sideScatter = saturate(dot(dermis,normalize(vec3f(.56*sign(ng.x),.51,.29))));
  diffuse += templeSkin*open*(.019+.088*sideScatter)*vec3f(1.,.78,.594);
  let sharpFraction = .539+.075*lip-.072*orbit-.108*ear-.119*neck+.059*templeSkin;
  // Fade the grazing flare from the hairline to the nape. The
  // front of the jaw stays illuminated at the same exposure.
  let nape = smoothstep(56.,98.,-in.pos.y)*(1.-smoothstep(-69.,-16.,in.pos.z));
  shine *= 1.-.53*nape;
  // Avoid a clipped stripe below the eye as the broad studio light
  // crosses the zygomatic plane. Preserve the hue of both lobes and
  // leave the lip, waterline and nasal tip at their own roughness.
  let upperPad = frontMask*exp(-pow(abs(infra-34.)/23.,2.)-pow(abs(socket.y+16.)/16.,2.));
  let radiance = max(0.,dot(shine,vec3f(.2126,.7152,.0722))*clear);
  shine *= (1.-.144*upperPad)/(1.+2.54*upperPad*radiance);
  // Keep the broad shoulder of the key below the film response of
  // the lips. At distance only the averaged reflectance survives.
  let wetSurface=max(lip,select(0.,1.,rimOnly));
  let skinFilm=.61+.16*oilPad+.135*noseBead+.092*bridgePlane;
  let filmWeight=mix(mix(skinFilm,.487,smallFace),.926,wetSurface);
  shine*=filmWeight/(1.+(1.-wetSurface)*radiance*(.76+.51*smallFace));
  // Local fill from the light canvas. The cooler side of the face
  // faces away from the key. Drive it from surface direction and
  // visibility, avoiding a flat colour ramp over the entire head.
  let skyFill=saturate(dot(dermis,normalize(vec3f(.74,.31,.69))));
  let pinkReturn=(.057*cheekPlane+.031*wrapDown+.027*templeSkin)*open;
  diffuse+=vec3f(.94,.83,1.03)*skyFill*pinkReturn*(1.-wetSurface);
  let portraitSkin=1.-.84*wetSurface;
  let litCheek=cheekPlane*(1.-flag);
  let farMouth=flag*frontMask*exp(-pow(abs(socket.y+57.)/18.,2.)-pow(abs(infra-21.)/18.,2.));
  // Reduce the grey return on the far nasolabial plane. Open the
  // key-side shadows just enough to preserve colour in the skin.
  diffuse*=1.-portraitSkin*(vec3f(.041,.048,.051)+.029*smallFace
                         +.168*farMouth-.164*litCheek);
  diffuse*=1.-vec3f(.144,.213,.177)*dimple*select(.23,1.,socket.x>0.);
  let vermilionEdge=lip*smoothstep(6.,24.,infra);
  diffuse*=1.-vec3f(.047,.108,.095)*vermilionEdge;
  // Thin pink undertone and shallow relief on the upper malar pad.
  // Weaken the diffuse pore contrast on that thin skin only.
  relief=mix(relief,1.,.134*peach);
  diffuse+=open*litCheek*vec3f(.104,.099,.109)*(1.-.87*orbit);
  shine*=1.+.19*noseBead+.072*litCheek;
  let diffuseLuma=dot(diffuse*albedo,vec3f(.2126,.7152,.0722));
  diffuse/=1.+portraitSkin*.215*max(0.,diffuseLuma-.365);
  relief *= 1.-.187*socketShade;
  let rearRim=1.-.76*nape;
  let crisp = pow(dot(albedo, vec3f(0.2126, 0.7152, 0.0722)) * 4.0 + .01,sharpFraction);
  let portraitResult = SceneOut(vec4f(min(shine * clear, vec3f(6.0)), crisp * relief * smoothstep(0.1, 0.8, detail.w)), vec4f((diffuse * albedo + 0.5 * rearRim * rim) / crisp, 1.0 / in.clip.w));
  // Transfer both the scattered and sharp layers at the common ring.
  // Position and normal use the same model scale on both sides.
  // Start the torso response at the hyoid, keeping the anterior
  // tip of the chin on the face chart. Both paths meet at the sewn rim.
  let neckWeight=mix(smoothstep(99.,133.,-in.pos.y),
    smoothstep(108.,134.5,-in.pos.y),smoothstep(-17.,0.,in.pos.z));
  let pitchX=length(dpdx(in.pos));
  let pitchY=length(dpdy(in.pos));
  if (neckWeight>0.) {
    let throatIn=Cloth(in.clip,in.pos,in.normal,vec3f(0.,0.,3.),in.ao_thickness.x,in.pos);
    let lower=forearm(throatIn,v,ng,pitchX,pitchY);
    return SceneOut(mix(portraitResult.color,lower.color,neckWeight),
                    mix(portraitResult.skin,lower.skin,neckWeight));
  }
  return portraitResult;
}
// @zhou neck
