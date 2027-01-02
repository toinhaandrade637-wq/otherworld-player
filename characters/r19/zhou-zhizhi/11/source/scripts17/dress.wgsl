// Zhou Zhizhi. UVs are millimetres measured on the flat pattern, so the
// print follows the gathers and never slides over the body when orbiting.
fn z_petals(p:vec2f, size:f32, blur:f32) -> vec2f {
  let radius = length(p);
  let c = p.x/max(radius,.001);
  let petal = c*(5.+c*c*(16.*c*c-20.));
  let border = size*(.84+.18*petal);
  let disk = 1.-smoothstep(border-blur,border+blur,radius);
  let heart = 1.-smoothstep(.12*size-blur*.4,.29*size+blur*.4,radius);
  return vec2f(disk,heart);
}
fn z_sprigs(uv:vec2f, base:vec3f, pixel:f32, tulle:bool) -> vec3f {
  let spacing = select(28.9,47.3,tulle);
  let bias = vec2f(dye_field(uv*.015),dye_field(.011*uv+.37));
  let q = vec2f(uv.x+.245*uv.y,uv.y-.23*uv.x)/spacing+.28*bias;
  let cell = floor(q);
  let seed = dye_cell(cell);
  let angle = 6.28*dye_cell(cell+vec2f(45.,89.));
  let dir = vec2f(cos(angle),sin(angle));
  let xy = (fract(q)-.5-.492*vec2f(seed,dye_cell(cell+13.5)))*spacing;
  let p = vec2f(dot(xy,dir),dot(xy,vec2f(-dir.y,dir.x)));
  let blur = clamp(.16+.42*pixel,.2,2.3);
  let flowers = z_petals(p,select(2.65,3.92,tulle)+1.1*seed,blur);
  let bud = z_petals(p-vec2f(-4.35,2.3),1.38,blur);
  let leaf = length(vec2f((p.y-.44*p.x-2.14)*1.9,p.x-3.9));
  let tip = length(vec2f((p.x+.39*p.y+2.5)*2.1,p.y-5.1));
  let foliage = 1.-smoothstep(2.61-blur,2.61+blur,min(leaf,tip));
  let flowerDye = mix(vec3f(.69,.374,.35),vec3f(.77,.634,.264),smoothstep(-.1,.12,seed));
  let tint = mix(vec3f(.291,.359,.17),flowerDye,select(.42,1.,tulle));
  let greenery = mix(base,vec3f(.22,.324,.17),foliage*select(.224,.115,tulle));
  let petals = mix(greenery,tint,select(.275,.65,tulle)*(flowers.x+.56*bud.x));
  let print = mix(petals,vec3f(.28,.195,.052),.414*flowers.y);
  return mix(base,print,1.-smoothstep(3.8,7.4,pixel));
}
// Keep the depth of the clothing under the net in the uncovered samples.
// Bit zero is deliberately always set on the veil. The single-sample phone
// pipeline keeps its full silhouette and the continuous scattering term.
struct DressOut {
  @location(0) color: vec4f,
  @location(1) skin: vec4f,
  @builtin(sample_mask) coverage: u32,
}
fn dress(in: Cloth) -> DressOut {
  let k=round(in.weave.z);
  let shoulderTape=k==12.&&in.weave.y>=31.;
  let uv=in.weave.xy-vec2f(0.,select(0.,32.,shoulderTape));
  let v=normalize(frame.camera.xyz-in.pos);
  let n0=normalize(in.normal);
  let ng=select(-n0,n0,dot(n0,v)>0.);
  let pixel=length(fwidth(uv))*.72;
  let fine=1.-smoothstep(.39,1.08,pixel);
  let slub=dye_field(uv*vec2f(.41,.14));
  let weft=ink(uv.y*1.81+.29*slub,.46)-.46;
  let warp=ink(uv.x*2.41+.17*slub,.52)-.52;
  let twill=ink(dot(uv,vec2f(.87,1.13))+.26*slub,.43)-.43;
  let stitch=ink(uv.y/3.18,.72);
  let mesh=ink((uv.x+uv.y)*.55,.24)+ink((uv.x-uv.y)*.55,.24)-.48;
  // Follow the grain of the actual cloth through mirrored patterns,
  // both sides of the ruffle and the tight turn over each shoulder.
  let ux=dpdx(uv);
  let uy=dpdy(uv);
  let px=dpdx(in.pos);
  let py=dpdy(in.pos);
  let a1=cross(py,ng);
  let a2=cross(ng,px);
  let orientation=sign(dot(a1,px));
  let tu=a1*ux.x+a2*uy.x;
  let tv=a1*ux.y+a2*uy.y;
  let grainU=tu*orientation*inverseSqrt(max(1.e-12,dot(tu,tu)));
  let grainV=tv*orientation*inverseSqrt(max(1.e-12,dot(tv,tv)));
  // Filter the warp and the filling independently. At a grazing angle
  // only the threads that are still resolved contribute to the slope.
  let footprint=abs(ux)+abs(uy);
  let slant=dye_field(uv*vec2f(.093,.14));
  let yarnU=uv.x*1.02+.22*slant+.112*slub;
  let yarnV=uv.y*.936+.148*slub-.192*slant;
  // A pick becomes unresolved at half a repeat per pixel. Use the
  // distorted yarn phase, including stretch on the bias and at seams.
  let resolved=vec2f(1.)-smoothstep(vec2f(.168),vec2f(.487),fwidth(vec2f(yarnU,yarnV)));
  let tow=sin(6.283185*vec2f(yarnU,yarnV))*resolved;
  let picks=cos(6.283185*vec2f(yarnU,yarnV))*resolved;
  let nap=dye_field(uv*vec2f(.53,1.74))*(1.-smoothstep(.31,.82,footprint.y));
  let twist=dye_field(uv*vec2f(1.41,.196))*(1.-smoothstep(.35,.89,footprint.x));
  let threadRun=uv.x/2.84+.137*slant+.043*slub;
  let lockstitch=ink(threadRun,.732);
  let sewDist=select(uv.y,min(uv.y,16.-uv.y),shoulderTape);
  let line=sewDist-select(1.82,2.16,shoulderTape)-.23*slant-.137*slub;
  let fade=1.-smoothstep(.46,1.82,max(footprint.x,footprint.y));
  let turned=select(0.,1.,k==11.||shoulderTape);
  let seamRoll=turned*fade*(.32*line*sqbell(line/.78)-.13*sqbell((line+1.32)/.37));
  let bump=select(select(0.,.42,k==13.||k==15.),1.,k<=12.);
  let slopeU=.087*tow.x*(1.+.33*picks.y)+.174*twist+.069*slub;
  let slopeV=.068*tow.y*(1.-.29*picks.x)+.157*nap+.057*slant
             +seamRoll*select(1.,-1.,shoulderTape&&uv.y>8.);
  let n=normalize(ng+bump*(slopeU*grainU+slopeV*grainV));
  let cottonLight=shirting(in,select(0.,1.,k==12.||k==14.),n);
  let lamp=key_at(in.pos);
  let l=lamp.direction;
  let visibility=diffuse_shadow(in.pos,ng,5.8);
  let direct=frame.sun_color.rgb*lamp.gain*visibility;
  let sky=ambient(n);
  let facing=saturate(dot(n,v));
  let grazing=1.-facing;
  let clothLight=sky+direct*saturate(.28+.72*dot(n,l));
  let pale=k==13.||k==14.||k==15.;
  let shoe=k>=18.;
  let jeans=k==16.||k==17.;
  let height=-in.pos.y;
  let soft=normalize(vec3f(-.72,.61,.37));
  let edgeLight=saturate(dot(soft,n));
  let bounced=vec3f(.071,.063,.054)*edgeLight;
  var albedo=vec3f(.553,.553,.473);
  var fibres=.059*warp+.051*weft+.034*slub+.038*twill;
  var coverage=0xffffffffu;
  var transmission=vec3f(0.);
  if(k<=12.) {
    // Uneven interlocked cotton tows and fine raised lint. The diffuse
    // variation is centred around zero so distant views keep their dye.
    fibres+=.035*picks.x+.024*picks.y-.027*picks.x*picks.y
            +.087*nap+.093*twist+.049*slant;
    let needle=sqbell(line/(.368+.12*footprint.y));
    let eye=sqbell((abs(fract(threadRun)-.5)-.397)/.093);
    fibres+=turned*fade*(needle*(.185*lockstitch-.239*eye)
             -.111*sqbell(line/.89)+.075*sqbell((line+1.18)/.57));
    // Loose fibres catch the lamp sideways. This broad sheen uses the
    // yarn tangent and stays soft when the material is seen edge-on.
    let h=(v+l)*inverseSqrt(max(1.e-8,dot(v+l,v+l)));
    let nh=saturate(dot(n,h));
    let fuzz=pow(max(.0001,1.-nh*nh),1.22);
    let acrossPile=1.-abs(dot(grainU,h));
    let sheen=(.045+.038*acrossPile)*fuzz+.035*grazing*grazing;
    transmission+=vec3f(.979,.968,.827)*sheen*(sky+.68*direct)*(.96+.32*nap+.17*slub);
  }
  if(k==10. || k==11.) {
    albedo=z_sprigs(uv,albedo,pixel,false);
    let gathers=(1.-smoothstep(395.,408.,uv.y))*smoothstep(251.,267.,uv.y);
    let a=uv.x+.52*sin(uv.y*.37)+.91*slub+.71*cos(uv.y*.084);
    let raised=sqbell((fract(a*.171)-.44)*5.4);
    let valley=sqbell((fract(a*.171)-.69)*5.6);
    fibres+=gathers*(.028*raised-.04*valley)*(1.-smoothstep(1.,2.9,pixel));
    let dye=dye_field(uv*.052)+.54*dye_field(uv*vec2f(.08,.027));
    albedo*=1.+.057*dye;
    // A narrow doubled edge on the free frill casts a small occlusion
    // under the stitch. The light on its underside is warm from the skin.
    if(k==11.) {
      let rim=sqbell((uv.y-1.21)/.85);
      fibres+=.055*rim-.073*sqbell((uv.y-2.29)/.59);
      transmission+=vec3f(.043,.035,.029)*saturate(.64-.7*dot(n,l));
    }
  }
  if(k==12.||k==14.) {
    let cord=k==12.&&!shoulderTape&&uv.y>15.5;
    let sew=select(1.12,2.35,height<230.);
    let sewn=sqbell((uv.y-sew)/.42)+sqbell((uv.y-5.05)/.4);
    fibres+=.049*twill-.103*select(sewn,0.,shoulderTape)*(1.-smoothstep(.72,2.6,pixel));
    if(shoulderTape) {
      let rib=sqbell((sewDist-4.11)/.72);
      fibres+=.046*rib-.071*sqbell(sewDist/.977)+.038*weft;
    }
    albedo=select(vec3f(.553,.554,.479),vec3f(.817,.788,.722),k==14.);
    if(cord) {
      albedo=vec3f(.636,.642,.548);
      fibres+=.053*sin(3.4*uv.x+1.9*uv.y)*fine;
    }
    if(k==14.) {
      // The narrow facing covers three samples through its whole width.
      // Never toggle individual samples across fine stitches.
      fibres+=.034*mesh;
      coverage=7u;
    }
  }
  if(k==13.) {
    let theta=uv.x/270.;
    let joinHeight=940.+6.*sin(2.*theta)+3.*cos(7.*theta)-3.75*sin(theta);
    let lower=smoothstep(-5.,33.,height-joinHeight);
    // One open denim sample throughout. Local path length is encoded
    // by the occlusion of the actual gathered cloth in zdress.tulle.
    // A broad compressed roll is milkier than the spread-out net.
    coverage=7u;
    let layers=smoothstep(.015,.237,.983-in.ao);
    let bias=dye_field(uv*vec2f(.047,.009))+.35*dye_field(uv*.019);
    let optical=(.259+.174*lower+1.16*layers+.129*bias)
                  /max(.39,.46+.54*facing);
    let veil=1.-exp(-optical);
    // Soft scattering over the two leg sections also supplies the
    // low-frequency colour under the single-sample phone surface.
    let ray=normalize(v.xz+vec2f(.0001,.0001));
    let across=vec2f(ray.y,-ray.x);
    let leg=mix(65.,89.,smoothstep(802.,1080.,height));
    let center=in.pos.xz+vec2f(0.,61.);
    let pair=vec2f(dot(center+vec2f(leg,0.),across),dot(center-vec2f(leg,0.),across));
    let radius=length(vec2f(leg-2.,leg*.68+41.)*across);
    let chords=1.-smoothstep(vec2f(.65),vec2f(1.35),abs(pair/radius));
    let body=max(chords.x,chords.y)*smoothstep(.1,.8,length(v.xz));
    let background=mix(vec3f(.747,.68,.605),vec3f(.328,.373,.412),body);
    let voile=mix(background,vec3f(.873,.841,.772),veil);
    let netColor=z_sprigs(uv,voile,pixel,true);
    albedo=mix(voile,netColor,.65);
    let through=ambient(-n)+lamp.gain*frame.sun_color.rgb*saturate(.28-.72*dot(n,l));
    transmission=vec3f(.97,.925,.837)*through*(.067+.123*veil);
    fibres=.106*mesh+.031*slub+.024*twill+.049*dye_field(uv*vec2f(.23,.017));
    fibres+=.064*nap+.051*twist+.037*mesh*layers;
  }
  if(k==15.) {
    let picot=vec2f((fract(uv.x/27.193+.5)-.5)*27.193,uv.y-8.6);
    let oval=length(picot*vec2f(.71,1.));
    let rosette=z_petals(picot,4.91,.21+.27*min(pixel,2.));
    let edging=sqbell((oval-6.38)/.87);
    let hem=sqbell((uv.y-16.7-2.52*cos(uv.x*.23106))/1.41);
    albedo=vec3f(.833,.808,.763);
    // The scallops are geometry. Filter the embroidered eyelets as a
    // fine low-density weave, retaining a continuous edge at full length.
    let detail=1.-smoothstep(.67,2.37,pixel);
    let ring=sqbell((oval-5.11)/.61);
    fibres=.101*mesh+.096*hem+detail*(.121*edging+.123*rosette.x-.205*rosette.y-.172*ring);
    coverage=3u;
  }
  if(jeans) {
    let faded=dye_field(uv*.028);
    let grain=dye_field(uv*vec2f(.99,.107));
    let wash=dye_field(uv*vec2f(.052,.017));
    let seamWear=sqbell((uv.x-115.-7.*sin(uv.y*.009))/13.);
    let cuff=smoothstep(1446.,1565.,height);
    albedo=vec3f(.278,.352,.421)*(1.+.117*faded+.079*grain+.123*wash-.065*cuff);
    let fading=.036*sin(uv.x*.088+slub*.35+uv.y*.003)+.049*dye_field(uv*vec2f(.28,.023));
    fibres+=.231*twill+.092*warp+fading+.084*seamWear;
    if(k==17.) {
      let x=abs(uv.x);
      let channel=sqbell((x-5.02)/1.32);
      let cord=sqbell((x-4.91)/.74)*stitch;
      let wear=.117*dye_field(vec2f(.34*uv.x,.174*uv.y));
      albedo*=.958-.361*channel+.217*sqbell((x-2.68)/1.49)+wear;
      albedo=mix(albedo,vec3f(.645,.523,.372),.54*cord);
    }
    // Denim receives light filtered by the skirt even when its shadow
    // map reads fully blocked at the edge of the embroidery.
    let under=1.-smoothstep(1175.,1240.,height);
    transmission=vec3f(.102,.111,.128)*under*(1.-.49*visibility);
  }
  if(shoe) {
    let hide=dye_field(uv*.69);
    let dye=dye_field(uv*.066);
    albedo=select(vec3f(.113,.054,.032),vec3f(.026,.015,.011),k==19.);
    let tip=smoothstep(21.,102.,in.pos.z);
    albedo*=.85+.18*tip+.184*dye;
    fibres=.137*hide+.068*slub+.212*sqbell((uv.y-1575.5)/1.22);
    if(k==18.) {
      let r=reflect(-v,n);
      let card=sqbell((r.y-.58)/.31)*sqbell((r.x+.21)/.63);
      let rim=sqbell((r.y-.13)/.15)*sqbell((r.x-.62)/.26);
      transmission=vec3f(1.,.864,.717)*(.061*card+.043*rim)*tip;
    }
  }
  var light=mix(cottonLight,clothLight,select(select(.831,.91,pale),1.,shoe));
  // Average the irradiance over a larger width of cloth. The rounded
  // section carries the key's direction, but fine elastic ridges and
  // folds in the veil do not each cast a sharp alternating light band.
  if(pale || k==10. || k==11. || k==12.) {
    let broad=normalize(vec3f(in.pos.x*.62,select(7.,21.,pale),in.pos.z+61.));
    let horizon=saturate(.32+.68*dot(broad,l));
    let scatter=mix(visibility,1.,select(.36,.71,pale));
    let fill=ambient(broad)+frame.sun_color.rgb*lamp.gain*scatter*horizon;
    let gatheredWeight=select(.473,.298,k==11.||shoulderTape);
    let weight=select(mix(gatheredWeight,.29,smoothstep(391.,423.,height)),.658,pale);
    light=mix(light,fill,weight);
    if(!pale) {
      // The light cotton picks up diffuse return from the room. Integrate
      // the wide frontal source over the whole panel, then keep shorter
      // fold shadows local. Keep the double-thickness tape less luminous.
      let panel=normalize(vec3f(in.pos.x*.255,15.,in.pos.z+61.));
      let diffusePanel=ambient(panel)+frame.sun_color.rgb*lamp.gain
                     *saturate(.43+.57*dot(panel,l))*(.82+.18*visibility);
      let ruffle=k==11.||shoulderTape;
      light=mix(light,diffusePanel,select(.406,.212,ruffle));
      let shoulder=max(vec3f(0.),light-.79);
      light-=shoulder*shoulder/(.96+shoulder);
      albedo*=select(1.,.916,ruffle);
    }
    if(pale) {
      // Long fibre paths in the folds reduce contrast on transmitted light.
      // A soft shoulder keeps the warm threads distinct under the key.
      let excess=max(light-.82,vec3f(0.));
      light=.218+.817*(light-excess+excess/(1.+2.6*excess));
    }
  }
  let wrap=select(.024,.026,pale)*saturate(.48-.52*dot(n,l));
  let haze=select(.043,.011,shoe||pale)*grazing*grazing;
  let rough=select(.72,select(.321,.64,k==19.),shoe);
  let gloss=ggx(n,v,l,rough,vec3f(.036))*direct;
  let reflection=ambient_specular(reflect(-v,n),rough)*env_brdf(max(.25,facing),rough,vec3f(.036));
  let spec=(gloss+reflection)*select(select(.097,.018,pale),.91,shoe);
  let diffuse=albedo*(light+wrap+haze+bounced*select(1.,.30,pale))*(1.+fibres+.054*fine*slub);
  let ao=mix(clamp(in.ao,.29,1.02),.966,select(select(0.,.148,k<=12.),.841,pale));
  return DressOut(vec4f((diffuse+transmission)*ao+spec*ao*ao,1.),vec4f(0.),coverage);
}
