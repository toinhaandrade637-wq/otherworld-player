// Empty observation train. Metres. +Z faces the platform, X runs along the train.
function coach08(stage,selected,people){
 const Z=-5.35,X=4.21;
 const silver=satin08(),rubber=paint('#282522',.66),chrome=matOf('chrome'),
       hull=paint('#e3e4e4',.268,.39),liner=paint('#e7e4df',.398,.124),
       seal=paint('#433d36',.313,.515),bronze=paint('#bca78c',.284,.823),
       glow=matOf('glow'), glass=matOf('glass');
 const {sin,cos,abs}=Math, mix=(a,b,v)=>a+(b-a)*v;
 const smooth=t=>(t=clamp(t,0,1),t*t*(3-2*t));
 const spow=(x,a)=>Math.sign(x)*Math.pow(abs(x),a);
 // Tube density follows the actual visible cross-section, not the path length.
 // Preserve non-uniform samples round tight seams instead of redistributing by arc length.
 function line(N,f,r,m,p=world){
  if(N===1)return rod(f(0),f(1),r,m,p);
  const path=new THREE.CatmullRomCurve3(Array.from({length:N+1},(_,i)=>v3(...f(i/N))));
  path.getPointAt=path.getPoint;
  path.getTangentAt=path.getTangent;
  const n=r<.008?4:r<.024?6:8;
  return mesh(new THREE.TubeGeometry(path,N,r,n),m,0,0,0,p)
 }
 // Continuous meridian, including the belly and the shoulder over the windscreen.
 // The same profile locates gaskets, framing and door skins; no straight window overlays.
 const profile=new THREE.SplineCurve([
  [.001,-.742],[.73,-.711],[1.39,-.594],[1.79,-.316],[1.94,-.039],[1.993,.289],
  [2.032,.592],[2.051,.897],[2.055,1.241],[2.016,1.611],[1.929,1.966],[1.827,2.204],
  [1.68,2.413],[1.394,2.632],[.932,2.804],[.44,2.865],[.001,2.875]
 ].map(a=>new THREE.Vector2(...a)));
 const at=k=>profile.getPoint(k/16);
 function contour(k,s,x,d=0){const a=at(k);return [x,a.y,Z+s*(a.x+d)]}
 function end(k,s,v,d=0){
  const a=at(k),r=a.x+d;
  return [s*(X+1.268*r*sin(PI*v)),a.y,Z+r*cos(PI*v)]
 }
 function run(k,r,m,start=1.003,d=.006){
  for(const s of [-1,1]){
   if(start>=0)line(1,u=>contour(k,1,s*mix(start,X,u),d),r,m);
   line(28,u=>end(k,s,u,d),r,m)
  }
  line(1,u=>contour(k,-1,(2*u-1)*X,d),r,m)
 }
 function shell(a,b,m){
  const n=Math.ceil((b-a)*3);
  for(let s of [-1,1]){
   surface08(36,n,(u,v)=>end(mix(a,b,v),s,u),m);
   if(a>=12||b<=4)surface08(1,n,(u,v)=>contour(mix(a,b,v),s,mix(-X,X,u)),m);
   else{
    let gap=v=>s===1?1+((a<6||a>=11)?0:.18*(1-sin(PI*v))**10):0;
    for(const j of [-1,1])
     surface08(2,n,(u,v)=>contour(mix(a,b,v),s,j*mix(gap(v),X,u)),m)
   }
  }
 }
 // Pressed skin, windscreen gasket and a recessed belt below the glazing.
 for(const k of [5.667,5.73,11.342,12.43])run(k,.0075,k===5.73?'chrome':seal,1.003,.015);
 for(const sign of [-1,1]){
  for(const k of [5.26,11.61])for(let i=0;i<8;i++){
   const a=contour(k,1,sign*(1.163+i*.394),.01);
   oval(...a,.012,.012,.009,silver)
  }
  line(28,t=>end(11.093,sign,t,.026),.015,chrome);
 }
 shell(0,4,hull);shell(4,6,hull);shell(6,11,glass);shell(11,12,hull);shell(12,16,hull);
 for(const [k,r,m] of [[3,.015,seal],[3.085,.034,silver],[5.86,.026,chrome],[5.98,.015,rubber],
     [6.045,.012,bronze],[10.964,.016,rubber],[11.042,.027,chrome],[11.158,.008,seal],[12.21,.018,silver],[14.85,.007,silver]])run(k,r,m,k<4||k>12?0:1);
 // Cap each windscreen with a slim continuous handrail and structural glazing bars.
 for(let s of [-1,1]){
  for(let a of [.178,.822]){
   line(14,u=>end(5.96+5.12*u,s,a,-.015),.037,silver);
   line(14,u=>end(5.96+5.12*u,s,a,-.049),.016,seal)
  }
  for(let j of [-1,1]){
   const from=j===1?1:0;
   for(const x of [2.65,X]){
    line(14,u=>contour(5.92+5.18*u,j,s*x,-.023),.036,silver);
    line(14,u=>contour(5.94+5.16*u,j,s*x,-.062),.012,rubber)
   }
   surface08(1,6,(u,v)=>contour(4+v*2,j,mix(from,X,u)*s,-.084),liner);
   line(1,u=>contour(6,j,mix(from,X,u)*s,-.067),.059,liner);
   line(1,u=>contour(6.13,j,mix(from,X,u)*s,-.086),.011,bronze);
  }
  // Rounded glazing corners leave a solid jamb for the plug doors.
  const dx=v=>1+.18*(1-sin(PI*v))**10;
  surface08(1,27,(u,v)=>contour(6+5*v,1,s*mix(1,dx(v),u)),hull);
  line(27,u=>contour(6+5*u,1,s*dx(u)),.021,silver);
  line(15,u=>contour(4+8*u,1,s*.996,-.032),.056,liner);
  line(15,u=>contour(4+8*u,1,s*.984,.014),.031,seal);
  // First displace the leaf outward, then slide it behind the jamb.
  const leaf=group();
  const skin=(x,k,d=0)=>contour(k,1,s*(x*.957+.009),.019+d);
  for(const [l,h,m] of [[4.11,5,hull],[5,11.31,glass],[11.31,11.89,hull]])
   surface08(1,Math.ceil((h-l)*3),(u,v)=>skin(u,mix(l,h,v)),m,leaf);
  for(let x of [0,1]){
   line(17,u=>skin(x,4.11+7.78*u),.032,chrome,leaf);
   line(17,u=>skin(x,4.11+7.78*u,-.023),.022,rubber,leaf)
  }
  for(let k of [4.13,5,11.3,11.88])line(1,u=>skin(u,k),.021,bronze,leaf);
  line(7,u=>skin(.115,7+1.36*u,-.066),.014,silver,leaf);
  for(let k of [7,8.36])rod(skin(.115,k,-.066),skin(.115,k),.013,silver,leaf);
  motion(t=>{
   leaf.position.x=s*1.041*(stage?1:smooth((t-.11)/.87));
   leaf.position.z=stage ? .096 : .096*smooth(t/.14)
  },leaf);
  block(s*5.98,-3.31,10.10,.26);
  block(s*8.43,-5.41,5,4.25);
 }
 // Insulated roof liner and a recessed perimeter light run.
 for(let s of [-1,1]){
  surface08(1,23,(u,v)=>{
    const a=at(11+v*5);return [(u-.5)*8.42,a.y-.142*v**.23,Z+s*(a.x-.096*(1-v))]
  },liner);
  line(1,u=>[mix(-X,X,u),2.177,Z+s*1.768],.048,liner);
  line(1,u=>[mix(-X,X,u),2.155,Z+s*1.763],.014,silver);
  line(1,u=>[mix(-X,X,u),2.305,Z+s*1.511],.017,glow);
  for(let x of [-3.14,0,3.136]){
   line(16,u=>{let a=at(11+u*5);return [x,a.y-.142*u**.23,Z+s*(a.x-.096*(1-u))]},.004,silver)
  }
 }
 box(0,2.671,Z,7.84,.071,1.949,liner,.033);
 box(0,2.649,Z,7.724,.05,1.825,bronze,.023);
 box(0,2.63,Z,7.645,.042,1.782,hull,.019);
 for(let s of [-1,1]){
  box(0,2.616,Z+s*.899,7.49,.022,.027,glow,.009);
  box(s*3.819,2.616,Z,.026,.022,1.662,glow,.009);
  for(let j of [-1,1])line(7,t=>[s*(3.75+.069*sin(t*PI/2)),2.616,Z+j*(.83+.069*cos(t*PI/2))],.013,glow)
 }
 // Cab and adjoining saloon share the same continuous train shell.
 const floor=matOf('concrete').clone();floor.color.set('#e7ddcb');floor.normalScale.setScalar(.088);floor.roughness=.58;floor.metalness=.067;
 // Honed limestone carries only a fraction of the original dark aggregate albedo.
 // Keep its normal and roughness response without turning the deck into charcoal.
 if(renderer.cpu)floor.map=null;
 else floor.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',
   '#include <map_fragment>\n diffuseColor.rgb=mix(diffuse,diffuseColor.rgb,.255);')
 };
 box(0,-.063,Z,X*2,.114,3.871,floor);
 for(let k of [-1,1])box(0,.0008,Z+k*.689,8.419,.003,.013,silver);
 for(let s of [-1,1]){
  surface08(40,1,(u,v)=>[s*(X+2.31*sin(u*PI)*v),-.001,Z+1.923*cos(u*PI)*v],floor);
  for(let i=0;i<3;i++)box(s*(.7+i*1.4),-.004,Z,1.396,.008,3.859,floor);
  const x=s<0?-4.812:3.283;
  const rim=(u,d=0)=>{
   const a=u*PI*2;return [x+d,1.241+1.251*spow(sin(a),.581),Z+1.786*spow(cos(a),.581)]
  };
  line(50,u=>rim(u),.079,liner);
  line(50,u=>rim(u,-s*.05),.034,silver);
  line(50,u=>rim(u,-s*.071),.013,rubber);
  // Transparent partition, recessed metal runners and continuous central split.
  surface08(52,1,(u,v)=>{let p=rim(u);return [x,mix(1.241,p[1],v),mix(Z,p[2],v)]},glass);
  for(let k of [-1,1]){
   box(x,1.218,Z+k*.014,.043,2.448,.022,silver,.01);
   box(x,1.179,Z+k*.81,.042,2.308,.041,bronze,.015);
   box(x-s*.076,1.056,Z+k*.102,.029,.35,.029,chrome,.014);
   for(let y of [.898,1.214])box(x-s*.029,y,Z+k*.102,.094,.022,.026,silver,.009)
  }
  surface08(1,13,(u,v)=>[x,2.259+v*.332,Z+(u-.5)*3.2*(1-.27*v)],liner);
  box(x,.008,Z,.066,.016,1.647,'steel');
  box(x,1.165,Z,.059,.018,3.567,silver);
  block(x,Z,.168,3.911);
  if(s===1)block(4.288,Z,1.94,3.911);
 }
 // Vacant driver's console. No passenger chairs in the cab.
 box(-5.67,.468,Z,.556,.936,1.952,liner,.22);
 box(-5.67,.96,Z,.66,.094,2.067,bronze,.04);
 for(let i=-1;i<=1;i++){
   box(-5.782,1.104,Z+i*.595,.079,.252,.566,seal,.03).rotation.z=.44;
   box(-5.738,1.123,Z+i*.595,.012,.214,.523,'black',.004).rotation.z=.44;
   for(let j=-2;j<=2;j++)box(-5.434,1.02,Z+i*.595+j*.091,.05,.021,.064,j?'steel':glow,.009)
 }
 block(0,-7.25,13,.23);
 // Level anti-slip bridge to the platform. The metal runner doesn't enter the walking envelope.
 box(0,-.066,-3.2,1.95,.132,.73,'steel',.015);
 for(let i=-7;i<=7;i++)box(i*.127,.005,-3.17,.016,.008,.56,'rubber');
 for(let s of [-1,1]){
  box(s*5.97,.008,-2.79,10,.012,.14,'steel');box(s*5.97,.021,-2.76,10,.01,.029,glow);
  for(let i=0;i<35;i++){
   const x=s*(1.141+i*.277);box(x,.004,-2.573,.202,.009,.042,silver);
   for(let d of [-1,1])cyl(x+.07*d,.006,-2.687,.019,.013,'steel')
  }
 }
 // Filled cushions have a rounded seam shoulder, flattened contact patch and a pinched welt.
 function pad(x,y,z,w,h,d,m,p,curve=.56,detail=22){
  const f=(u,v)=>{
   const a=2*PI*u,b=(v-.5)*PI,s=spow(cos(b),curve),v1=spow(sin(b),curve);
   return [w*.5*s*spow(cos(a),curve),h*.5*v1,d*.5*s*spow(sin(a),curve)]
  };
  const seat=group(x,y,z,p);surface08(detail,12,f,m,seat);
  return seat
 }
 function binding(w,d,y,c,p){
  line(32,t=>[w*.5*spow(cos(t*2*PI),.56),y,d*.5*spow(sin(t*2*PI),.56)],.003,c,p)
 }
 const porcelain=upholstery08('#f1e4d0'),cognac=upholstery08('#ae461f'),deep=upholstery08('#9e421b');
 const creamLine=paint('#ccbda5',.5),umber=paint('#8a391d',.62),gold=paint('#d08b55',.61);
 // Fixed wraparound settee beyond the inter-car partition. Not part of the six individual seats.
 surface08(32,8,(u,v)=>{const a=(u-.5)*PI,r=1.42+.17*v;
  return [4.203+1.327*r*cos(a),.328+.557*v,Z+r*sin(a)]},porcelain);
 surface08(32,4,(u,v)=>{const a=(u-.5)*PI,r=1.613+.07*v;
  return [4.203+1.327*r*cos(a),.329+.57*v,Z+r*sin(a)]},liner);
 line(28,u=>[4.203+2.123*cos((u-.5)*PI),.878,Z+1.618*sin((u-.5)*PI)],.084,porcelain);
 for(let j=0;j<7;j++){
  const a=(j-3)*PI/7,c=group(4.203+1.491*cos(a),0,Z+1.125*sin(a));
  c.rotation.y=-PI*.5-a;
  pad(0,.25,0,.668,.337,.688,liner,c,.46,16);
  pad(0,.42,0,.672,.13,.717,porcelain,c,.48,16);
  pad(0,.663,-.297,.733,.439,.202,porcelain,c,.56,16).rotation.x=-.23;
  if(abs(j-3)===2)pad(0,.632,-.137,.41,.373,.137,cognac,c,.61,16).rotation.set(-.19,0,.21*(j-3))
 }
 cyl(4.39,.32,Z,.201,.614,liner,.102);
 cyl(4.39,.603,Z,.189,.096,liner,.346);
 cyl(4.39,.654,Z,.44,.042,liner,.458);
 cyl(4.39,.677,Z,.451,.007,silver);
 shade(4.39,Z,1.183,1.205,.006);
 // Each wrap is a swept, upholstered horseshoe. Its top rises continuously from the
 // arm fronts into the headrest. The plinth flares into a floor-mounted swivel plate.
 function armchair(x,z,s,i){
  const a=group(x,0,z),cream=(s===-1)===(i%2===0);
  const hide=cream?porcelain:cognac,welt=cream?creamLine:umber,thread=cream?creamLine:gold;
  a.rotation.y=s<0?0:PI;
  layout.coachSeats.push({x,z});
  block(x,z,.869,.899);
  shade(0,0,1.38,1.42,.006,a);
  for(const [y,r,t,h,m] of [[.011,.319,.322,.021,rubber],[.028,.325,.327,.013,chrome],[.054,.32,.307,.04,bronze],[.11,.297,.314,.077,hide]]){
   const b=cyl(0,y,0,r,h,m,t,a);b.scale.z=1.07
  }
  pad(0,.224,0,.726,.306,.778,hide,a,.54);
  const side=(u,v)=>{
   const q=2*u-1,k=abs(q),front=smooth((k-.9)/.1);
   const angle=k*2.39,back=smooth((.722-k)/.424);
   // The tip rolls down in both directions to finish on the front of the base.
   const width=.369*spow(sin(angle),.654),depth=-.37*spow(cos(angle),.898);
   const nx=Math.sign(q)*Math.min(1,sin(angle)*1.17),nz=-Math.max(0,cos(angle));
   const yTop=.607+.469*back-.087*front;
   const h=.5+.5*spow(sin((v-.25)*2*PI),.379),y=mix(.095+.059*k,yTop,h);
   const roll=spow(cos((v-.25)*2*PI),.626);
   const dr=(.061-.011*k)*roll-.094*(1-h)**3+front*roll*.018;
   return [Math.sign(q)*width+dr*nx,y,depth+dr*nz-.045*h*back+front*roll*.067]
  };
  surface08(52,24,side,hide,a);
  for(const t of [0,1]){
   const end=side(t,.25);
   surface08(16,1,(u,v)=>side(t,u).map((n,c)=>mix(n,end[c],v)),hide,a)
  }
  line(40,u=>side(u,.423),.0034,welt,a);
  line(40,u=>side(u,.44),.0016,thread,a);
  const base=pad(0,.383,.057,.664,.16,.73,hide,a,.49,28);
  binding(.661,.723,.029,welt,base);
  const back=pad(0,.734,-.285,.645,.608,.199,hide,a,.518,26);
  back.rotation.x=-.245;
  line(14,u=>[(u-.5)*.549,.116,.098-.024*(u*2-1)**4],.004,welt,back);
  line(14,u=>[(u-.5)*.537,.126,.098-.024*(u*2-1)**4],.0018,thread,back);
  // Hinged rests rise in sequence on arrival. The padded wings remain stationary.
  for(const j of [-1,1]){
   const pivot=group(.358*j,.637,-.199,a);
   cyl(0,0,0,.051,.087,bronze,.051,pivot).rotation.z=PI/2;
   cyl(.045*j,0,0,.031,.011,silver,.031,pivot).rotation.z=PI/2;
   box(0,-.013,.175,.063,.024,.393,bronze,.017,pivot);
   pad(0,.014,.173,.097,.058,.428,hide,pivot,.49,16);
   motion(t=>{
    const step=stage?1:smooth((t-.055-i*.152)/.532);
    pivot.rotation.x=-1.559*step
   },pivot)
  }
 }
 layout.coachSeats=[];layout.benchSeats=[];
 // Three opposing pairs. The central pair of doors is never screened by an armchair.
 for(const s of [-1,1])[-2.93,-1.49,1.68].forEach((x,i)=>armchair(x,Z+s*1.12,s,i));
 // A platform bench uses one continuous folded base and three separate hide pads.
 // Centre pad is level at y=.450, including the keyring resting at z=-.490.
 for(const s of [-1,1]){
  const x=3.4*s,a=group(x,0,-.59);
  block(x,-.59,2.32,.81);
  box(0,.026,0,2.237,.052,.639,chrome,.024,a);
  box(0,.06,0,2.156,.026,.565,seal,.012,a);
  box(0,.315,-.017,2.11,.046,.453,silver,.019,a);
  shade(0,0,3.164,1.361,.006,a);
  for(const j of [-1,1]){
   const profile=(t,u,off=0)=>[j*(1.071-.235*sin(PI*t*.79)+off),.049+.286*t,(u-.5)*(.589-.205*sin(PI*t))];
   for(let d of [0,-.065])surface08(16,1,(t,u)=>profile(t,u,d),silver,a);
   for(let k of [0,1])surface08(16,1,(t,u)=>profile(t,k,-.065*u),chrome,a);
  }
  for(let i=-1;i<=1;i++){
   layout.benchSeats.push({x:x+.76*i,z:-.59});
   const c=group(.76*i,0,0,a);
   // Bolstered corners and thin turned edge on the pan. Keep the centre flat.
   const sculpt=(u,v,d=0)=>{
    const t=2*u-1,w=abs(t),rear=smooth((v-.57)/.32);
    const h=.45+.088*w**3+.016*w**5*sin(PI*v)-.024*(1-smooth(v/.135));
    return [t*(.352-.031*v),h+.475*rear-d*(1-.81*rear),.355-.71*v+.093*rear+w**3*.104*rear-.82*d*rear]
   };
   const layer=[0,.088,.109];
   surface08(16,24,sculpt,deep,c);
   surface08(14,20,(u,v)=>sculpt(u,v,.109),silver,c);
   for(let k of [0,1])for(let side of [0,1]){
    const p=(t,d)=>side?sculpt(t,k,d):sculpt(k,t,d);
    for(let l=0;l<2;l++)surface08(19,2,(t,u)=>p(t,mix(layer[l],layer[l+1],u)),l?chrome:deep,c);
    line(16,t=>p(t,.012),.004,umber,c);
    line(16,t=>p(t,.021),.002,gold,c)
   }
   box(0,.33,0,.48,.046,.391,silver,.02,c)
  }
 }
}
