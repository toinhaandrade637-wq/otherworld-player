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
fn forearm(in:Cloth,v:vec3f,ng:vec3f,px:f32,py:f32) -> SceneOut {
  let left=in.pos.x>0.;
  let s=select(-1.,1.,left);
  let h=vec3f(s*167.15,select(-698.66,-696.96,left),-27.42);
  let axis=normalize(select(vec3f(-.1919,.8777,-.4391),vec3f(.2065,.8733,-.4412),left));
  let forward=normalize(cross(vec3f(s,0.,0.),axis))*s;
  let outward=normalize(cross(axis,forward))*s;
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
  let level=max(0.,log2(pixel*30.));
  let frontFacing=smoothstep(.21,.89,abs(dot(ng,forward)));
  let follicle=mix(textureSampleLevel(clothes_detail,samp,mark/23.7,level),
                   textureSampleLevel(clothes_detail,samp,mark2/24.9,level),frontFacing);
  let scale=1.-smoothstep(.36,1.24,pixel);
  let pore=scale*(follicle.z-.17);
  let fleck=scale*(follicle.w-.14);
  let tan=smoothstep(-.26,.85,dot(ng,outward)+.43*dot(ng,forward));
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
  let warmth=.77*elbow+.29*wrist+.59*knuckle+.29*flush+.26*deep
            +.62*eminence+.48*ulna+.21*sqbell((t-143.-.32*u)/51.);
  var base=mix(vec3f(.405,.224,.167),vec3f(.366,.178,.127),.83*tan+.11*deep);
  base*=1.+vec3f(.092,-.038,-.071)*warmth+vec3f(.059,.058,.039)*deep
         +vec3f(.039,.060,.066)*flush+.034*fine*scale;
  base*=1.-vec3f(.159,.001,-.036)*vein-.132*crease-.106*crook;
  base*=1.+vec3f(.095,.036,.019)*mottling+vec3f(.061,-.027,-.049)*deep;
  base*=1.+vec3f(.015,.064,.066)*cord-vec3f(.016,.041,.051)*warmth;
  // Hand detail is attached to the original arm UVs. Longitudinal
  // coordinates measured on the two hands agree even though the right
  // wrist sits 1.65 mm lower. Use the posed z only to separate digits,
  // leaving room for the small lateral drift at the knuckles.
  let depth=-in.pos.y-select(1.65,0.,left);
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
    let index=z>3.8+.144*(depth-819.);
    let pinky=z< -40.;
    let ring=z< -18.7+.046*(depth-814.);
    // Interphalangeal creases on the dorsal UV chart, followed by
    // the measured start and end of the nail island. The palmar UV
    // travels farther around each digit, accounted for below.
    var row=vec4f(116.2,144.8,162.80,177.40);
    var lateral=z+6.6-.100*(depth-815.);
    var halfWidth=9.9;
    var skew= -.42;
    if(index){
      row=vec4f(114.8,141.1,154.23,168.31);
      lateral=z-12.2-.145*(depth-808.);
      halfWidth=9.3;
      skew=.64;
    }
    if(ring){
      row=vec4f(112.8,138.8,154.74,168.50);
      lateral=z+28.6-.026*(depth-813.);
      halfWidth=9.1;
      skew= -.73;
    }
    if(pinky){
      row=vec4f(102.4,123.1,133.85,145.37);
      lateral=z+48.94;
      halfWidth=7.0;
      skew=1.05;
    }
    if(thumb){
      row=vec4f(0.,64.1,71.83,90.14);
      lateral=x-128.+.254*(depth-754.);
      halfWidth=10.1;
      skew= -.89;
    }
    let broadside=normalize(mix(vec3f(.95*s,0.,.31),vec3f(-.19*s,0.,.98),thumbWeight));
    let transverse=vec3f(-s*broadside.z,0.,s*broadside.x);
    let facing=dot(ng,broadside);
    let palmar=smoothstep(.11,.82,-facing);
    let dorsal=smoothstep(.14,.82,facing);
    let broadGate=palmar+dorsal;
    let across=lateral/halfWidth;
    let pad=1.-smoothstep(.38,1.10,abs(across));
    // Vary the fan and split of each fold. The incomplete secondary
    // branch is shallower at the fingertip than at the first joint.
    let curl=distal-palmar*select(5.85,2.3,thumb);
    let arc=1.13*across*across+.37*deep+.22*flush+.16*s;
    let proximal=curl-row.x+arc+skew*across;
    let terminal=curl-row.y+.64*arc-.68*skew*across;
    let useBase=abs(proximal)<abs(terminal);
    let d=select(terminal,proximal,useBase);
    let split=1.63+.69*skew*across+.32*flush;
    let twig=smoothstep(-.62,.46,skew*across+.42*flush);
    let bands=hand_fold(d,.39,pixel)
          +(.13+.56*twig)*hand_fold(d-split,.29,pixel)
          +(.46-.36*twig)*hand_fold(d+2.17-.74*across,.31,pixel);
    let jointGate=pad*broadGate*scale*(.89+.23*flush+.16*deep)
                  *select(.76,1.,useBase)*select(1.,.73,thumb);
    let fingerLine=bands.x*jointGate;
    let jointHeat=pad*(.40+.60*broadGate)*(sqbell(proximal/6.4)+.70*sqbell(terminal/4.7));
    let tipHeat=sqbell((distal-row.w+6.)/8.7)*(.45+.55*palmar);
    // These creases cross the palm at different angles. Fade the
    // short branches before the thumb web and the interdigital folds.
    let k=z+25.;
    let palmMask=palmar*handFade*(1.-smoothstep(776.,793.,depth))*smoothstep(127.,141.,x);
    let h1=depth-772.+.25*k+.006*k*k+.79*deep+.33*flush+.43*s;
    let h2=depth-759.-.35*k+.008*k*k+.63*deep+.29*flush;
    let h3=z+14.-.012*(depth-738.)*(depth-738.)+.53*deep+.26*flush;
    let firstFold=hand_fold(h1,.45,pixel)*sqbell((k+10.)/19.);
    let middleFold=hand_fold(h2,.41,pixel)*sqbell((k-1.)/17.);
    let thenarFold=hand_fold(h3,.49,pixel)*sqbell((depth-744.)/23.);
    let shortFold=hand_fold(h2+2.6+.33*k,.30,pixel)*sqbell((k+7.)/9.);
    let palmGate=scale*palmMask*(.81+.29*flush+.26*mottling);
    let palmFolds=(firstFold+.87*middleFold+.71*thenarFold+.53*shortFold)*palmGate;
    let valley=fingerLine*(.69+.46*palmar)+palmFolds.x;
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
    let blood=(jointHeat+.78*tipHeat)*max(thumbWeight,smoothstep(788.,805.,depth))+.62*mound+.53*mcp+.34*web;
    let cloud=dye_field(vec2f(z-.18*x,depth+.29*x)*.088+vec2f(s*33.,11.));
    base*=1.+handFade*(vec3f(.104,-.034,-.048)*blood
           +vec3f(.061,.108,.091)*palmar+vec3f(.008,.039,.052)*hollow
           +vec3f(.046,-.020,-.027)*cloud+vec3f(.031,.013,.009)*deep
           -vec3f(.075,.104,.114)*web-vec3f(.132,.201,.211)*valley);
    // Preserve submillimetre contact above the dermal blur. A few
    // smaller oblique furrows intersect the main flexion lines.
    let sideFold=hand_fold(d+.39*across+3.34+.22*fine,.30,pixel).x*jointGate*twig;
    let palmCross=hand_fold(h1-3.8+.43*k+.19*fine,.31,pixel).x*palmGate*sqbell((k+11.)/13.);
    let tendonLine=z+19.-.14*(depth-756.)+2.2*sin(depth*.101+1.3*s)+.38*cloud;
    let veinFoot=sqbell((depth-748.)/27.)*dorsal*handFade;
    let vesselD=(sqbell(tendonLine/1.47)+.75*sqbell((tendonLine+.41*(depth-770.))/1.23))*veinFoot;
    let between=sqbell((fan+4.)/4.1)+sqbell((fan+22.)/4.)+sqbell((fan+39.)/4.5);
    let channel=between*sqbell((depth-772.)/16.)*dorsal;
    base*=1.+handFade*(vec3f(.052,-.063,-.067)*blood+vec3f(.019,.044,.034)*palmar
          -vec3f(.161,.056,.023)*vesselD-vec3f(.139,.207,.233)*valley-.102*channel);
    returnLight=vec3f(.185,.142,.121)*handFade*(.38+.62*palmar)*(.71+.29*dot(ng,normalize(vec3f(-.72*s,.09,-.42))));
    handContrast=handFade*(.042*palmMask+.079*mcp-.071*channel-.166*valley
                  -.083*sideFold-.118*palmCross-.04*vesselD-.106*web);
    let down=vec3f(0.,-1.,0.);
    let palmSlope=(firstFold.y*(down+.26*transverse)+.87*middleFold.y*(down-.35*transverse)
                  +.71*thenarFold.y*(transverse-.024*(depth-738.)*down))*palmGate;
    handSlope=handFade*(.238*down*jointGate*bands.y+.211*palmSlope);
    handDetail=1.-.30*handFade*palmar;
    roughShift=handFade*(.035*jointHeat-.038*tipHeat+.034*cloud+.04*palmar);
    // Keep the original nail island. Its U coordinate is a coverage
    // mask, not a physical distance. V follows the plate through flexion.
    if(nail){
      let along=(distal-row.z)/(row.w-row.z);
      let plate=smoothstep(190.,215.,in.weave.x);
      let edgeBand=sqbell((in.weave.x-199.)/10.);
      let arch=across*across;
      let moon=1.-smoothstep(.06,.22,along+.26*arch+.024*flush);
      let margin=smoothstep(.815,.94,along+.144*arch+.021*deep);
      let root=sqbell((along-.035-.17*arch)/.058);
      let stria=dye_field(vec2f(2.38*lateral+.22*deep,.093*distal))*scale;
      let rose=sqbell((along-.53)/.34);
      let bed=vec3f(.462,.239,.189)+vec3f(.037,-.007,-.011)*rose
          +vec3f(.041,.069,.072)*moon+vec3f(.032,.024,.018)*deep+.013*stria;
      let plateTint=mix(bed,vec3f(.574,.403,.330)+.016*cloud,margin);
      base=mix(base,plateTint,.91*plate)*(1.-.069*edgeBand-.088*root*plate);
      handContrast=mix(handContrast,.052*rose-.166*root+.17*margin+.062*moon+.018*stria,plate)-.093*edgeBand;
      returnLight+=vec3f(.048,.039,.034)*plate;
      keratin=plate;
      nailRough=.321+.042*margin+.034*stria+.025*deep;
      handSlope+=transverse*plate*(.032*across+.017*stria)
          +.057*down*root*plate*clamp(20.*(along-.035-.17*arch),-1.,1.);
    }
  }
  let skinWeight=handDetail*(1.-.93*keratin);
  let grit=(follicle.xy-128./255.)*1.24*scale*skinWeight;
  let tangent=normalize(cross(ng,axis)+vec3f(0.,0.,.0001));
  let bitangent=cross(tangent,ng);
  let relief=back*cephalic*vessel*.041-.058*crease*clamp(joint-2.,-1.,1.)
             +.051*cord*clamp(tendon*.44,-1.,1.);
  let n=normalize(ng+tangent*(grit.x+.036*fine*skinWeight+relief)
                  +bitangent*(grit.y+.031*flush*skinWeight)+handSlope-ng*dot(ng,handSlope));
  let skinRough=clamp(.615+.05*elbow+.101*flush-.037*wrist+.1*pore+.056*deep+roughShift,.42,.82);
  let rough=mix(skinRough,nailRough,keratin);
  let lamp=key_at(in.pos);
  let l=lamp.direction;
  let nv=saturate(dot(ng,v));
  let cosLight=dot(n,l);
  let jointContact=select(0.,sqbell((t-.096*u-22.8)/3.7)*.29,left);
  let edge=smoothstep(141.,230.,t);
  let pocket=smoothstep(689.,727.,-in.pos.y-.26*u+.15*w);
  let oc=clamp(in.ao*(1.-jointContact)*(1.-.44*pocket),.008,1.);
  let vis=diffuse_shadow(in.pos,ng,mix(2.3,12.,edge));
  let light=frame.sun_color.rgb*lamp.gain;
  let direct=light*vis;
  let slant=saturate(.11+.89*cosLight);
  let specOc=oc*oc*smoothstep(.012,.35,nv);
  let f0=vec3f(mix(.026,.039,keratin));
  let fresnel=env_brdf(max(.22,nv),rough,f0);
  let highlights=direct*(ggx(n,v,l,rough,f0)*.80+.12*ggx(n,v,l,rough*.77,f0))
                  +ambient_specular(reflect(-v,n),rough)*fresnel;
  // Translucency at grazing incidence and the thin edge by the cuff.
  let through=(1.-smoothstep(.0,.5,cosLight))*(.48+.52*vis)*vec3f(.058,.017,.009);
  let bounce=vec3f(.92,.94,1.0)*saturate(dot(ng,normalize(vec3f(-1.,.27,.37))));
  let ambientOc=vec3f(oc)+vec3f(.28,.086,.048)*oc*(1.-oc);
  let irradiance=ambientOc*(ambient(n)+returnLight+.203*bounce+vec3f(.046,.034,.029)*saturate(-n.y))
                + (direct*slant+through*light)*oc;
  let broad=base*irradiance*(1.-fresnel.x*specOc);
  let raking=clamp(dot(n-ng,l),-.18,.18)*vis;
  let hairLight=filament*vis*(.027+.12*sqbell((dot(axis,v)+dot(axis,l))/.39));
  let sharp=clamp(1.+handContrast+skinWeight*(-.224*pore+.114*fleck-.142*pit+.048*scale*fine)
                    -.092*crease-1.07*filament+.63*raking,.47,1.26);
  return SceneOut(vec4f(highlights*specOc+hairLight*light*oc,sharp),vec4f(broad,1./in.clip.w));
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
  return light*hem*(1.+.095*relief);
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
  let pattern = uv.x/pitch+.013*dye+.008*ripple+select(0.,.117*returnRoll,kind==9.);
  let stripe = ink(pattern,select(select(.168,.196,cuff),.145,kind==9.));
  let linen = mix(vec3f(.664,.633,.629),vec3f(.129,.111,.124),stripe);
  // The portrait film curve lifts dark values. Keep the charcoal
  // overshirt and black trouser wool separate under this same exposure.
  var base = select(vec3f(.059,.053,.061),linen,panel);
  base = select(base,vec3f(.0052,.00495,.00613),trouser);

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
  let yarnWeight=1.-smoothstep(.82,2.9,fieldWidth);
  let slubs=(.12*warpNoise+.064*weftNoise+.17*tuft)*yarnWeight;
  let cloud=dye_field(clothMm*.087)+.72*dye_field(clothMm*.028);
  let fabric=!arm && !hide && !stud;
  let tuftWeight=select(1.,.36,panel || bound);
  base *= 1.+.032*dye+.037*dyePool+weave+select(0.,(.058*cloud+slubs)*tuftWeight,fabric);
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
  var rough = select(select(.728,.647,panel),.84,trouser)+.053*dye+.017*weft;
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
    slope+=vec2f(.102*warpNoise+.11*tuft,.071*weftNoise-.058*tuft)*yarnWeight;
    rough=clamp(rough+.042*cloud+.034*tuft,.41,.91);
  }
  if(kind==8. && !stud){slope.x+=.23*weltLine*track;}
  var f0 = .012;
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
  let grazing = pow(1.-saturate(dot(ng,v)),3.5);
  let pile = select(.024,.005,trouser);
  let rim = select(pile,0.,hide)*grazing*(.90+.17*warpNoise);
  let wrap = select(.122,.044,hide);
  let incident=mix(sky+direct*saturate(wrap+(1.-wrap)*nl),cottonLight,
                   select(0.,.72,panel || bound));
  let diffuse = base*incident
              + rim*(sky+direct*saturate(nl+.44));
  let r = reflect(-v,n);
  let env = ambient_specular(r,rough)*env_brdf(max(.28,nv),rough,vec3f(f0));
  let gloss = ggx(n,v,l,rough,vec3f(f0));
  let spec = (direct*gloss+env)*select(select(.49,.227,trouser),1.,hide);
  // Soft return from the unlit side of the studio and grazing fabric pile.
  let bounce=pow(saturate(dot(n,normalize(vec3f(-.86,.27,-.51)))),2.);
  let edge=max(0.,dot(n,normalize(vec3f(.66,.30,-.66))));
  let returnLight=base*(.146*bounce+.14*edge);
  let nap=select(0.,.0024+.006*edge+.005*bounce,trouser)*(.11+.89*grazing);
  // A large lateral softbox. The half-angle term describes the
  // sheen of brushed yarns between the clamped grazing directions.
  let softbox=normalize(vec3f(-1.55*l.x,.25+1.11*l.y,.29*l.z));
  let area = saturate(.06+.94*dot(n,softbox));
  let halfDir=normalize(softbox+v);
  let sin2=1.-pow(max(0.,dot(n,halfDir)),2.);
  let clothReturn=select(select(.031,.0039,trouser),0.,hide || panel || stud);
  // Broad off-axis reflection on the brushed surface follows the warp
  // through the contours of the sleeves, crossover and trousers.
  let grainAxis=ty*inverseSqrt(max(1.e-15,dot(ty,ty)));
  let tilt=dot(grainAxis,halfDir);
  let sheen=clothReturn*area*pow(clamp(sin2,.0,1.),1.18)*(.78+.57*tilt*tilt);
  let leatherLight=select(0.,.087*pow(saturate(dot(r,softbox)),16.),hide && !sole);
  let fill=base*vec3f(.24,.23,.25)*area;
  let darkFabric=trouser || kind==0. || (kind==8. && !stud);
  // A satin-like broad lobe on compressed folds. Back-facing valleys
  // receive bounce but not the bright return from the fabric fibres.
  let facingShell=dot(ng,softbox);
  let velvet=pow(1.-saturate(dot(ng,v)),1.85);
  let softRidge=pow(saturate(.14+.86*facingShell),1.77);
  let scatter=select(0.,select(.027,.0036,trouser),darkFabric)
                 *(.54*softRidge+.57*velvet)*(.9+.18*cloud);
  // The lit faces of folds catch a broad, warp-oriented reflection.
  // Wool has a lower, more diffuse return than the brushed shirt.
  let halfKey=normalize(v+l);
  let bias=dot(grainAxis,halfKey);
  let rake=pow(saturate(dot(n,halfKey)),select(11.,7.,trouser))*(1.-.62*bias*bias);
  let yarnSheen=direct*rake*select(0.,select(.024,.0039,trouser),darkFabric)
                *smoothstep(-.12,.44,nl);
  let response=select(1.,select(.99,1.04,trouser)*(.92+.36*area-.069*max(0.,ng.x)),darkFabric);
  let softness=select(select(.053,.63,kind==8.),.045,trouser);
  let occlusion=pow(mix(ao,1.,softness),select(1.,1.22,darkFabric));
  let foldLight=select(1.,clamp(1.+.35*ng.y-.29*l.x*ng.x,.65,1.33),trouser);
  let radiance = foldLight*response*(diffuse+returnLight+nap*.45+fill+sheen+scatter)*occlusion
               +(spec+leatherLight+yarnSheen)*occlusion*occlusion;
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
