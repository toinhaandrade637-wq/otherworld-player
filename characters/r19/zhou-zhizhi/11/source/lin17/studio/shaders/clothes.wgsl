// Cotton and edge binding share the shirt draw. Coordinates are in rest mm.
struct Cloth {
  @builtin(position) clip: vec4f,
  @location(0) pos: vec3f,
  @location(1) normal: vec3f,
  @location(2) weave: vec3f,
  @location(3) ao: f32,
  @location(4) chart: vec3f,
}

@vertex fn vs(@location(0) p: vec3f, @location(1) n: vec3f, @location(2) uv: vec2f, @location(3) aux: vec2f) -> Cloth {
  // Unpack the resting coordinates per vertex, before interpolation.
  // Each nail and its joint creases then follow the same triangle.
  var chart=p;
  var kind=aux.y;
  if (kind < -256.) {
    let code=u32(-1.-kind);
    let bytes=vec3f(f32(code&255u),f32((code>>8u)&255u),f32(code>>16u));
    chart-=(bytes-vec3f(221.,123.,234.))*vec3f(sign(p.x)/10.,-1./15.,1./11.);
    kind=3.;
  }
  return Cloth(frame.view_proj * vec4f(p,1.), p, n, vec3f(uv,kind),aux.x,chart);
}

// Smooth variations in the dyebath and yarn. Evaluate in garment space
// so folds, shading and thread direction travel together as the model moves.
fn dye_cell(q: vec2f) -> f32 {
  var z = fract(q.xyx * vec3f(.1031,.1030,.0973));
  z += dot(z,z.yxz + 33.33);
  return fract((z.x + z.y) * z.z) - .5;
}
fn dye_field(q: vec2f) -> f32 {
  let a = floor(q);
  let b = fract(q);
  let f = b*b*(3.-2.*b);
  return mix(mix(dye_cell(a),dye_cell(a+vec2f(1.,0.)),f.x),
             mix(dye_cell(a+vec2f(0.,1.)),dye_cell(a+vec2f(1.)),f.x),f.y);
}
// Integral of a periodic inset. A footprint wider than one repeat
// converges to the mean amount of indigo, including at oblique angles.
fn ink_area(x: f32, width: f32) -> f32 {
  return floor(x)*width + clamp(fract(x)-.5+.5*width,0.,width);
}
fn ink(x: f32, width: f32) -> f32 {
  let footprint = max(.047,fwidth(x));
  let a = ink_area(x+.5*footprint,width)-ink_area(x-.5*footprint,width);
  return mix(saturate(a/footprint),width,smoothstep(.6,1.22,footprint));
}
// Wrist space uses the same millimetres as the standing rig. A second,
// independent coordinate system keeps fine skin structure off the UV pole.
fn sqbell(x:f32) -> f32 { return exp(-x*x); }

// Sparse vellus shafts lie down towards the wrist. The cell fully encloses
// each tapered filament. Pixel footprint controls coverage and disappearance.
fn down_hair(uv:vec2f,pixel:f32) -> f32 {
  let q=uv*vec2f(.51,.303);
  let cell=floor(q);
  let a=dye_cell(cell);
  let b=dye_cell(cell+vec2f(3.61,29.84));
  let c=dye_cell(cell+vec2f(-12.51,13.4));
  let d=fract(q)-.5;
  let y=d.y*(1.45+.95*a)-.21*b;
  let x=d.x-.58*b-(.34+.51*c)*y-.37*y*y;
  let radius=.009+.38*pixel;
  return (.011/radius)*sqbell(x/radius)*smoothstep(-.37,.20,y)*(1.-smoothstep(.29,.39,y))
       *smoothstep(-.36,.27,c)*(1.-smoothstep(.45,1.15,pixel));
}

// A skin crease has a soft valley and opposite slopes on its two
// sides. Conserve integrated darkness as its width falls below a pixel.
fn hand_fold(d:f32,width:f32,pixel:f32) -> vec2f {
  let span=sqrt(width*width+.31*pixel*pixel);
  let q=d/span;
  let coverage=width/span;
  return vec2f(1.,-1.85*q*coverage)*sqbell(q)*coverage;
}

