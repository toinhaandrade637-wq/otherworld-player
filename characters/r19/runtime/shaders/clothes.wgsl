// Cotton and edge binding share the shirt draw. Coordinates are in rest mm.
struct Cloth {
  @builtin(position) clip: vec4f,
  @location(0) pos: vec3f,
  @location(1) normal: vec3f,
  @location(2) weave: vec3f,
  @location(3) ao: f32,
}

@vertex fn vs(@location(0) p: vec3f, @location(1) n: vec3f, @location(2) uv: vec2f, @location(3) aux: vec2f) -> Cloth {
  return Cloth(frame.view_proj * vec4f(p,1.), p, n, vec3f(uv,aux.y),aux.x);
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
  let offset=sceneIn.pos-newWrist;
  let carpusDepth=-dot(foreUndo*offset,axis);
  let initial=smoothstep(-8.,45.,carpusDepth);
  let jointDepth=mix(carpusDepth,-dot(palmUndo*offset,axis),initial);
  let flex=smoothstep(-8.,45.,jointDepth);
  let undo=foreUndo*(1.-flex)+palmUndo*flex;
  var in=sceneIn;
  in.pos=h+undo*offset;
  let ng=normalize(undo*sceneNormal);
  let p=in.pos-h;

  let u=dot(p,forward);
  let t=dot(p,axis);
  let w=dot(p,outward);
  let nail=in.weave.x>190.;
  let back=smoothstep(-13.,17.,w);
  let elbow=sqbell((t-231.)/29.);
  let wrist=sqbell((t-1.)/26.);
  let mark=vec2f(u-.46*w,t)+vec2f(70.*s,-34.*s);
  let mark2=vec2f(w+.34*u,t-.26*w);
  let pixel=max(.033,min(.5*(px+py),min(px,py)*1.68));
  let deep=dye_field(.039*mark2)+.6*dye_field(.075*mark);
  let flush=dye_field(mark*.146)+.48*dye_field(mark2*.33);
  let fine=dye_field(mark*.87)+.42*dye_field(mark2*2.24);
  // Blend across the wrist's two tangent charts so the side of the
  // thumb and front flexors do not sample the pole as long streaks.
  let level=max(0.,log2(pixel*28.5));
  let frontFacing=smoothstep(.21,.89,abs(dot(ng,forward)));
  let follicle=mix(textureSampleLevel(clothes_detail,samp,mark/23.7,level),
                   textureSampleLevel(clothes_detail,samp,mark2/24.9,level),frontFacing);
  let scale=1.-smoothstep(.44,1.43,pixel);
  let pore=scale*(follicle.z-.17);
  let fleck=scale*(follicle.w-.14);
  // Pigmentation tracks the exposed back of the forearm. Blending
  // through the wrist avoids a bright band when a finger turns away.
  let tan=saturate(.58*smoothstep(-.44,.95,dot(ng,outward)+.28*dot(ng,forward))
                     +.42*smoothstep(-18.,18.,w));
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
  let vein=.76*vessel+.46*side*sqbell(branch)*sqbell((t-38.)/58.)+
           .69*tributary*smoothstep(8.,23.,u);
  let eminence=sqbell((t-14.+.19*u)/16.)*sqbell((u-21.)/12.);
  let ulna=sqbell((t-27.)/18.)*sqbell((u+20.)/14.)*back;
  let tendon=u-8.7-.107*t+1.47*sin(.055*t+.24*s);
  let cord=sqbell(tendon/3.6)*sqbell((t-39.)/59.)*back;
  let joint=t+.095*u+.005*u*u+1.54*sin(u*.118+s);
  let crease=(sqbell((joint-2.)/.62)+.53*sqbell((joint+3.)/.56))
              *sqbell((u-4.)/22.)*(.35+.65*(1.-back))*scale;
  let pit=pow(clamp(follicle.z-.24,0.,1.),1.15)*scale;
  let hairUV=vec2f(.76*w+.68*u,t-.18*w)+.69*vec2f(deep,flush);
  let filament=down_hair(hairUV,pixel)*(.49+.51*tan)*smoothstep(-24.,56.,t);
  let mottling=dye_field(mark2*.098+.54*deep)+.61*dye_field(mark*.25+.27*flush);
  let creaseElbow=t-191.-.5*w+2.2*s+1.73*deep;
  let crook=sqbell((w+10.)/19.)*smoothstep(9.,23.,u)*
            (sqbell(creaseElbow/1.57)+.48*sqbell((creaseElbow+6.2)/1.08));
  let warmth=.89*elbow+.31*wrist+.40*knuckle+.36*flush+.28*deep
            +.62*eminence+.48*ulna+.21*sqbell((t-143.-.32*u)/51.);
  var base=mix(vec3f(.441,.252,.191),vec3f(.393,.212,.160),.83*tan+.11*deep);
  base*=1.+vec3f(.092,-.038,-.071)*warmth+vec3f(.059,.058,.039)*deep
         +vec3f(.039,.060,.066)*flush+.034*fine*scale;
  base*=1.-vec3f(.174,.016,-.024)*vein-.132*crease-.124*crook;
  base*=1.+vec3f(.106,.045,.027)*mottling+vec3f(.073,-.034,-.054)*deep;
  base*=1.+vec3f(.015,.064,.066)*cord-vec3f(.016,.041,.051)*warmth;
  // Hand detail is attached to the original arm UVs. Longitudinal
  // coordinates measured on the two hands agree even though the right
  // wrist sits 1.65 mm lower. Use the posed z only to separate digits,
  // leaving room for the small lateral drift at the knuckles.
  let depth=-in.pos.y-select(1.65,0.,left);
  let handAmount=smoothstep(673.,729.,depth);
  var plateGlint=0.;
  var nailFold=0.;
  var furrows=0.;
  var digitBack=0.;
  var handSlope=vec3f(0.);
  var keratin=0.;
  var roughShift=0.;
  var nailRough=.40;
  var handDetail=1.;
  var returnLight=vec3f(0.);
  var handContrast=0.;
  if(depth>705.){
    let handFade=smoothstep(705.,733.,depth);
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
    let curl=distal-palmar*select(5.85,2.3,thumb);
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
    let jointHeat=(.16+.84*pad)*(.51+.49*broadGate)*(sqbell(proximal/6.4)+.73*sqbell(terminal/4.8));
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
    let blood=(jointHeat+.82*tipHeat)*max(thumbWeight,smoothstep(788.,805.,depth))+.62*mound+.89*mcp+.34*web;
    let cloud=dye_field(vec2f(z-.18*x,depth+.29*x)*.088+vec2f(s*33.,11.));
    let backTension=dorsal*sqbell((depth-756.)/33.)*handFade;
    let trace=(.74*sqbell((fan-6.)/2.87)+.97*sqbell((fan+12.)/3.13)+
                .72*sqbell((fan+29.)/2.63))*backTension;
    let pinch=jointGate*sqbell((d+1.1)/1.33);
    // Mottling in the capillary bed is broader than the outer ridges.
    let mottled=handFade*(.107*cloud+.063*fine*scale+.039*flush);
    let scatter=dye_field(mark*.28+vec2f(.44*cloud,.7*deep));
    let speck=smoothstep(.22,.44,scatter)*smoothstep(.01,.32,fine)*scale;
    let macule=dye_field(mark2*.37+vec2f(fine*.62,.14*flush));
    let isDigit=max(thumbWeight,smoothstep(775.,802.,depth));
    base*=1.+handFade*(vec3f(.072,.014,-.026)*scatter-.088*speck+
                  vec3f(.031,.066,.085)*macule+vec3f(.038,-.006,-.013)*grain*isDigit);
    base*=1.+vec3f(.094,.88,.97)*mottled+vec3f(.031,.052,.065)*trace;
    base*=1.+vec3f(.14,.021,-.026)*tipHeat*isDigit*handFade;
    base*=1.+handFade*(vec3f(.092,-.060,-.062)*blood
           +vec3f(.043,.069,.053)*palmar+vec3f(.008,.039,.052)*hollow
           +vec3f(.046,-.020,-.027)*cloud+vec3f(.031,.013,.009)*deep
           -vec3f(.075,.104,.114)*web-vec3f(.069,.096,.103)*valley);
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
    base*=1.+handFade*(vec3f(.052,-.063,-.067)*blood+vec3f(.019,.044,.034)*palmar
          -vec3f(.164,.043,-.004)*vesselD-.088*channel);
    returnLight=vec3f(.040,.033,.030)*handFade*(.38+.62*palmar)*(.71+.29*dot(ng,normalize(vec3f(-.72*s,.09,-.42))));
    handContrast=handFade*(.023*palmMask+.047*mcp-.079*channel-.166*valley
                  -.092*sideFold-.118*palmCross-.056*vesselD-.106*web);
    handContrast+=.034*trace+.057*pinch-.024*backTension+.048*grain*scale;
    // Soft warm pads, drier and slightly darker dorsal heads. Keep
    // warm thin skin on either side of the short distal crease.
    let nailBed=distal-row.z;
    let ruddy=sqbell((nailBed-.6)/4.7)*isDigit*dorsal;
    let padEdge=(.56+.44*palmar)*tipHeat*isDigit;
    base*=1.+handFade*(vec3f(.041,-.073,-.088)*ruddy+vec3f(.012,-.043,-.035)*padEdge
                        -vec3f(.058,.061,.059)*mcp+.038*palmar*mottling);
    handContrast-=.054*mcp+.038*jointHeat*isDigit;
    handContrast+=.047*scale*scatter-.02*speck;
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
    handSlope=handFade*(.25*(down+.18*skew*transverse)*jointGate*bands.y+.245*palmSlope+
                   transverse*veinSlope+.029*grain*transverse+.044*isDigit*down*scatter);
    handDetail=1.-.30*handFade*palmar;
    roughShift=handFade*(.058*jointHeat-.034*tipHeat+.057*cloud+.057*palmar+.04*valley);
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
      let aa=clamp(.12+.56*pixel,.18,1.45);
      let plate=(1.-smoothstep(-aa,aa,dist))*gate;
      let edgeBand=sqbell((dist-.06)/(.17+.61*aa))*gate;
      let moon=1.-smoothstep(.08,.265,along+.27*arch+.022*flush);
      let margin=smoothstep(.872,.944,along+.119*arch+.008*deep);
      let rim=along-.038-.175*arch-.012*cloud;
      let root=sqbell(rim/.042);
      let fold=sqbell((rim-.055)/.035);
      let stria=dye_field(vec2f(2.18*lateral+.22*deep,.093*distal))*scale;
      let rose=sqbell((along-.56)/.34);
      let bed=vec3f(.421,.208,.183)+vec3f(.054,.011,.012)*rose
          +vec3f(.065,.094,.096)*moon+vec3f(.032,.024,.018)*deep+.022*stria;
      let plateTint=mix(bed,vec3f(.635,.525,.448)+.016*cloud,margin*select(.9,.59,thumb));
      base=mix(base,plateTint,.96*plate)*(1.-.073*edgeBand-.079*root*plate);
      handContrast=mix(handContrast,.026*rose-.105*root+.091*margin+.068*moon+.025*stria+.061*fold,plate)-.053*edgeBand;
      keratin=plate;
      nailRough=.393+.063*margin+.042*stria+.037*deep;
      plateGlint=plate*sqbell((along-.59)/.38);
      nailFold=plate*root+.76*edgeBand;
      handSlope=mix(handSlope,transverse*(.068*xy.y+.017*stria),plate)
          +.081*down*root*plate*clamp(23.*rim,-1.,1.);
    }
  }
  let skinWeight=handDetail*(1.-.93*keratin);
  let grit=(follicle.xy-128./255.)*(1.24+.12*handAmount)*scale*skinWeight;
  let tangent=normalize(cross(ng,axis)+vec3f(0.,0.,.0001));
  let bitangent=cross(tangent,ng);
  let relief=back*cephalic*vessel*.041-.058*crease*clamp(joint-2.,-1.,1.)
             +.051*cord*clamp(tendon*.44,-1.,1.);
  let localN=normalize(ng+tangent*(grit.x+.036*fine*skinWeight+relief)
                  +bitangent*(grit.y+.031*flush*skinWeight)+handSlope-ng*dot(ng,handSlope));
  let skinRough=clamp(.666-.086*handAmount-.024*digitBack+.05*elbow+.092*flush+.013*wrist+.13*pore+.056*deep+roughShift,.464,.82);
  let rough=mix(skinRough,nailRough,keratin);
  let n=normalize(transpose(undo)*localN);
  let armAxis=normalize(transpose(undo)*axis);
  let lamp=key_at(sceneIn.pos);
  let l=lamp.direction;
  let nv=saturate(dot(sceneNormal,v));
  let cosLight=dot(n,l);
  let jointContact=select(0.,sqbell((t-.096*u-22.8)/3.7)*.29,left);
  let edge=smoothstep(141.,230.,t);
  // Both palms now hang in open light. Only the baked thigh, finger
  // and bangle visibility terms reduce the local room irradiance.
  let oc=clamp(sceneIn.ao*(1.-jointContact),.024,1.);
  let vis=diffuse_shadow(sceneIn.pos,sceneNormal,mix(2.3,12.,edge));
  let light=frame.sun_color.rgb*lamp.gain;
  let direct=light*vis;
  let slant=saturate(.11+.89*cosLight);
  let specOc=oc*oc*smoothstep(.012,.35,nv);
  let f0=vec3f(mix(.026,.039,keratin));
  let fresnel=env_brdf(max(.22,nv),rough,f0);
  // Share the two-lobe response of the portrait material. A narrow
  // first-surface return follows the pores and the keratin plate.
  let glintDir=select(l,catch_at(sceneIn.pos).direction,frame.sh[6].w>0.);
  let wide=ggx(normalize(mix(sceneNormal,n,.28+.51*keratin)),v,l,min(.91,rough*1.14),f0);
  let tight=ggx(n,v,glintDir,max(.347,rough*.86),f0);
  let oil=.155+.038*digitBack+.133*plateGlint;
  let sheltering=clamp(1.-.53*pit-.42*furrows-.61*nailFold,.24,1.);
  let highlights=mix(direct*(ggx(n,v,l,rough,f0)*.63+.062*ggx(n,v,l,rough*.82,f0)),
                     direct*((1.24-.32*keratin)*wide+oil*tight),handAmount)*sheltering
                  +(.77+.19*handAmount)*ambient_specular(reflect(-v,n),rough)*fresnel*sheltering;
  // Translucency at grazing incidence and the thin edge by the cuff.
  let through=(1.-smoothstep(.0,.5,cosLight))*(.48+.52*vis)*vec3f(.058,.017,.009);
  let bounce=vec3f(.92,.94,1.0)*saturate(dot(sceneNormal,normalize(vec3f(-1.,.27,.37))));
  let ambientOc=vec3f(oc)+vec3f(.28,.086,.048)*oc*(1.-oc);
  // The overhanging cuff blocks the upper hemisphere before the
  // point source is fully hidden. Leave a warm return inside the roll.
  let shelter=smoothstep(162.,252.,t-.14*w+.09*u);
  let room=ambient(n)+returnLight+.093*bounce+vec3f(.033,.024,.020)*saturate(-n.y);
  let irradiance=ambientOc*room*(1.-vec3f(.33,.39,.41)*shelter)
                + (direct*slant*(1.-.096*shelter)+through*light)*oc;
  let broad=base*irradiance*(1.-fresnel.x*specOc);
  // The translucent bed sits behind a hard keratin plate. Retain its
  // tangent highlights and fine cuticle above the dermal diffusion.
  let hardFraction=.68*keratin;
  let softFraction=1.-hardFraction;
  let raking=clamp(dot(n-sceneNormal,l),-.18,.18)*vis;
  let hairLight=filament*vis*(.027+.12*sqbell((dot(armAxis,v)+dot(armAxis,l))/.39));
  let sharp=clamp(1.+handContrast+skinWeight*(1.+.09*handAmount)*(-.224*pore+.114*fleck-.142*pit+.054*scale*fine)
                    -.125*crease-1.09*filament+.49*raking,.47,1.26);
  // Restore a fraction of the epidermis contrast after the two
  // diffusion passes as in the upstream skin material.
  let crisp=pow(max(.04,dot(base,vec3f(.2126,.7152,.0722))*4.+.01),.45*handAmount);
  return SceneOut(vec4f(highlights*specOc+hairLight*light*oc+hardFraction*broad*sharp,crisp*sharp),
                  vec4f(broad*softFraction/crisp,1./sceneIn.clip.w));
}

