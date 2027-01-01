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
  let nail = arm && uv.x>190.;
  let collar = kind==1. && uv.x<224. && uv.y<61.;
  let cuff = uv.x>1100.;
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
  let pitch = select(7.2,9.6,kind==9.);
  let pattern = uv.x/pitch+.011*dye;
  let stripe = ink(pattern,.168);
  let linen = mix(vec3f(.806,.791,.76),vec3f(.070,.071,.086),stripe);
  var base = select(vec3f(.074,.067,.073),linen,panel);
  base = select(base,vec3f(.0134,.0127,.0145),trouser);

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
  if(kind==8.){
    let edgeRoll=smoothstep(.04,.8,uv.x)*(1.-smoothstep(9.6,12.,uv.x));
    base*=.95+.082*edgeRoll+.087*perf*fibreRow;
  }
  if(kind==9.){
    let overlap=abs(uv.x-3.);
    base*=1.-.31*exp(-.12*overlap*overlap);
  }
  let dyePool = dye_field(uv*vec2f(.012,.019));
  base *= 1.+.033*dye+.042*dyePool+weave;
  var rough = select(.724,.85,trouser)+.044*dye+.017*weft;
  // Creases compress the mill scale across the seam.
  let twill=ink((uv.x+.21*uv.y)/.86,.19);
  if (trouser) {
    base*=1.+.136*dye+.082*(twill-.19);
    rough+=.025*(twill-.19);
  }
  var slope = vec2f(.078*diagonal+.104*yarn,.067*weft+.12*fibre);
  var f0 = .012;
  if (hide) {
    base = select(vec3f(.014,.013,.0146),vec3f(.0105,.0097,.0114),kind==6.);
    base = select(base,vec3f(.012,.011,.012),sole)*(1.+.09*dye+.11*fibre);
    rough = select(select(.415,.51,kind==6.),.79,sole)+.053*dye;
    slope = vec2f(yarn,fibre)*.112;
    f0 = select(.034,.019,sole);
  }
  if (arm) {
    // Same lower-neck pigment, with a slightly clearer nail plate.
    base = select(vec3f(.536,.308,.239),vec3f(.61,.372,.32),nail);
    base *= 1.+.048*dye+.034*fibre;
    rough = select(.623,.385,nail);
    slope = vec2f(yarn,fibre)*.051;
    f0 = .028;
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
  let lamp = key_at(in.pos);
  let l = lamp.direction;
  let nl = dot(n,l);
  let nv = saturate(dot(n,v));
  let direct = frame.sun_color.rgb*lamp.gain*sun_shadow(in.pos,ng);
  let sky = ambient(n);
  let ao = clamp(in.ao,.03,1.16);
  let grazing = pow(1.-saturate(dot(ng,v)),3.5);
  let pile = select(.024,.005,trouser);
  let rim = select(pile,0.,arm || hide)*grazing;
  let wrap = select(.154,.044,arm || hide);
  let diffuse = base*(sky+direct*saturate(wrap+(1.-wrap)*nl))
              + rim*(sky+direct*saturate(nl+.44));
  let r = reflect(-v,n);
  let env = ambient_specular(r,rough)*env_brdf(max(.28,nv),rough,vec3f(f0));
  let gloss = ggx(n,v,l,rough,vec3f(f0));
  let spec = (direct*gloss+env)*select(.45,1.,arm || hide);
  let through = select(vec3f(0.),direct*vec3f(.038,.013,.006)*saturate(-nl),arm);
  // Soft return from the unlit side of the studio and grazing fabric pile.
  let bounce=pow(saturate(dot(n,normalize(vec3f(-.86,.27,-.51)))),2.);
  let edge=max(0.,dot(n,normalize(vec3f(.66,.30,-.66))));
  let returnLight=base*(.175*bounce+.16*edge);
  let nap=select(0.,.0046+.011*edge+.008*bounce,trouser)*(.21+.79*grazing);
  // A large lateral softbox. The half-angle term describes the
  // sheen of brushed yarns between the clamped grazing directions.
  let softbox=normalize(vec3f(-1.,.66,.16));
  let area = saturate(.06+.94*dot(n,softbox));
  let halfDir=normalize(softbox+v);
  let sin2=1.-pow(max(0.,dot(n,halfDir)),2.);
  let clothReturn=select(select(.018,.004,trouser),0.,arm || hide || panel);
  let sheen=clothReturn*area*pow(clamp(sin2,.0,1.),1.18);
  let fill=base*vec3f(.33,.32,.34)*area;
  let response=select(select(.98,.91,trouser),1.,arm || hide || panel);
  let softness=select(select(.115,.55,kind==8.),.073,trouser);
  let occlusion=mix(ao,1.,softness);
  let radiance = response*(diffuse+through+returnLight+nap*.45+fill+sheen)*occlusion+spec*occlusion*occlusion;
  return SceneOut(vec4f(radiance,1.),vec4f(0.));
}
@fragment fn fs_shirt(in: Cloth) -> SceneOut { return cotton(in); }
@fragment fn fs_leather(in: Cloth) -> SceneOut { return cotton(in); }
@fragment fn fs_metal(in: Cloth) -> SceneOut {
  let v = normalize(frame.camera.xyz - in.pos);
  let n = normalize(in.normal);
  let lamp = key_at(in.pos);
  let r = reflect(-v,n);
  let glint = pow(saturate(dot(r,lamp.direction)),52.);
  let strip = pow(saturate(dot(r,normalize(vec3f(.9,.3,.55)))),22.);
  let key = glint * lamp.gain * sun_shadow(in.pos,n);
  let col = mix(vec3f(.056,.058,.063),vec3f(.49,.51,.544),smoothstep(-.14,.55,r.y));
  return SceneOut(vec4f((col+key*frame.sun_color.rgb*3.3+.64*strip)*in.ao,1.),vec4f(0.));
}