// The limbs are part of the lower costume packet but carry their own
// dermal diffuse output. Specular and fine surface relief bypass SSS.
fn forearm(sceneIn:Cloth,v:vec3f,sceneNormal:vec3f,px:f32,py:f32) -> SceneOut {
  // Inverse of the resting wrist and forearm rotations, in model mm.
  // Creases, nail beds and tendons use their original material chart.
  // Only the final lighting normal returns to the new standing pose.
  let left=sceneIn.pos.x>0.;
  let s=select(-1.,1.,left);
  // Keep lighting in the posed frame and trace nail beds and creases
  // in the original frame. No dependence on a neighbouring finger.
  var settledIn=sceneIn;
  settledIn.pos=sceneIn.chart;
  let h=select(vec3f(-167.149758454,-698.660542940,-27.420289855), vec3f(167.149758454,-696.962645466,-27.420289855),left);
  let axis=normalize(select(vec3f(-.1919,.8777,-.4391),vec3f(.2065,.8733,-.4412),left));
  let forward=normalize(cross(vec3f(s,0.,0.),axis))*s;
  let outward=normalize(cross(axis,forward))*s;
  let newWrist=select(vec3f(-222.504468394,-723.346767166,-86.790621135), vec3f(226.858844959,-721.429372535,-81.427798544),left);
  let foreUndo=mat3x3f(select(vec3f(0.687476990,0.471407209,0.552404409),vec3f(0.700441651,-0.481071829,-0.527210953),left),
    select(vec3f(-0.347509994,0.881475765,-0.319745648),vec3f(0.376473010,0.876606375,-0.299715425),left),
    select(vec3f(-0.637661503,0.027851723,0.769813022),vec3f(0.606341130,0.011452472,0.795122176),left));
  let palmUndo=mat3x3f(select(vec3f(0.753560404,0.309380893,0.580026017),vec3f(0.771515997,-0.320454393,-0.549610816),left),
    select(vec3f(-0.387893986,0.921621108,0.012360803),vec3f(0.413675688,0.909011997,0.050691367),left),
    select(vec3f(-0.530740024,-0.234303215,0.814504162),vec3f(0.483358554,-0.266469833,0.833881488),left));
  // Analytic inverse of Zhou's relaxed palm sweep in zbody.forearm.
  // Undo the inward roll and longitudinal flex before reading the
  // digit charts. The two hands have different resting angles.
  let armD=-settledIn.pos.y;
  let rampPalm=smoothstep(603.,687.,armD);
  let travel=armD-697.-1.52*s;
  let sweep=smoothstep(43.,144.,travel);
  let yaw=(.468+.039*s)*rampPalm;
  let cy=cos(yaw);
  let sy=s*sin(yaw);
  let turnHand=mat3x3f(vec3f(cy,0.,-sy),vec3f(0.,1.,0.),vec3f(sy,0.,cy));
  let littleSide=smoothstep(17.,83.,-settledIn.pos.z);
  let proxCurl=smoothstep(71.,124.,travel+9.*littleSide);
  let tipCurl=smoothstep(114.,153.,travel+13.*littleSide);
  let shiftX=225.6+.43*s-(6.05+.92*s)*sweep-(3.3+2.1*littleSide)*proxCurl-(4.3+1.65*littleSide)*tipCurl;
  let shiftZ=-47.+3.74*s+.17*travel+2.*sweep;
  let palmOffset=transpose(turnHand)*(settledIn.pos-vec3f(shiftX*s,-697.-1.52*s,shiftZ));
  let palmScale=mix(vec3f(1.),vec3f(.843,.903,.867),rampPalm);
  let restored=(palmOffset+vec3f(0.,0.,.158*travel))/palmScale;
  let offset=mix(settledIn.pos-newWrist,restored,rampPalm);
  let carpusDepth=-dot(foreUndo*offset,axis);
  let initial=smoothstep(-8.,45.,carpusDepth);
  let jointDepth=mix(carpusDepth,-dot(palmUndo*offset,axis),initial);
  let flex=smoothstep(-8.,45.,jointDepth);
  let undo=foreUndo*(1.-flex)+palmUndo*flex;
  var in=sceneIn;
  in.pos=h+undo*offset;
  let ng=normalize(undo*(palmScale*(transpose(turnHand)*sceneNormal)));
  let p=in.pos-h;

  let u=dot(p,forward);
  let t=dot(p,axis);
  let w=dot(p,outward);
  let nail=in.weave.x>190.;
  let back=smoothstep(-13.,17.,w);
  let elbow=sqbell((armD-478.)/31.);
  let wrist=sqbell(travel/24.);
  let limb=smoothstep(142.,222.,armD);
  let dorsalArm=smoothstep(-.65,.52,sceneNormal.x*s-.31*sceneNormal.z);
  let mark=vec2f(u-.46*w,t)+vec2f(70.*s,-34.*s);
  let mark2=vec2f(w+.34*u,t-.26*w);
  let pixel=max(.033,min(.5*(px+py),min(px,py)*1.68));
  // The jugular notch and both sides of the joined neck share one
  // chart. Only the distal arm needs the inverse wrist transform.
  let proximalArm=1.-smoothstep(515.,645.,armD);
  let xyChart=sceneIn.pos.xy+vec2f(.29,-.18)*sceneIn.pos.z;
  let zyChart=sceneIn.pos.zy+vec2f(.15,.27)*sceneIn.pos.x;
  let sideWeight=smoothstep(.38,.89,abs(sceneNormal.x));
  let warmField=dye_field(.034*xyChart)+.61*dye_field(.061*zyChart);
  let bloodField=dye_field(.117*xyChart+.54*warmField)+.64*dye_field(.193*zyChart);
  let cellField=mix(dye_field(.79*xyChart),dye_field(.79*zyChart),sideWeight);
  let deep=mix(dye_field(.039*mark2)+.6*dye_field(.075*mark),warmField,proximalArm);
  let flush=mix(dye_field(mark*.146)+.48*dye_field(mark2*.33),bloodField,proximalArm);
  let fine=mix(dye_field(mark*.87)+.42*dye_field(mark2*2.24),cellField,proximalArm);
  // Blend across the wrist's two tangent charts so the side of the
  // thumb and front flexors do not sample the pole as long streaks.
  // Resolve the finer grain in mm. The arm chart is tighter than
  // the palm. Compute the mip for each chart before blending them,
  // including the contraction of the wrist in its resting pose.
  let texels=f32(textureDimensions(clothes_detail,0).x);
  let wristLevel=max(0.,log2(pixel*texels*(1.+.13*rampPalm)/18.4)-.19);
  let armLevel=max(0.,log2(pixel*texels/12.1));
  let frontFacing=smoothstep(.21,.89,abs(dot(ng,forward)));
  var wristTile=mix(textureSampleLevel(clothes_detail,samp,mark/18.4,wristLevel),
                   textureSampleLevel(clothes_detail,samp,mark2/18.9,wristLevel),frontFacing);
  // At macro distances the large, crossed sulci become visible as a
  // repeating triangular pattern. Keep the hand chart fixed to the skin
  // while fading into a finer footprint of Claudia's four-plane tile.
  // The transition only starts once a 0.4 mm cell spans two pixels.
  if (frame.params.y>5. && armD>595.) {
    let closeDetail=smoothstep(5.,8.5,frame.params.y)*smoothstep(595.,670.,armD);
    let handLevel=max(0.,log2(pixel*texels*(1.+.13*rampPalm)/7.32)-.23);
    let palmUV=(mark+vec2f(.34*deep,.22*flush))/7.32;
    let sideUV=(mark2+vec2f(.23*flush,-.30*deep))/7.81;
    let pores=mix(textureSampleLevel(clothes_detail,samp,palmUV,handLevel),
                  textureSampleLevel(clothes_detail,samp,sideUV,handLevel),frontFacing);
    wristTile=mix(wristTile,pores,.945*closeDetail);
  }
  let shoulderTile=mix(textureSampleLevel(clothes_detail,samp,xyChart/12.1,armLevel),
                       textureSampleLevel(clothes_detail,samp,zyChart/12.1,armLevel),sideWeight);
  let follicle=mix(wristTile,shoulderTile,proximalArm);
  let scale=1.-smoothstep(.44,1.43,pixel);
  let resolved=1.-smoothstep(.29,.95,pixel);
  let pore=resolved*(follicle.z-.19);
  let fleck=resolved*(follicle.w-.14);
  // Pigmentation tracks the exposed back of the forearm. Blending
  // through the wrist avoids a bright band when a finger turns away.
  // The resting wrist rotates through the forearm chart. Carry the
  // exposure gradient across that turn before following the skin on
  // the back of the hand. Its tint must not jump at the thumb base.
  let foreTan=.21+.58*dorsalArm;
  let palmTan=.56*smoothstep(-.60,1.,dot(ng,outward)+.22*dot(ng,forward))
              +.29*smoothstep(-24.,25.,w)+.15*foreTan;
  let tan=mix(foreTan,palmTan,smoothstep(-87.,41.,travel));
  let knuckle=sqbell((t+35.)/24.);
  let side=smoothstep(.0,14.,w);
  let path=.056*t+3.4*sin(t*.036+1.4*s)+.046*u*sin(t*.072);
  let cephalic=(u-12.-path)/2.08;
  let fork=(u-8.-path+.31*(t-35.))/1.38;
  let vessel=(.82*sqbell(cephalic)+.66*sqbell(fork)*sqbell((t-8.)/40.))
              *sqbell((t-52.)/82.)*side;
  // The dorsal arch and the radial eminence follow the posed bones.
  let branch=(u+3.4+.085*t+1.83*sin(.068*t+.78*s))/2.6;
  let radial=w-6.3+.091*t+2.16*sin(.063*t+.71*s)+1.52*deep;
  let tributary=sqbell(radial/2.05)*sqbell((t-64.)/67.)+
                .55*sqbell((radial-.36*(t-47.))/1.54)*sqbell((t-75.)/31.);
  let vein=.46*vessel+.34*side*sqbell(branch)*sqbell((t-38.)/58.)+
           .42*tributary*smoothstep(8.,23.,u);
  let eminence=sqbell((t-14.+.19*u)/16.)*sqbell((u-21.)/12.);
  let ulna=sqbell((t-27.)/18.)*sqbell((u+20.)/14.)*back;
  let tendon=u-8.7-.107*t+1.47*sin(.055*t+.24*s);
  let cord=sqbell(tendon/3.6)*sqbell((t-39.)/59.)*back;
  let joint=-travel+.095*u+.004*u*u+1.23*sin(u*.118+s);
  let crease=(sqbell((joint-2.)/.62)+.53*sqbell((joint+3.)/.56))
              *sqbell((u-4.)/22.)*(.08+.66*(1.-back))*scale;
  let pit=pow(clamp(follicle.z-.24,0.,1.),1.15)*resolved;
  let hairUV=vec2f(.76*w+.68*u,t-.18*w)+.69*vec2f(deep,flush);
  let filament=down_hair(hairUV,pixel)*(.26+.33*tan)*smoothstep(-24.,56.,t)*limb;
  let mottling=mix(dye_field(mark2*.098+.54*deep)+.61*dye_field(mark*.25+.27*flush),
                   dye_field(.239*xyChart+.43*bloodField)+.58*dye_field(.17*zyChart),proximalArm);
  let creaseElbow=armD-477.8+.161*(abs(sceneIn.pos.x)-185.)+.87*s+1.21*deep;
  let crook=sqbell((abs(sceneIn.pos.x)-180.)/21.)*smoothstep(.27,.92,sceneNormal.z)*
            (sqbell(creaseElbow/1.57)+.48*sqbell((creaseElbow+6.2)/1.08));
  // Warm joints and soft transitions to the less exposed volar skin.
  let warmth=(.36+.40*dorsalArm)*elbow+.14*wrist+.22*knuckle+.31*flush+.24*deep
            +.27*eminence+.26*ulna+.17*sqbell((t-143.-.32*u)/51.);
  var base=mix(vec3f(.558,.345,.267),vec3f(.509,.281,.216),.83*tan+.11*deep);
  base*=1.+vec3f(.082,-.033,-.069)*warmth+vec3f(.035,.029,.016)*deep
         +vec3f(.018,.035,.038)*flush+.014*fine*scale;
  base*=1.-vec3f(.174,.016,-.024)*vein-.061*crease-.082*crook;
  base*=1.+vec3f(.037,.013,.008)*mottling+vec3f(.036,-.017,-.025)*deep;
  base*=1.+vec3f(.015,.064,.066)*cord-vec3f(.016,.041,.051)*warmth;
  // Hand detail is attached to the original arm UVs. Longitudinal
  // coordinates measured on the two hands agree even though the right
  // wrist sits 1.65 mm lower. Use the posed z only to separate digits,
  // leaving room for the small lateral drift at the knuckles.
  let depth=-in.pos.y-select(1.65,0.,left);
  // Blend the exposed forearm into the hand along the carpal axis.
  // The old bind Y cuts obliquely across the two wrist prominences.
  let handAmount=smoothstep(-64.,51.,travel);
  let wristBed=smoothstep(-76.,9.,travel)*(1.-smoothstep(18.,92.,travel));
  let radialSkin=smoothstep(-.64,.80,dot(ng,forward));
  base*=1.+wristBed*(vec3f(.013,.027,.032)*(.56+.44*radialSkin)
                     +vec3f(.020,-.012,-.013)*(.30+flush+.44*ulna));
  var plateGlint=0.;
  var nailFold=0.;
  var furrows=0.;
  var digitBack=0.;
  var handSlope=vec3f(0.);
  var keratin=0.;
  var roughShift=0.;
  var thinPad=0.;
  var jointSkin=0.;
  var capillaryBed=0.;
  var padLight=0.;
  var nailRough=.40;
  var handDetail=1.;
  var returnLight=vec3f(0.);
  var handContrast=0.;
  if(depth>705.){
    let handFade=smoothstep(705.,744.,depth)*smoothstep(1.,33.,travel);
    let z=in.pos.z+select(.28,0.,left);
    let x=abs(in.pos.x);
    let distal= -in.weave.y;
    let thumbWeight=smoothstep(-12.,-5.,z)*(1.-smoothstep(768.,784.,depth))
                      *(1.-smoothstep(130.,141.,x));
    let thumb=(thumbWeight>.5 || (depth<784. && nail));
    let index=z>3.61+.024*(depth-808.);
    let pinky=z< -37.82;
    let ring=z< -18.91;
    // Interphalangeal creases on the dorsal UV chart, followed by
    // the measured start and end of the nail island. The palmar UV
    // travels farther around each digit, accounted for below.
    var row=vec4f(116.2,144.8,162.80,177.40);
    // Arc centres sampled on each dorsal phalanx in the relaxed pose.
    // The joint lines are in the original longitudinal UV. Interpolate
    // across the bend, and turn the nail axis with the fingertip.
    var lateral=z+2.63-.51*smoothstep(116.,145.,distal)+5.59*smoothstep(145.,171.,distal);
    var halfWidth=9.9;
    var skew= -.42;
    if(index){
      row=vec4f(114.8,141.1,154.23,168.31);
      lateral=z-14.94-.46*smoothstep(114.,141.,distal)+4.05*smoothstep(141.,161.,distal);
      halfWidth=9.3;
      skew=.64;
    }
    if(ring){
      row=vec4f(112.8,138.8,154.74,168.50);
      lateral=z+24.78+.29*smoothstep(113.,139.,distal)+2.37*smoothstep(139.,162.,distal);
      halfWidth=9.1;
      skew= -.73;
    }
    if(pinky){
      row=vec4f(102.4,123.1,133.85,145.37);
      lateral=z+43.4-1.24*smoothstep(102.,123.,distal)+1.83*smoothstep(123.,140.,distal);
      halfWidth=7.0;
      skew=1.05;
    }
    if(thumb){
      row=vec4f(0.,64.1,71.83,90.14);
      lateral=x-120.8+.278*(depth-748.);
      halfWidth=10.1;
      skew= -.89;
    }
    let rotation=.13+.32*smoothstep(row.x-3.,row.x+7.,distal)+
                 .32*smoothstep(row.y-4.,row.y+8.,distal);
    let sideAxis=normalize(vec3f(.94*s,-sin(rotation)/cos(rotation),.365));
    let broadside=normalize(mix(sideAxis,vec3f(-.20*s,-.23,.96),thumbWeight));
    let transverse=vec3f(-s*broadside.z,0.,s*broadside.x);
    let facing=dot(ng,broadside);
    let palmar=smoothstep(.11,.82,-facing);
    let dorsal=smoothstep(.14,.82,facing);
    let broadGate=palmar+dorsal;
    digitBack=dorsal*handFade;
    let across=lateral/halfWidth;
    let pad=1.-smoothstep(.38,1.10,abs(across));
    // Vary the fan and split of each fold. The incomplete secondary
    // branch is shallower at the fingertip than at the first joint.
    let foldShift=select(select(select(select(4.6,3.2,index),3.1,ring),1.3,pinky),1.55,thumb);
    let curl=distal-palmar*select(5.85,2.3,thumb)-dorsal*foldShift;
    // Partially open skin folds run in a fan around the convex head.
    // Use the digit-length chart, so the hinge can turn without a
    // screen-space wrinkle remaining in the same position.
    let grain=dye_field(vec2f(.38*lateral,.32*distal)+vec2f(.51*deep,0.));
    let arc=(1.9+.8*skew)*across*across+.64*deep+.49*flush+.21*s+.32*grain+.18*fine*scale;
    let proximal=curl-row.x+arc+skew*across;
    let terminal=curl-row.y+.64*arc-.68*skew*across;
    let useBase=abs(proximal)<abs(terminal);
    let d=select(terminal,proximal,useBase);
    let split=1.39+1.34*skew*across+.36*flush+.61*grain;
    let twig=smoothstep(-.35,.53,skew*across+.31*flush+.47*grain);
    let offshoot=hand_fold(d-3.02-2.14*across+.22*fine,.22,pixel);
    let bands=hand_fold(d,.33,pixel)+.47*twig*offshoot
             +(.16+.51*twig)*hand_fold(d-split,.27,pixel)
             +(.54-.37*twig)*hand_fold(d+1.84-1.36*across,.256,pixel)
             +.30*(1.-twig)*hand_fold(d+3.46+1.07*across+.38*grain,.19,pixel);
    let jointGate=pad*broadGate*(.47+.53*scale)*(.86+.34*flush+.26*deep+.61*grain)
                  *select(.77,1.,useBase)*select(1.,.73,thumb);
    let fingerLine=bands.x*jointGate*(.89+.39*palmar);
    // Flush follows the soft shoulders of a joint. The stretched
    // extensor surface between them is paler than either side.
    let jointHeat=(.34+.66*pad)*(.68+.32*broadGate)*
                  (sqbell((proximal+.46*across)/7.2)+.68*sqbell((terminal-.66*across)/5.3));
    let tipHeat=sqbell((distal-row.w+6.)/8.7)*(.45+.55*palmar);
    // These creases cross the palm at different angles. Fade the
    // short branches before the thumb web and the interdigital folds.
    let k=z+25.;
    // In a rear view the heel of the thumb can turn well inside
    // the wrist. Track the inner surface with its palmar normal.
    let palmMask=palmar*handFade*(1.-smoothstep(777.,790.,depth))*
                 smoothstep(110.,130.,x)*(1.-.88*thumbWeight);
    let h1=depth-773.+.158*k+.005*k*k+1.21*deep+.69*flush+.83*s+.36*grain;
    let h2=depth-757.-.175*k+.007*k*k+.92*deep+.58*flush-.65*s+.25*grain;
    let h3=z+19.4-.0116*(depth-727.)*(depth-727.)-.072*(depth-731.)+.76*deep+.44*flush+.37*grain;
    let firstFold=hand_fold(h1,.48,pixel)*sqbell((k+9.)/23.);
    let middleFold=hand_fold(h2,.46,pixel)*sqbell((k-5.)/21.);
    let thenarFold=hand_fold(h3,.59,pixel)*sqbell((depth-742.)/27.);
    let shortFold=hand_fold(h2+3.6+.29*k+.55*grain,.31,pixel)*sqbell((k+8.)/12.);
    let branch=hand_fold(h3-3.15-.18*(depth-741.),.35,pixel)*sqbell((depth-734.)/14.);
    let heel=hand_fold(h3+3.5+.37*(depth-720.),.30,pixel)*sqbell((depth-719.)/11.);
    let fanFold=hand_fold(h1+4.16-.36*k+.41*grain,.28,pixel)*sqbell((k-3.)/11.);
    let palmGate=scale*palmMask*(.87+.46*flush+.33*mottling+.34*grain);
    let palmFolds=(firstFold+middleFold+1.18*thenarFold+.72*shortFold
                  +.68*branch+.52*heel+.61*fanFold)*palmGate;
    let valley=fingerLine*(.72+.46*palmar)+palmFolds.x;
    furrows=saturate(valley)*handFade;
    // Soft thenar and hypothenar cushions, and cooler hollows between
    // the four metacarpals. Colour is distinct from the crease relief.
    let thenar=sqbell((z+5.+.12*(depth-741.))/14.)*sqbell((depth-738.)/26.);
    let outerPad=sqbell((z+46.)/13.)*sqbell((depth-748.)/34.);
    let web=sqbell((x-139.)/9.5)*sqbell((depth-745.)/11.)*sqbell((z+2.)/11.);
    let mound=(thenar+.77*outerPad)*palmar;
    let hollow=sqbell((z+27.)/16.)*sqbell((depth-755.)/17.)*palmMask;
    let fan=z-.093*(depth-770.);
    let mcp=(sqbell((fan-6.)/7.)+.96*sqbell((fan+13.)/7.)+
             .81*sqbell((fan+30.)/6.)+.62*sqbell((fan+48.)/5.4))
             *sqbell((depth-776.+.18*fan)/9.)*dorsal;
    let blood=(jointHeat+.65*tipHeat)*max(thumbWeight,smoothstep(785.,801.,depth))+.56*mound+.74*mcp+.31*web;
    let cloud=dye_field(vec2f(z-.18*x,depth+.29*x)*.088+vec2f(s*33.,11.));
    let backTension=dorsal*sqbell((depth-756.)/33.)*handFade;
    let trace=(.74*sqbell((fan-6.)/2.87)+.97*sqbell((fan+12.)/3.13)+
                .72*sqbell((fan+29.)/2.63))*backTension;
    let pinch=jointGate*sqbell((d+1.1)/1.33);
    // Mottling in the capillary bed is broader than the outer ridges.
    let mottled=handFade*(.067*cloud+.024*fine*scale+.026*flush);
    let scatter=dye_field(mark*.28+vec2f(.44*cloud,.7*deep));
    let speck=smoothstep(.22,.44,scatter)*smoothstep(.01,.32,fine)*scale;
    let macule=dye_field(mark2*.37+vec2f(fine*.62,.14*flush));
    let isDigit=max(thumbWeight,smoothstep(775.,802.,depth));
    // Separate the warm, thin lateral pad from the taut skin over
    // the bony head. Both drift with the bent finger's material arc.
    let sidePad=(1.-smoothstep(.08,.80,abs(facing)))*(.63+.37*pad);
    let distalPad=sqbell((distal-row.w+7.1+.9*across)/10.1);
    padLight=handFade*isDigit*saturate((.16+.84*palmar+.58*sidePad)*distalPad
                   +.29*sidePad*jointHeat+.16*palmar*sqbell((terminal+11.)/8.));
    thinPad=handFade*isDigit*saturate(.63*tipHeat+.51*sidePad+.16*palmar+.41*padLight);
    jointSkin=handFade*saturate(.78*mcp+isDigit*jointHeat);
    capillaryBed=handFade*(.35*cloud+.49*scatter+.29*macule)
                 *(.49+.51*isDigit+.42*mcp);
    base*=1.+handFade*(vec3f(.031,.007,-.019)*scatter-.026*speck+
                  vec3f(.012,.029,.041)*macule+vec3f(.016,-.004,-.009)*grain*isDigit);
    base*=1.+vec3f(.094,.88,.97)*mottled+vec3f(.031,.052,.065)*trace;
    base*=1.+vec3f(.060,.014,-.016)*tipHeat*isDigit*handFade
           +vec3f(.099,-.046,-.064)*padLight;
    base*=1.+handFade*(vec3f(.084,-.052,-.058)*blood
           +vec3f(.043,.069,.053)*palmar+vec3f(.008,.039,.052)*hollow
           +vec3f(.046,-.020,-.027)*cloud+vec3f(.031,.013,.009)*deep
           -vec3f(.071,.098,.105)*web-vec3f(.047,.073,.084)*valley);
    // Preserve submillimetre contact above the dermal blur. A few
    // smaller oblique furrows intersect the main flexion lines.
    let sideFold=hand_fold(d+.39*across+3.34+.22*fine,.30,pixel).x*jointGate*twig;
    let palmCross=hand_fold(h1-3.8+.43*k+.19*fine,.31,pixel).x*palmGate*sqbell((k+11.)/13.);
    // Trace the dorsal network from the two spaces between the
    // metacarpals into the wrist. The branches pass under the skin.
    let course=z+20.-.14*(depth-754.)+2.38*sin(depth*.114+1.73*s)+.54*cloud;
    let bridge=course+13.-.48*(depth-742.)-.8*sin(.182*depth+.53*s);
    let fork=course-.43*(depth-767.)+.027*(depth-758.)*(depth-758.)+.47*scatter;
    let branch2=z-1.7-.148*(depth-773.)-2.72*sin(.057*depth+.76*s)+.73*cloud;
    let veinFoot=sqbell((depth-741.)/34.)*dorsal*handFade;
    let trunk=sqbell(course/1.95)*sqbell((depth-743.)/31.);
    let smaller=.69*sqbell(bridge/1.47)*sqbell((depth-742.)/21.)+
                .63*sqbell(fork/1.24)*sqbell((depth-760.)/19.)+
                .76*sqbell(branch2/2.18)*sqbell((depth-741.)/22.);
    let vesselD=min(1.,trunk+smaller)*veinFoot;
    let veinSlope=veinFoot*(clamp(course,-2.,2.)*trunk*.075+bridge*.036*sqbell(bridge/1.74));
    let between=sqbell((fan+4.)/4.1)+sqbell((fan+22.)/4.)+sqbell((fan+39.)/4.5);
    let channel=between*sqbell((depth-772.)/16.)*dorsal;
    // Cool planes lie between the extensor tendons. Their compressed
    // creases remain warm while the exposed heads receive the key.
    let headBand=sqbell((d+.45*grain+.72*across)/3.7)*isDigit*pad*dorsal*handFade;
    let recess=handFade*(.48*channel+.37*web+.23*hollow);
    base*=1.+vec3f(.069,-.047,-.040)*capillaryBed
            +vec3f(.042,-.029,-.040)*(jointSkin+.69*thinPad)
            +vec3f(.021,.068,.066)*headBand
            -vec3f(.109,.081,.049)*recess;
    base*=1.+handFade*(vec3f(.046,-.047,-.044)*blood+vec3f(.019,.044,.034)*palmar
          -vec3f(.153,.022,-.016)*vesselD-.063*channel);
    returnLight=vec3f(.040,.033,.030)*handFade*(.38+.62*palmar)*(.71+.29*dot(ng,normalize(vec3f(-.72*s,.09,-.42))));
    handContrast=handFade*(.023*palmMask+.039*mcp-.058*channel-.114*valley
                  -.073*sideFold-.094*palmCross-.036*vesselD-.106*web);
    handContrast+=.037*trace+.033*pinch-.014*backTension+.014*grain*scale;
    // Soft warm pads, drier and slightly darker dorsal heads. Keep
    // warm thin skin on either side of the short distal crease.
    let nailBed=distal-row.z;
    let ruddy=sqbell((nailBed-.6)/4.7)*isDigit*dorsal;
    let padEdge=(.56+.44*palmar)*tipHeat*isDigit;
    base*=1.+handFade*(vec3f(.043,-.050,-.063)*ruddy+vec3f(.012,-.028,-.027)*padEdge
                        -vec3f(.044,.052,.049)*mcp+.038*palmar*mottling);
    handContrast-=.044*mcp+.029*jointHeat*isDigit;
    handContrast=(handContrast+.018*scale*scatter-.012*speck)*handFade;
    // Break up broad lambertian patches. Low frequency changes in
    // capillary tint follow the pads, cooler in the central hollow.
    let roots=sqbell((depth-780.+.1*k)/8.4)*(.63+.37*cos(.31*(z-9.)));
    let cushions=palmMask*(.94*thenar+.84*outerPad+.72*roots);
    let coolCentre=hollow*sqbell((depth-749.)/22.);
    let furrow=sqbell(h3/2.7)+.56*sqbell(h1/2.4)+.38*sqbell(h2/2.);
    let heelGlow=sqbell((depth-723.)/17.)*sqbell((z+14.)/28.)*palmMask;
    base*=1.+vec3f(.155,-.012,-.038)*cushions+vec3f(.043,.097,.095)*coolCentre
            +vec3f(.079,.061,.057)*heelGlow-vec3f(.043,.065,.061)*furrow*palmMask
            +palmMask*(vec3f(.061,-.044,-.066)*cloud+vec3f(.074,.038,.032)*scatter);
    handContrast+=.11*cushions-.058*coolCentre-.036*furrow*palmMask-.029*palmFolds.x;
    let down=vec3f(0.,-1.,0.);
    let palmSlope=(firstFold.y*(down+.21*transverse)+middleFold.y*(down-.19*transverse)
                  +1.07*thenarFold.y*(transverse-(.0232*(depth-727.)+.072)*down))*palmGate;
    handSlope=handFade*(.19*(down+.18*skew*transverse)*jointGate*bands.y+.205*palmSlope+
                   transverse*veinSlope+.017*grain*transverse+.019*isDigit*down*scatter);
    handDetail=1.+handFade*(.154*dorsal-.21*palmar-.15*padLight+.116*jointSkin);
    roughShift=handFade*(.034*jointHeat-.017*tipHeat+.034*cloud+.044*palmar+.056*valley)
               -.027*trace-.030*headBand+.034*channel+.027*recess-.032*padLight;
    // The folds over a relaxed joint are broken at the side walls.
    // Preserve the smooth centre, and only resolve the tiny cross-lines
    // when the surface footprint is smaller than a millimetre.
    let foldEnds=smoothstep(.05,.54,abs(across))*(1.-smoothstep(.58,1.05,abs(across)));
    let flexSkin=handFade*isDigit*resolved*(.7+.3*grain)*(.34+.66*foldEnds);
    let foldShading=(.46*sideFold+.78*fingerLine)*flexSkin;
    let plateSide=sqbell((abs(across)-.74)/.26)*distalPad*dorsal;
    let capillary=handFade*isDigit*(plateSide+.53*padLight+.49*tipHeat);
    base*=1.+vec3f(.084,-.033,-.043)*capillary
            +handFade*vec3f(.057,.041,.027)*dorsal*mottling
            -vec3f(.079,.095,.104)*foldShading;
    handContrast+=.021*handFade*resolved*scatter-.076*foldShading;
    handSlope+=.074*flexSkin*bands.y*jointGate*down;
    roughShift+=.022*flexSkin-.018*plateSide;
    // The original U mask is piecewise linear on sparse tip triangles.
    // Fit the lateral folds and cuticle in mm on each bent phalanx,
    // using the 202 isoline of its existing UV island. Each axis is
    // in the mirrored (x, depth, z) resting hand frame.
    if(in.weave.x>124. && (depth>803. || thumb)){
      var centre=select(vec3f(115.11,843.45,-7.64),vec3f(116.85,843.81,-7.30),left);
      var longitudinal=select(vec3f(-.861,.506,-.056),vec3f(-.839,.541,-.056),left);
      var lateralAxis=select(vec3f(-.082,-.029,.996),vec3f(-.102,-.056,.993),left);
      var size=vec2f(7.78,5.11);
      if(index){
        centre=select(vec3f(116.67,829.88,11.71),vec3f(116.13,829.47,11.44),left);
        longitudinal=vec3f(-.751,.623,-.221);
        lateralAxis=vec3f(-.362,-.110,.925);
        size=vec2f(7.27,4.40);
      }
      if(ring){
        centre=select(vec3f(125.17,835.68,-27.58),vec3f(126.74,836.99,-27.27),left);
        longitudinal=select(vec3f(-.889,.451,-.078),vec3f(-.871,.485,-.080),left);
        lateralAxis=select(vec3f(-.114,-.053,.992),vec3f(-.132,-.075,.988),left);
        size=vec2f(7.24,4.38);
      }
      if(pinky){
        centre=select(vec3f(138.35,820.39,-44.01),vec3f(139.23,821.10,-43.85),left);
        longitudinal=vec3f(-.88,.474,-.032);
        lateralAxis=vec3f(-.080,-.082,.993);
        size=vec2f(6.26,3.24);
      }
      if(thumb){
        centre=select(vec3f(116.98,761.96,14.92),vec3f(116.55,761.87,14.49),left);
        longitudinal=select(vec3f(-.150,.975,.166),vec3f(-.139,.971,.196),left);
        lateralAxis=select(vec3f(-.948,-.094,-.303),vec3f(-.941,-.068,-.332),left);
        size=vec2f(7.15,6.36);
      }
      let offsetNail=vec3f(x,depth,z)-centre;
      let xy=vec2f(dot(longitudinal,offsetNail),dot(lateralAxis,offsetNail))/size;
      let arch=xy.y*xy.y;
      let along=.5+.5*xy.x;
      let shape=abs(xy)*vec2f(1.,1.-.032*xy.x);
      let dist=(pow(dot(shape*shape,shape),1./3.)-1.)*size.y;
      let gate=smoothstep(124.,175.,in.weave.x);
      // A translucent proximal fold covers the bed. Fade into the
      // lateral walls but keep the distal ivory lip narrow and clear.
      let aa=clamp(.21+.57*pixel-.09*smoothstep(.65,.94,along),.18,1.45);
      let plate=(1.-smoothstep(-aa,aa,dist))*gate;
      let edgeBand=sqbell((dist-.10)/(.24+.56*aa))*gate*(1.-smoothstep(.83,.995,along));
      let moon=1.-smoothstep(.064,.244,along+.22*arch+.024*flush);
      let margin=smoothstep(.862,.952,along+.056*arch+.013*deep);
      let rim=along-.038-.175*arch-.012*cloud;
      let root=sqbell(rim/.042);
      let fold=sqbell((rim-.055)/.035);
      let stria=dye_field(vec2f(2.18*lateral+.22*deep,.093*distal))*scale;
      let rose=sqbell((along-.59+.047*arch)/.31)*(1.-.48*saturate(arch));
      let bed=vec3f(.489,.283,.257)+vec3f(.054,-.016,-.018)*rose
          +vec3f(.046,.070,.078)*moon+vec3f(.032,.024,.018)*deep+.016*stria;
      let plateTint=mix(bed,vec3f(.674,.577,.492)+.016*cloud,margin*select(.77,.65,thumb));
      let coverage=plate*(.66+.22*smoothstep(.04,.32,along)-.10*saturate(arch));
      base=mix(base,plateTint,coverage)*(1.-vec3f(.019,.052,.049)*edgeBand-.039*root*plate);
      handContrast=mix(handContrast,.021*rose-.065*root+.064*margin+.042*moon+.019*stria+.047*fold,plate)-.032*edgeBand;
      keratin=plate;
      nailRough=.326+.074*margin+.033*stria+.029*deep+.059*saturate(arch)+.063*root;
      plateGlint=plate*sqbell((along-.59)/.38);
      nailFold=plate*root+.76*edgeBand;
      // The thumb has a different transverse axis. Roll the small
      // specular return across each nail in its own fitted frame.
      let nailAxes=vec3f(s,-1.,1.);
      handSlope=mix(handSlope,nailAxes*lateralAxis*(.086*xy.y+.023*stria),plate)
          +.073*nailAxes*longitudinal*root*plate*clamp(23.*rim,-1.,1.);
    }
  }
  let shoulder=1.-smoothstep(246.,446.,-sceneIn.pos.y);
  // Follow zbody.envelope in mm, with a shorter falloff above the bone.
  // The sternomastoid fades into each medial end of the clavicle.
  let chestX=abs(sceneIn.pos.x);
  let clavicle=204.-armD-.139*chestX+1.92*sin(.059*chestX)-.92*tanh(sceneIn.pos.x/36.);
  let collar=smoothstep(-78.,-28.,sceneIn.pos.z)*smoothstep(.12,.66,sceneNormal.z)
             *(1.-smoothstep(101.,134.,chestX));
  let spanBone=collar*smoothstep(4.,24.,chestX);
  let crestBone=spanBone*sqbell(clavicle/7.2);
  let aboveBone=spanBone*sqbell((clavicle-9.)/7.1);
  let belowBone=spanBone*sqbell((clavicle+11.)/10.2);
  let neckBand=chestX-(39.2-.368*(armD-132.));
  // Same sternomastoid as zbody.cervical. Follow the muscle round
  // the neck rather than clipping its upper end to the chest plane.
  let neckSurface=smoothstep(-96.,-57.,sceneIn.pos.z)
                 *smoothstep(-.19,.58,sceneNormal.z+.39*abs(sceneNormal.x))
                 *smoothstep(88.,116.,armD)*(1.-smoothstep(185.,203.,armD));
  let neckCord=neckSurface*sqbell(neckBand/9.4)*sqbell((armD-146.)/55.);
  let neckHollow=neckSurface*sqbell((neckBand+12.)/8.7)*sqbell((armD-149.)/43.);
  let mastoid=sqbell((armD-126.)/36.)*sqbell((sceneIn.pos.z+61.)/34.)*
                smoothstep(23.,47.,chestX)*(1.-smoothstep(62.,89.,chestX));
  let submental=collar*sqbell(chestX/34.)*sqbell((armD-114.)/18.);
  let notchWing=collar*sqbell((chestX-12.)/14.)*sqbell((armD-199.+.49*chestX)/9.8);
  let chestTone=vec3f(.594,.376,.286)*(1.+.025*deep+.013*fine*scale+.021*mottling);
  let perfusion=.41*deep+.48*flush+.24*aboveBone+.32*notchWing+.20*neckHollow;
  let colourChest=chestTone*(1.+vec3f(.074,-.045,-.051)*perfusion
                   +vec3f(-.013,.022,.042)*(neckCord+.78*crestBone+.5*belowBone)
                   +vec3f(.027,-.012,-.008)*(aboveBone+.65*notchWing+.41*mastoid));
  base=mix(base,colourChest,shoulder*(1.-.25*limb));
  let underarm=sqbell((armD-264.)/46.)*sqbell((abs(sceneIn.pos.x)-139.)/20.);
  let acromion=sqbell((armD-202.)/35.)*sqbell((abs(sceneIn.pos.x)-164.)/36.);
  let innerArm=limb*(1.-dorsalArm)*(1.-handAmount);
  let exposed=limb*(1.-keratin);
  let extensor=sqbell((armD-546.)/73.)*smoothstep(-.31,.75,s*sceneNormal.x-.42*sceneNormal.z);
  let deltoid=sqbell((armD-269.)/67.)*smoothstep(122.,165.,chestX)*smoothstep(-.23,.88,sceneNormal.z);
  base*=1.+vec3f(.034,.042,.039)*innerArm+vec3f(.022,-.013,-.011)*(acromion+.67*deltoid)
        +vec3f(-.025,.013,.046)*(extensor+.46*innerArm+.55*ulna)
        -vec3f(.067,.091,.093)*underarm+vec3f(.044,.097,.086)*exposed*(1.-.44*shoulder);
  // One shared linear skin response across the sewn throat and arm.
  // Preserve the less saturated free edge of a translucent nail.
  base*=mix(vec3f(.829,.835,.811),vec3f(.875,.864,.857),keratin);
  // At a half-length framing the pores are already subpixel, while
  // colour changes over the forearm and upper arm are still resolved.
  // Average out the fine scale independently of these broader structures.
  let armSkin=smoothstep(241.,331.,armD)*(1.-smoothstep(620.,704.,armD));
  let flexorPlane=smoothstep(-.38,.84,sceneNormal.z-.42*s*sceneNormal.x);
  let antecubital=sqbell((creaseElbow-7.)/26.)*flexorPlane;
  let flexorBell=sqbell((armD-554.)/82.)*flexorPlane;
  let olecranon=sqbell((armD-476.)/42.)*dorsalArm;
  let tissueColour=(.57*deep+.27*mottling+.31*flush);
  let localWarmth=1.08*olecranon+.59*antecubital+.26*deltoid+.72*tissueColour;
  let intermediate=1.-smoothstep(1.48,3.15,pixel);
  base*=1.+armSkin*(vec3f(.062,-.052,-.057)*localWarmth
                 +vec3f(-.048,.006,.041)*(.87*flexorBell+.76*extensor)
                 +vec3f(.044,.038,.023)*deep+.029*intermediate*mottling);
  let skinWeight=handDetail*(1.-.93*keratin)*(.46+.27*limb+.20*handAmount);
  let grit=(follicle.xy-128./255.)*.89*resolved*skinWeight;
  let tangent=normalize(cross(ng,axis)+vec3f(0.,0.,.0001));
  let bitangent=cross(tangent,ng);
  let relief=back*cephalic*vessel*.041-.058*crease*clamp(joint-2.,-1.,1.)
             +.051*cord*clamp(tendon*.44,-1.,1.);
  let localN=normalize(ng+tangent*relief+handSlope-ng*dot(ng,handSlope));
  let handGrain=tangent*(grit.x+.017*fine*scale*skinWeight)
                 +bitangent*(grit.y+.015*flush*skinWeight);
  // Subpixel furrows broaden the oil lobe as their resolved slope
  // fades. Use the footprint already computed outside the neck branch.
  let skinRough=clamp(.526-.014*limb-.011*digitBack+.026*acromion+.045*elbow
               +.024*flush+.018*wrist+.076*pore-.032*fleck+.017*deep+.021*mottling
               +.022*aboveBone+.033*neckHollow+.04*underarm+roughShift
               +.016*(1.-resolved)*skinWeight
               +armSkin*(.059+.023*flexorPlane+.032*deep+.024*flush),.438,.775);
  let rough=mix(skinRough,nailRough,keratin);
  // Transport only the relief from the palm chart. Preserve the
  // geometric normal through the two non-rigid blend intervals.
  let boneSlope=.014*clavicle*crestBone;
  let neckSlope=.009*neckBand*neckCord;
  let collarSlope=vec3f(sign(sceneIn.pos.x)*((.113*cos(.059*chestX)-.139)*boneSlope+neckSlope),
                        boneSlope-.368*neckSlope,0.);
  let projectedU=mix(vec3f(1.,0.,.29),vec3f(.15,0.,1.),sideWeight);
  let projectedV=mix(vec3f(0.,1.,-.18),vec3f(.27,1.,0.),sideWeight);
  let localSkin=projectedU*(grit.x+.013*fine*scale+.009*mottling)
                +projectedV*(grit.y+.012*flush+.014*fine*scale);
  // Tendons, folds and clavicles shape both layers. The upper
  // epidermis alone carries the full pore normal. Reusing it in
  // the ambient and dermal paths made every pore a dark speck.
  let handNormal=turnHand*(transpose(undo)*(localN-ng)/palmScale);
  let tissueSlope=handNormal*(1.-proximalArm)+collarSlope;
  let tissueN=normalize(sceneNormal+tissueSlope-sceneNormal*dot(sceneNormal,tissueSlope));
  let microSlope=mix(turnHand*(transpose(undo)*handGrain/palmScale),localSkin,proximalArm);
  let n=normalize(tissueN+microSlope-tissueN*dot(tissueN,microSlope));
  let dermisN=normalize(mix(sceneNormal,tissueN,.68+.23*keratin));
  let armAxis=normalize(turnHand*(transpose(undo)*axis));
  let lamp=key_at(sceneIn.pos);
  let l=lamp.direction;
  let nv=saturate(dot(sceneNormal,v));
  let cosLight=dot(dermisN,l);
  let edge=1.-smoothstep(370.,590.,armD);
  let oc=clamp(sceneIn.ao,.024,1.);
  let vis=diffuse_shadow(sceneIn.pos,sceneNormal,mix(2.15,9.6,edge));
  let light=frame.sun_color.rgb*lamp.gain;
  let direct=light*vis;
  let slant=saturate(.024+.976*cosLight);
  let specOc=oc*oc*smoothstep(.012,.35,nv);
  let f0=vec3f(mix(.026,.039,keratin));
  let fresnel=env_brdf(max(.22,nv),rough,f0);
  // Share the two-lobe response of the portrait material. A narrow
  // first-surface return follows the pores and the keratin plate.
  let glintDir=select(l,catch_at(sceneIn.pos).direction,frame.sh[6].w>0.);
  let broadN=normalize(mix(dermisN,n,.32+.48*keratin));
  let wide=ggx(broadN,v,l,min(.91,rough*1.16),f0);
  let tight=ggx(n,v,glintDir,max(.347,rough*.86),f0);
  let oil=.202+.063*digitBack+.194*plateGlint-.066*jointSkin+.039*padLight;
  let sheltering=clamp(1.-.57*pit-.49*furrows-.61*nailFold-.28*crease,.22,1.);
  let sheen=.202-.071*acromion+.034*dorsalArm*limb-.074*elbow;
  let tightGain=mix(sheen,oil,handAmount);
  let wideGain=mix(1.15-.19*acromion-.14*crestBone-.089*extensor,1.31-.39*keratin,handAmount);
  let flash=catch_at(sceneIn.pos);
  let glintLight=select(direct,frame.sun_color.rgb*flash.gain*vis*vec3f(1.,.931,.826),frame.sh[6].w>0.);
  let lobes=direct*wideGain*wide+glintLight*tightGain*tight*saturate(.32+dot(n,glintDir));
  // The laryngeal plane is much drier than the oilier face above.
  // Both head and torso packets evaluate this from the same mm position.
  let throatMatte=sqbell((armD-132.)/35.)*(1.-smoothstep(24.,53.,chestX));
  let gloss=mix(.58-armSkin*(.132+.041*flexorBell)-.049*acromion+.097*handAmount-.032*jointSkin+.050*neckCord,.88,keratin);
  let highlights=(lobes+(.83+.13*handAmount)*ambient_specular(reflect(-v,broadN),rough)*fresnel)
                  *gloss*sheltering*(1.-.67*throatMatte);
  // Short red diffusion at the terminator. Keep some separation on
  // the shadow-facing arm without a painted highlight down its centre.
  let wrap=saturate((cosLight+.32)/1.32)-saturate(cosLight);
  let transmission=(.42+.58*vis)*vec3f(.269,.157,.092)*wrap
                 *(.45+.55*limb+.71*thinPad+.31*jointSkin)*(1.-keratin);
  let acrossPad=saturate(-cosLight)*thinPad*(1.-keratin)*smoothstep(.33,.89,oc);
  // Thin pads carry more red through a backlit edge. Suppress this
  // return in the web and under the partly opaque keratin plate.
  let through=transmission+vec3f(.064,.021,.011)*acrossPad*(.72+.81*padLight)*(.36+.64*vis);
  let bounce=vec3f(.95,.929,.91)*saturate(dot(sceneNormal,normalize(vec3f(-1.,.27,.37))));
  let ambientOc=vec3f(oc)+vec3f(.36,.127,.071)*oc*(1.-oc);
  let fillDir=normalize(vec3f(545.,-290.,394.)-sceneIn.pos);
  let unlit=1.-vis*slant;
  let fill=(.060+.057*limb)*saturate(dot(dermisN,fillDir))*unlit*(1.-.58*keratin);
  // A large, cool room return faces the shoulder and falls off into
  // the axilla, the shadow under the ear and the spaces between digits.
  // Retain the oblique studio ambient term near the silhouette.
  let roomSide=saturate(.88*abs(dermisN.x)+.38*dermisN.y+.20*dermisN.z);
  let openness=smoothstep(.21,.87,oc)*(1.-.72*underarm-.32*mastoid);
  let wall=roomSide*unlit*openness*(.107+.037*acromion-.029*handAmount)
           *(1.-.46*keratin-.34*furrows);
  let toward=normalize(dermisN+v*(.76-.36*handAmount)*(1.-smoothstep(.06,.64,nv)));
  // Pale skirt and room return are strongest on the shaded knuckles.
  // Keep interdigit contacts occluded and the free nail edge quiet.
  let handRoom=vec3f(.063,.062,.054)*handAmount*(1.-vis*slant)
               *(.43+.57*digitBack+.36*thinPad)*(1.-.35*keratin)*smoothstep(.34,.93,oc);
  let room=ambient(toward)+returnLight+handRoom+.066*bounce+vec3f(.048,.038,.032)*saturate(-dermisN.y)
          +fill*vec3f(.975,.964,.955)+wall*vec3f(.908,1.,1.072);
  // Replace the long narrow return on the forearm with a softer
  // reflection of the studio wall on the turned radial and ulnar
  // planes. Keep the value under the upper arm in contact shadow.
  let lateralWrap=smoothstep(-.28,.91,s*dermisN.x+.29*dermisN.z);
  let armCard=armSkin*openness*lateralWrap*(.092+.077*unlit+.041*extensor);
  let roomReturn=room+vec3f(1.,.935,.882)*armCard;
  let broadIncidence=mix(slant,.31+.63*slant,armSkin*.31*openness);
  let irradiance=ambientOc*roomReturn*(1.-.103*underarm)+(direct*broadIncidence+through*light)*oc;
  let collarKey=saturate(.38+.56*cosLight+.27*l.y)*(.55+.45*vis);
  let collarLight=1.+(.017+.040*collarKey)*crestBone+(.018+.035*collarKey)*neckCord
                    -(.077+.078*collarKey)*aboveBone-.016*belowBone-.058*notchWing
                    -.044*neckHollow-.083*submental-.034*mastoid;
  let broad=base*irradiance*(1.-fresnel.x*specOc)*collarLight;
  // The translucent bed sits behind a hard keratin plate. Retain its
  // tangent highlights and fine cuticle above the dermal diffusion.
  let hardFraction=.56*keratin;
  let softFraction=1.-hardFraction;
  let raking=clamp(dot(n-dermisN,l),-.15,.15)*vis*smoothstep(-.11,.32,cosLight);
  let hairLight=filament*vis*(.027+.12*sqbell((dot(armAxis,v)+dot(armAxis,l))/.39));
  // Retain the resolved epidermis on top of the softer tissue. Blend
  // the paired local charts across the side of each curved finger.
  let crossed=mix(dye_field(1.53*mark+.53*flush),dye_field(1.81*mark2+.27*deep),frontFacing);
  let epidermis=resolved*(.51+.35*limb+.14*handAmount)*(1.-.95*keratin)
              *(.061*crossed+.035*fine+.021*mottling-.058*pore+.036*fleck);
  let meso=armSkin*intermediate*(.035*mottling+.024*flush+.013*deep);
  let sharp=clamp(1.+meso+epidermis*(1.-.076*handAmount)+handContrast+skinWeight*(-.074*pore+.038*fleck-.037*pit+.022*scale*fine)
                    -.068*crease-.47*filament+(.337+.173*handAmount)*raking
                    +(.013*mottling+.023*capillaryBed)*scale*(1.-keratin),.51,1.22);
  // Restore a fraction of the epidermis contrast after the two
  // diffusion passes as in the upstream skin material.
  let crisp=pow(max(.04,dot(base,vec3f(.2126,.7152,.0722))*4.+.01),.333+.031*limb+.024*handAmount);
  return SceneOut(vec4f(highlights*specOc+hairLight*light*oc+hardFraction*broad*sharp,crisp*sharp),
                  vec4f(broad*softFraction/crisp,1./sceneIn.clip.w));
}

// Use the upstream cotton fibre footprint and wrapped diffuse response.
// Its edge flag has a different meaning from the Lin Xu material index.
fn shirting(in: Cloth, edge:f32, ng:vec3f) -> vec3f {
// @claudia cotton
// @claudia cottonLight
  // A folded edge crosses several threads per pixel at full length.
  // The mean of the rib is zero, so only the resolved picks survive.
  let pickWidth=max(fwidth(in.weave.x),fwidth(in.weave.y));
  let ribbon=mix(hem,1.,smoothstep(.39,1.12,pickWidth));
  return light*ribbon*(1.+.076*relief);
}
// @zhou material
// Reuse three separate Claudia draw slots so that every derivative
// of the yarn pattern is evaluated on a uniform material.
@fragment fn fs_shirt(in: Cloth) -> SceneOut {
  let v=normalize(frame.camera.xyz-in.pos);
  let n=normalize(in.normal);
  return forearm(in,v,select(-n,n,dot(n,v)>0.),length(dpdx(in.pos)),length(dpdy(in.pos)));
}
@fragment fn fs_leather(in: Cloth) -> DressOut {return dress(in);}
@fragment fn fs_metal(in: Cloth) -> SceneOut {return hat(in);}