// Use the upstream cotton fibre footprint and wrapped diffuse response.
// Its edge flag has a different meaning from the Lin Xu material index.
fn shirting(in: Cloth, edge:f32, ng:vec3f) -> vec3f {
  let thread = (in.weave.x + .28*sin(.08*in.weave.y)) * 2.65;
  let relief = sin(thread) * (1.-smoothstep(1.6,3.8,fwidth(thread))) * (1.-.85*edge);
  let strap = smoothstep(56.,68.,abs(in.weave.x));
  let rib = mix(cos(3.62*in.weave.x), sin(2.95*in.weave.y+.41*abs(in.weave.x)), strap);
  let hem = 1.+mix(.026,.11,strap)*edge*rib;
  let lamp = key_at(in.pos);
  let key = lamp.gain * sun_shadow(in.pos,ng) * saturate(.28+.72*dot(ng,lamp.direction));
  let light = ambient(ng) + key * frame.sun_color.rgb;
  // A folded edge crosses several threads per pixel at full length.
  // The mean of the rib is zero, so only the resolved picks survive.
  let pickWidth=max(fwidth(in.weave.x),fwidth(in.weave.y));
  let ribbon=mix(hem,1.,smoothstep(.39,1.12,pickWidth));
  return light*ribbon*(1.+.076*relief);
}
fn cotton(in: Cloth) -> SceneOut {
  let v = normalize(frame.camera.xyz - in.pos);
  let normal = normalize(in.normal);
  let ng = select(-normal,normal,dot(normal,v)>0.);
  let uv = in.weave.xy;
  let kind = round(in.weave.z);
  let panel = kind==1. || kind==9.;
  let bound = kind==2.;
  let arm = kind==3.;
  let trouser = kind==4. || kind==6.;
  let hide = kind==5. || kind==7.;
  let sole = kind==7.;
  let collar = kind==1. && uv.x<224. && uv.y<61.;
  let cuff = uv.x>1100.;
  let sleeve = kind==0. && uv.y>2050.;
  let stud = kind==8. && uv.y<0.;
  let fw = max(fwidth(uv.x),fwidth(uv.y));
  let dye = dye_field(uv*vec2f(.048,.072));
  let yarn = dye_field(uv*vec2f(1.92,.36))*(1.-smoothstep(.46,1.54,fw));
  let fibre = dye_field(uv*vec2f(1.08,2.15))*(1.-smoothstep(.34,1.13,fw));

  // Cotton with a diagonal twill and slightly unequal picks. Filter
  // frequencies independently to keep the far view free of moire.
  let turn = dot(uv,vec2f(8.8,5.5))+.97*dye;
  let pick = uv.y*15.7-.48*dye;
  let diagonal = sin(turn)*(1.-smoothstep(1.55,4.48,fwidth(turn)));
  let weft = sin(pick)*(1.-smoothstep(1.55,4.48,fwidth(pick)));
  let weave = .066*diagonal+.042*weft+.156*yarn+.094*fibre;
  let pitch = select(7.2,8.58,kind==9.);
  let ripple = dye_field(uv*vec2f(.080,.14)+vec2f(.28,6.93));
  let returnRoll=sin(.046*in.pos.y+.041*in.pos.x)+.49*sin(.084*in.pos.y-.06*in.pos.x);
  // The woven stripe rolls with the folded edge rather than staying
  // mathematically parallel to the topstitching. Minimum at the stand.
  let billow=sin(.053*in.pos.x+.016*in.pos.y)+.47*sin(.043*in.pos.z+.039*in.pos.x);
  let cant=select(.0,.069*billow*smoothstep(.0,64.,abs(in.pos.x)),collar);
  let pattern = uv.x/pitch+.018*dye+.011*ripple+cant+select(0.,.122*returnRoll,kind==9.);
  let stripe = ink(pattern,select(select(.153,.186,cuff),.149,kind==9.));
  // Coloured warp shares a light weft. The slightly warmer return
  // on the underside distinguishes it from bright bleached cotton.
  let white=vec3f(.727,.705,.697)*(.952+.048*ng.y+.023*ripple);
  let linen=mix(white,vec3f(.082,.078,.090),stripe);
  // The portrait film curve lifts dark values. Keep the charcoal
  // overshirt and black trouser wool separate under this same exposure.
  var base = select(vec3f(.0475,.0412,.0482),linen,panel);
  base = select(base,vec3f(.00382,.00347,.00427),trouser);

  // Fold-over collar: two rows of topstitching, a recessed channel at
  // each needle hole, and the raised outer bead carried by the edge mesh.
  let border = min(min(uv.y,58.-uv.y),uv.x);
  let radius = max(.27,.44*fwidth(border));
  let d = abs(border-2.45);
  let seam = (1.-smoothstep(.08,.16+radius,d))*.27/radius;
  let row = select(uv.x,uv.y,uv.x<min(uv.y,58.-uv.y));
  let stitch = ink(row/2.97,.76);
  let ridge = .077*exp(-1.5*(border-1.1)*(border-1.1))-.12*exp(-.73*border*border);
  let under = .13*(1.-smoothstep(.0,6.,border));
  if (collar) {
    base *= 1.+ridge-under-.19*seam;
    base = mix(base,vec3f(.83,.806,.76),.46*seam*stitch);
  }
  let dashed = ink(select(uv.x*.069,uv.y/3.1,cuff),.74);
  if (bound) {
    base = vec3f(.53,.516,.492)*(.76+.33*dashed);
  }
  // A repeated pick is subpixel at the full-body distance. Keep the
  // large variations in yarn tension; filter the needle impressions.
  let fibreRow=ink(uv.y/3.24,.74);
  let binding=abs(uv.x-2.64);
  let perf=1.-smoothstep(.03,.35+.55*fwidth(binding),binding);
  if(kind==8. && !stud){
    let edgeRoll=smoothstep(.04,.8,uv.x)*(1.-smoothstep(9.6,12.,uv.x));
    base*=.95+.082*edgeRoll+.087*perf*fibreRow;
  }
  if(kind==9.){
    let overlap=abs(uv.x-3.);
    base*=1.-.31*exp(-.12*overlap*overlap);
  }
  // Join channels and topstitching. Integrate each narrow line over
  // the pixel, as for the printed stripes, to avoid bright dotted edges.
  let drop = uv.y - 2400.;
  let welt = (uv.x-1181.736)*1.56;
  let edgeMm = select(drop,min(welt,53.3-welt),cuff);
  let stitchRow = ink(select(uv.x,uv.y,cuff)/3.16,.73);
  let foot = max(.22,fwidth(edgeMm));
  let inset = edgeMm-2.8;
  let dim = .84+.39*foot;
  let topstitch = .40/max(.40,foot)*exp(-pow(abs(inset)/max(.30,.55*foot),2.));
  let channel = .84/dim*exp(-inset*inset/(dim*dim));
  let nip = exp(-.4*edgeMm*edgeMm);
  if(sleeve || (panel && cuff)){
    base *= 1.-.20*channel-.24*nip;
    base += select(vec3f(.038,.036,.039),vec3f(.27,.26,.245),cuff)*topstitch*stitchRow;
  }
  let dyePool = dye_field(uv*vec2f(.012,.019));
  // Slubs survive at the seam where the actual warp is sub-pixel.
  // The field stays in garment millimetres, independent of the view.
  let clothUV=select(vec2f(in.pos.x-.37*in.pos.z,in.pos.y+.19*in.pos.x),
                     vec2f(in.pos.z+.34*in.pos.x,in.pos.y+.31*in.pos.z),sleeve);
  let clothMm=select(clothUV,uv,panel || trouser || bound || stud);
  let fieldWidth=max(fwidth(clothMm.x),fwidth(clothMm.y));
  let warpNoise=dye_field(clothMm*vec2f(.44,.081));
  let weftNoise=dye_field(clothMm*vec2f(.063,.634));
  let tuft=dye_field(clothMm*vec2f(.89,.92));
  // Subpixel slubs should disappear before the coarse variation of
  // tension. Filter each direction against its own projected pitch.
  let yarnWeight=1.-smoothstep(.51,1.55,fieldWidth);
  let warpSpan=max(fwidth(clothMm.x)*.44,fwidth(clothMm.y)*.081);
  let weftSpan=max(fwidth(clothMm.x)*.063,fwidth(clothMm.y)*.634);
  let warpLevel=1.-smoothstep(.36,1.12,warpSpan);
  let weftLevel=1.-smoothstep(.36,1.12,weftSpan);
  let slubs=.125*warpNoise*warpLevel+.114*weftNoise*weftLevel+.167*tuft*yarnWeight;
  let cloud=dye_field(clothMm*.087)+.72*dye_field(clothMm*.028);
  let fabric=!arm && !hide && !stud;
  let tuftWeight=select(1.,.42,panel || bound);
  // A few neighbouring warp ends take the same tension. These small
  // groups are still resolved after individual yarns leave the image.
  let warpGroup=dye_field(clothMm*vec2f(.191,.031)+.51*dyePool)
               *(1.-smoothstep(.66,1.53,.19*fieldWidth));
  // Yarn bundles run along a shallow bias, with short transverse
  // interruptions. Average the thread and the bundle separately.
  let mm=vec2f(.932*clothMm.x-.362*clothMm.y,.362*clothMm.x+.932*clothMm.y);
  let biasNoise=dye_field(mm*vec2f(1.13,.28)+.47*cloud);
  let crossNoise=dye_field(mm*vec2f(.35,1.15)-.32*dye);
  let napWidth=max(fwidth(mm.x),fwidth(mm.y));
  let fibreVisibility=1.-smoothstep(.58,1.87,napWidth);
  let clusters=dye_field(mm*vec2f(.432,.502)+vec2f(.46,-.37)*cloud)
               *(1.-smoothstep(1.04,3.12,napWidth));
  let biasFibre=(.14*biasNoise+.085*crossNoise)*fibreVisibility;
  let tension=.055*cloud+.052*warpGroup+slubs+.136*clusters+biasFibre;
  base *= 1.+.03*dye+.035*dyePool+.82*weave+select(0.,tension*tuftWeight,fabric);
  // The compressed edge of the placket. Both sides of the stitch rise
  // above the channel. Keep the thread darker than the white poplin.
  let seamPixel=max(.31,fwidth(uv.x));
  let track=(uv.x-2.28)/(.31+.43*seamPixel);
  let ridgeRoll=sqbell((uv.x-1.08)/.73)+.57*sqbell((uv.x-3.68)/.93);
  let weltLine=sqbell(track)/max(1.,seamPixel);
  if(kind==8. && !stud) {
     base*=.94+.15*ridgeRoll-.33*weltLine;
     base+=vec3f(.018,.015,.017)*weltLine*fibreRow;
  }
  var rough = select(select(.79,.72,panel),.878,trouser)+.044*dye+.017*weft;
  // Creases compress the mill scale across the seam.
  let twill=ink((uv.x+.21*uv.y)/.86,.19);
  if (trouser) {
    base*=1.+.136*dye+.082*(twill-.19);
    rough+=.025*(twill-.19);
  }
  var slope = vec2f(.078*diagonal+.104*yarn,.067*weft+.12*fibre);
  let lip = .19*channel*clamp(inset,-1.,1.)+.088*nip*clamp(edgeMm,-1.,1.);
  if(sleeve){slope.y+=lip;}
  if(panel && cuff){slope.x+=select(lip,-lip,welt>26.65);}
  if(fabric){
    slope+=vec2f(.094*warpNoise*warpLevel+.091*warpGroup,.074*weftNoise*weftLevel)
          +vec2f(.081,-.054)*tuft*yarnWeight;
    rough=clamp(rough+.042*cloud+.034*tuft,.41,.91);
  }
  if(fabric){
    slope+=tuftWeight*(vec2f(.098,-.043)*biasNoise*fibreVisibility+
                vec2f(.041,.084)*crossNoise*fibreVisibility+vec2f(.068,.03)*clusters);
  }
  if(kind==8. && !stud){slope.x+=.27*weltLine*track;}
  // Pressed seams across the draped side panels. The distance follows
  // the arc-length cut, so the thread has the same pitch around a fold.
  let sideLine=abs(uv.x)-249.76;
  let stepFoot=max(.36,fwidth(sideLine));
  let seamRow=ink((uv.y+.23*ripple)/3.12,.72);
  let seamLoad=smoothstep(255.,344.,-in.pos.y);
  let wash=sqbell(sideLine/(.78+.42*stepFoot));
  let lipEdge=abs(sideLine)-2.44;
  let outer=sqbell(lipEdge/(.58+.45*stepFoot));
  if(kind==0. && !sleeve){
    let pressed=seamLoad/max(1.,.65*stepFoot);
    base*=1.+pressed*(.094*outer-.384*wash);
    base+=pressed*vec3f(.018,.016,.019)*outer*seamRow;
    slope.x+=.32*pressed*wash*clamp(sideLine,-1.,1.)*sign(uv.x);
  }
  var f0 = select(.010,.006,trouser);
  // Four recessed holes and two thread bridges on the turned button.
  // The outer rim and central dish are mesh geometry.
  let local = uv+vec2f(0.,24.);
  let p = vec2f(.91*local.x+.415*local.y,-.415*local.x+.91*local.y);
  let hole = 1.-smoothstep(.28,.55+.29*fw,length(abs(p)-vec2f(.98)));
  let cord = (1.-smoothstep(.07,.27+.3*fw,abs(abs(p.x)-.98)))
           * (1.-smoothstep(.77,1.08,abs(p.y)))/max(1.,fw*1.68);
  if(stud){
    base=vec3f(.029,.026,.031)*(1.-.87*hole)+vec3f(.105,.099,.093)*cord;
    rough=.39+.27*hole+.17*cord;
    slope=vec2f(.02*yarn,.016*fibre);
    f0=.035-.024*hole;
  }
  if (hide) {
    // Slight burnish across the polished toe. The break above the
    // instep is less glossy, with a fine grain on both sides of it.
    let toe = smoothstep(100.,167.,uv.y-.005*uv.x*uv.x);
    let flex = exp(-pow(abs(uv.y-104.+.005*uv.x*uv.x)/23.,2.));
    base = select(vec3f(.014,.013,.0146),vec3f(.012,.011,.012),sole)*(1.+.09*dye+.11*fibre);
    rough = select(.437-.109*toe+.036*flex,.79,sole)+.053*dye;
    slope = vec2f(yarn,fibre)*(.136-.061*toe+.057*flex);
    f0 = select(.034,.019,sole);
  }
  // Rest-space cotangents keep the weave attached to the panel. Even
  // the zero-width UVs of turned edges have a defined shading normal.
  let across = cross(ng,dpdy(in.pos));
  let down = cross(dpdx(in.pos),ng);
  let tx = across*dpdx(uv.x)+down*dpdy(uv.x);
  let ty = across*dpdx(uv.y)+down*dpdy(uv.y);
  let scale = inverseSqrt(max(1.e-16,max(dot(tx,tx),dot(ty,ty))));
  let n = normalize(ng+(tx*slope.x+ty*slope.y)*scale);
  let dx = dpdx(n);
  let dy = dpdy(n);
  let a = rough*rough;
  rough = sqrt(sqrt(saturate(a*a+min(.15,.19*(dot(dx,dx)+dot(dy,dy))))));
  let cottonLight=shirting(in,select(0.,1.,bound),n);
  // Curvature is baked into the visibility channel on the cloth
  // mesh. Do not derive it again per triangle in screen space.
  let mmx=length(dpdx(in.pos));
  let mmy=length(dpdy(in.pos));
  if(arm){return forearm(in,v,ng,mmx,mmy);}
  let lamp = key_at(in.pos);
  let l = lamp.direction;
  let nl = dot(n,l);
  let nv = saturate(dot(n,v));
  let visibility = diffuse_shadow(in.pos,ng,select(select(3.6,6.2,panel),1.3,stud || hide));
  let direct = frame.sun_color.rgb*lamp.gain*visibility;
  let sky = ambient(n);
  let ao = clamp(in.ao,.03,1.16);
  let grazing=1.-saturate(dot(ng,v));
  let wrap=select(.092,.044,hide);
  let keyDiffuse=direct*saturate(wrap+(1.-wrap)*nl);
  let incident=mix(sky+keyDiffuse,cottonLight,select(0.,.72,panel || bound));
  let r=reflect(-v,n);
  let env=ambient_specular(r,rough)*env_brdf(max(.28,nv),rough,vec3f(f0));
  let gloss=ggx(n,v,l,rough,vec3f(f0));
  let spec=(direct*gloss+env)*select(select(.147,.063,trouser),.89,hide || stud);
  // A wide reflector on the opposite side carries the dye colour.
  // Keep its effect on folded textile diffuse. Only leather has a
  // distinct reflection of the panel on the polished toe.
  let softbox=normalize(vec3f(-1.55*l.x,.25+1.11*l.y,.29*l.z));
  let area=saturate(.06+.94*dot(ng,softbox));
  let bounce=pow(saturate(dot(ng,normalize(vec3f(-.86,.27,-.51)))),2.);
  let edge=saturate(dot(ng,normalize(vec3f(.66,.30,-.66))));
  // Broad strip from the open side of the set, gated by the actual
  // fold. Shadow-side panels receive room light, not a flat grey tint.
  let grazingCard=normalize(vec3f(-.94,.28,.155));
  let sidelight=pow(saturate(dot(ng,grazingCard)),2.);
  let fill=vec3f(.165,.159,.18)*area+.156*bounce+.155*edge
           +vec3f(.33,.31,.289)*sidelight;
  let leatherLight=select(0.,.068*pow(saturate(dot(r,softbox)),16.),hide && !sole);
  let darkFabric=trouser || kind==0. || (kind==8. && !stud);
  let indirect=mix(incident,.76*sky+1.11*keyDiffuse,select(0.,1.,darkFabric));
  let diffuse=base*(indirect+fill);
  // A yarn bundle is brightest when the light grazes the nap across
  // the grain. This lobe follows both the UV tangent and the real
  // light, leaving shadowed pleats free of constant additive shine.
  let grainAxis=ty*inverseSqrt(max(1.e-15,dot(ty,ty)));
  let halfKey=normalize(v+l*.997);
  let sin2=saturate(1.-dot(n,halfKey)*dot(n,halfKey));
  let tilt=dot(grainAxis,halfKey);
  let fuzz=(.81+.19*warpNoise*warpLevel+.13*cloud)*(1.-.44*tilt*tilt);
  let keyPile=direct*pow(sin2,1.35)*saturate(.16+.84*nl);
  let skyPile=(sky+.58*fill)*grazing*grazing;
  let lint=select(.007,select(.0185,.00355,trouser),darkFabric);
  let pile=select(vec3f(0.),(keyPile+skyPile)*fuzz*lint,fabric);
  // The broad lobe of a fibre is strongest across the yarn and
  // falls off along its length. Mask it where the opposite panel
  // blocks the incident light. Trousers carry a darker wool nap.
  let fibreDir=normalize(ng+.001*grainAxis);
  let halfCard=normalize(grazingCard+.98*v);
  let perpendicular=1.-abs(dot(halfCard,grainAxis));
  let retro=pow(saturate(dot(fibreDir,halfCard)),5.)*(.34+.66*perpendicular);
  let roof=saturate(dot(ng,normalize(vec3f(-.51,.84,.19))));
  let nap=(.68*roof+.32*area)*(.94+.18*warpGroup);
  let lift=.047*nap*saturate(.51+.49*nl);
  let fold=select(1.,clamp(.859+.224*ng.y+.117*dot(ng,l)+lift+.312*nap,.51,1.64),darkFabric);
  let edgeLift=select(1.,.89+.54*roof+.46*edge,trouser);
  let softness=select(select(.057,.45,kind==8.),.045,trouser);
  let occlusion=pow(mix(ao,1.,softness),select(1.,1.47,darkFabric));
  let glint=retro*(.19+.81*sidelight)*(.84+.19*clusters+.49*biasFibre);
  let raised=select(vec3f(0.),base*(.073*roof+.47*glint)*.62,darkFabric);
  let radiance=edgeLift*fold*(diffuse+pile+raised)*occlusion+(spec+leatherLight)*occlusion*occlusion;
  return SceneOut(vec4f(radiance,1.),vec4f(0.));
}
@fragment fn fs_shirt(in: Cloth) -> SceneOut { return cotton(in); }
@fragment fn fs_leather(in: Cloth) -> SceneOut { return cotton(in); }
@fragment fn fs_metal(in: Cloth) -> SceneOut {
  let v = normalize(frame.camera.xyz - in.pos);
  let n = normalize(in.normal);
  let lamp = key_at(in.pos);
  let r = reflect(-v,n);
  let glint = pow(saturate(dot(r,lamp.direction)),62.);
  let strip = pow(saturate(dot(r,normalize(vec3f(.9,.3,.55)))),17.);
  let key = glint * lamp.gain * sun_shadow(in.pos,n);
  let hand = in.pos.y < -500. && abs(in.pos.x)>100.;
  let col = mix(vec3f(.027,.022,.021),vec3f(.49,.469,.439),smoothstep(-.14,.55,r.y));
  var reflection = col+key*frame.sun_color.rgb*3.3+.63*strip;
  let width = fwidth(r.x)+fwidth(r.y);
  if(!hand && in.pos.y < -540.) {
    // The waistband stud is dark, brushed gunmetal. The highlight is
    // confined to its machined lip, distinct from the silver chain.
    let reflectivity=.18+.31*pow(1.-saturate(dot(n,v)),3.);
    reflection=vec3f(.012,.011,.014)+reflectivity*reflection;
  }
  if(hand) {
    // The beads reflect the dark trousers below, the near forearm
    // along the inside of the loop and two soft rectangular sources.
    let broad = smoothstep(-.63,.72,r.y);
    let silver = mix(vec3f(.018,.016,.018),vec3f(.29,.29,.284),broad);
    let warm = mix(silver,vec3f(.21,.119,.072),.74*smoothstep(.18,.77,-r.x));
    let card = sqbell((r.z-.38)/.27)*smoothstep(.18,.8,r.y);
    let longStrip = sqbell((r.y-.19+.18*r.z)/.15)*smoothstep(.37,.73,r.x);
    let below = smoothstep(.22,.41,-r.y)*(1.-smoothstep(.48,.77,-r.y));
    let aa = 1.-smoothstep(.36,1.5,width);
    let polished = warm + vec3f(.68,.65,.63)*(.78*card+.63*longStrip+.12*below);
    reflection = mix(vec3f(.152,.144,.138),polished,aa)+(.47+.53*aa)*key*frame.sun_color.rgb*2.7;
    reflection+=.082*pow(1.-saturate(dot(n,v)),3.);
  }
  return SceneOut(vec4f(reflection*in.ao,1.),vec4f(0.));
}
