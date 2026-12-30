// Teaching bay. Metres. The desk, chair and lectern surfaces are the prop datums.
function studio08(day,seats,white,alloy,pale,pearl,seal,edge,porous,wallFalloff,rounded){
 const start=-5.23,end=4.36,L=end-start,mid=(start+end)/2;
 const chalk=paint('#faf9f6',.665,.019),ceramic=matOf('concrete').clone();
 chalk.envMapIntensity=1.45;chalk.userData.finish='lime';
 ceramic.color.set(day?'#dddcd8':'#ebebe8');ceramic.normalScale.setScalar(.103);ceramic.map=limestone08();
 ceramic.roughness=.375;ceramic.metalness=.018;ceramic.userData.finish='enamel';
 // A less reflective, finely honed underside contrasts with the worktop.
 const legCoat=ceramic.clone();legCoat.color.set(day?'#ceccc6':'#dedfdf');
 legCoat.roughness=.456;legCoat.normalScale.setScalar(.115);
 const seatCoat=paint(day?'#dad8d2':'#e3e4e6',.325,.017);seatCoat.userData.finish='enamel';
 if(day){seatCoat.roughness=.287;seatCoat.envMapIntensity=1.485}
 const satin=paint('#cecaca',.286,.859),enamel=paint('#e7e8eb',.411,.208);
 const collar=paint('#e7e6e3',.226,.804);collar.envMapIntensity=1.82;
 const groove=paint('#7d7877',.629,.18);
 const diffuser=new THREE.MeshBasicMaterial({color:new THREE.Color(1.94,1.865,1.66)});
 const stile=paint('#e5e4e0',.306,.438);
 function rim(x,y,z,w,d,radius,thick,finish,parent=world){
  const line=new THREE.Shape();rounded(line,x,z,w,d,radius);
  const curve=new THREE.CurvePath();
  // Keep the four tangents straight along the long panels and foot plates.
  const points=line.getPoints(14).map(v=>v3(v.x,y,v.y));
  for(let i=1;i<points.length;i++)curve.add(new THREE.LineCurve3(points[i-1],points[i]));
  return mesh(new THREE.TubeGeometry(curve,d>1?224:96,thick,7,true),finish,0,0,0,parent)
 }
 function slab(parent,w,d,h,q,r,coat,bevel=.005){
  const geom=cached(geoCache,'slab-'+[w,d,q,r,bevel],()=>{
   const shape=new THREE.Shape();
   rounded(shape,0,0,w-2*bevel,d-2*bevel,r);
   return new THREE.ExtrudeGeometry(shape,{depth:q-2*bevel,bevelThickness:bevel,bevelSize:bevel,bevelSegments:3,curveSegments:8}).rotateX(-PI/2)
  });
  return mesh(geom,coat,0,h-q+bevel,0,parent)
 }
 // Suspended translucent light panels, separate frame, aluminium reveal and inner
 // diffuser. The two continuous returns stop short of the back gallery.
 // Cut negative coves into a single continuous acoustic ceiling. The central
 // spine and curved end returns meet without the old stacked box edges.
 const soffit=new THREE.Shape();
 rounded(soffit,0,0,10.582,L+.004,.062);
 for(const side of [-1,1]){
  const cove=new THREE.Path();
  rounded(cove,side*2.421,0,3.72,L-.409,1.128);
  soffit.holes.push(cove)
 }
 const crown=new THREE.ExtrudeGeometry(soffit,{depth:.133,bevelEnabled:true,
  bevelSize:.085,bevelThickness:.052,bevelSegments:9,curveSegments:16}).rotateX(-PI/2);
 mesh(crown,pearl,0,4.17,mid);
 box(0,4.481,mid,10.787,.172,L,chalk);
 const coveLight=new THREE.MeshBasicMaterial({color:new THREE.Color(1.91,1.721,1.38)});
 for(const sign of [-1,1]){
  // Cast underside bending back into the glazing reveal.
  surface08(28,2,(u,v)=>{
   const a=u*PI/2;
   return [sign*(4.567+.61*Math.sin(a)),3.76+.359*Math.cos(a),start+v*L]
  },chalk);
  const trim=group(2.421*sign,4.39,mid);
  slab(trim,3.692,L-.443,0,.029,1.113,chalk,.009);
  rim(0,-.034,0,3.573,L-.558,1.052,.012,coveLight,trim);
  for(let k=1;k<4;k++){
   const z=-L*.5+k*L/4;
   box(0,-.029,z,3.571,.002,.005,groove,0,trim);
   if(sign>0)box(-2.421,-.272,z,1.116,.002,.003,stile,0,trim)
  }
  for(let i=0;i<3;i++){
   const z=mid+.054+(i-1)*2.21;
   const g=group(2.356*sign,3.794,z);
   // Recessed track from 4.341 to 4.361 m. Cable ferrules meet the track
   // and the back of the diffuser, with no gap at either end.
   box(0,.557,0,.048,.020,.724,stile,.007,g);
   for(const s of [-1,1]){
    cyl(0,.3215,.327*s,.0038,.451,satin,.0038,g);
    cyl(0,.538,.327*s,.012,.018,edge,.019,g);
    cyl(0,.088,.327*s,.018,.020,edge,.011,g);
    cyl(0,.099,.327*s,.007,.005,seal,.007,g);
    box(0,.039,.519*s,.344,.004,.002,groove,.0007,g)
   }
   slab(g,.417,1.038,.078,.068,.029,stile,.009);
   slab(g,.392,1.007,.012,.019,.022,enamel,.004);
   slab(g,.343,.953,-.006,.004,.018,edge,.001);
   slab(g,.332,.942,-.01,.004,.016,diffuser,.001);
   for(const side of [-1,1]){
    box(.181*side,-.007,0,.004,.003,.938,satin,0,g);
    for(const s of [-1,1])cyl(.181*side,-.007,.479*s,.004,.002,groove,.004,g)
   }
  }
 }
 // Broad illumination is from the open sky and west glazing. Keep a cooler
 // falloff near the outer edge, and warm working light on the lectern.
 if(day){
  light(-4.48,2.682,-2.32,'#e8f2ff',8.35,8.86);
  light(-2.02,1.27,-2.65,'#ffefdb',2.56,7.27);
  light(3.69,2.64,-2.26,'#deeaff',4.72,8.373)
 }else{
  for(const sign of [-1,1])light(sign*2.37,3.353,.434,'#ffefd8',14.6,8.78);
  light(.3,3.175,-3.377,'#ffedd4',9.17,7.63)
 }
 const floor=matOf('concrete').clone();floor.map=limestone08();floor.normalScale.setScalar(.219);
 floor.roughness=.574;floor.metalness=.014;floor.color.set(day?0xcac9c6:0xd8d8d9);
 floor.userData.finish='limestone';
 box(0,-.188,mid,10.63,.317,L,pearl);
 for(let i=-3;i<=3;i++)for(let j=-3;j<=3;j++){
  const pitch=L/7;
  box(i*1.5,-.017,mid+j*pitch,1.498,.034,pitch-.002,floor,.002)
 }
 const far=layout.floorMirrorEnd||end;
 glazedFloor08(0,(far+start)*.5,10.27,far-start,day?.332:.303,end,13.74);
 for(const sign of [-1,1]){
  const glass=matOf('glass').clone();
  glass.opacity=sign<0?.021:.315;glass.color.set(sign<0?0xc5d4e1:0x829398);
  // Float glass and folded aluminium have different cross-sections. The full-
  // height rib carries a front cap, a thermal break and a recessed gasket.
  const curve=t=>sign*(5.25-.231*Math.pow(Math.abs(2*t-1),10));
  const pitch=L/6;
  // A single swept reveal turns from the outward-raked side window into the
  // curved soffit. The outer edge follows the glass, then the ceiling radius.
  const bow=t=>.181+.763*(1-t)**2.54+.812*t**7;
  const reveal=(u,v)=>{
   let xi,xo,yi,yo,depth;
   if(v<=.5){
    yi=6*v;yo=7.52*v;
    xi=3.84;xo=Math.abs(curve(yo/4.4))-.062;depth=bow(yo/4.4)
   }else if(v<.75){
    const a=PI*2*(v-.5),s=Math.sin(a),c=Math.cos(a);
    xi=2.77+1.07*c;xo=4.567+(Math.abs(curve(3.76/4.4))-4.629)*c;
    yi=3+1.097*s;yo=3.76+.359*s;
    depth=.103+(bow(3.76/4.4)-.103)*c*c
   }else{
    xi=2.77*4*(1-v);xo=4.567*4*(1-v);yi=4.097;yo=4.119;depth=.103
   }
   const a=PI*.5*u,k=Math.sin(a);
   return [sign*(xi+k*(xo-xi)),yi+k*(yo-yi),start+.0036+depth*(1-Math.cos(a))]
  };
  surface08(20,72,reveal,porous);
  surface08(1,36,(u,v)=>{
   const [x,y,z]=reveal(1,v*.5);
   return [x+.062*u*sign,y,z]
  },pearl);
  // The sill is the widest part of the return. Above the floor the curve
  // recedes monotonically until above head height. Bound each actual segment
  // at its outer end, stopping at the existing full-height glass collider.
  for(let i=0;i<20;i++){
   const [x]=reveal(i/20,0),[next,,z]=reveal((i+1)/20,0);
   const depth=z-start,width=Math.abs(next-x);
   if(depth>.10)block((x+next)/2,start+depth/2,width,depth,0,1.90)
  }
  block(sign*4.957,start+.472,.088,1.042,0,1.90);
  const fillet=Array.from({length:55},(_,j)=>reveal(1,j/72));
  path08(fillet,.041,pearl);
  path08(fillet.map(([x,y,z])=>[x+.009*sign,y,z+.034]),.012,satin);
  for(let i=0;i<=6;i++){
   const z=start+i*pitch;
   const rib=Array.from({length:28},(_,j)=>[curve(j/27),4.4*j/27,z]);
   if(i!==0){
    const section=[[-.052,-.027],[-.066,-.019],[-.066,.019],[-.052,.027],
     [-.009,.027],[.016,.017],[.016,-.017],[-.009,-.027],[-.052,-.027]];
    surface08(8,27,(u,v)=>{
     const [dx,dz]=section[Math.round(8*u)];
     return [curve(v)+sign*dx,4.4*v,z+dz]
    },stile);
    for(const s of [-1,1])path08(rib.map(([x,y,z])=>[x-.008*sign,y,z+s*.027]),.0063,seal);
    path08(rib.map(([x,y,z])=>[x-.063*sign,y,z+.016]),.0059,satin)
   }
   if(i<6)surface08(1,27,(s,t)=>[curve(t),4.4*t,z+pitch*s],glass);
  }
  box(sign*5.115,3.955,mid,.175,.231,L,pearl,.048);
  box(sign*5.135,3.823,mid,.119,.033,L,satin,.009);
  box(sign*5.174,3.799,mid,.045,.015,L,seal,.005);
  // Keep the shell and its seat-height return inside the same swept-disc block.
  block(sign*6.08,mid,2.26,L+.006);
  box(sign*5.089,.049,mid,.278,.098,L,pearl,.038);
  box(sign*4.977,.086,mid,.041,.013,L,alloy,.005);
  box(sign*4.959,.029,mid,.021,.046,L,edge,.007);
  box(sign*5.214,.086,mid,.138,.174,L,satin,.014);
  for(let i=0;i<6;i++)box(sign*5.151,.036,start+(i+.5)*pitch,.009,.013,pitch-.007,seal);
  if(sign>0){
   // Only the east bay has the covered outer gallery. Support columns and a
   // guardrail stay legible in the fast renderer when reflections are disabled.
   layout.postJoints=[];
   const sill=box(6.413,-.15,mid,2.442,.248,L,pale,.059);
   const soffit=box(6.413,4.423,mid,2.442,.332,L,chalk,.061);
   box(6.673,4.2545,mid,.057,.005,L-.343,seal).castShadow=false;
   box(6.673,4.234,mid,.048,.036,L-.343,'glow');
   for(let i=0;i<=6;i++){
    const z=start+pitch*i;
    // The end shoes land inboard of the slab's 61 mm bevel.
    const inset=i===0?.114:i===6?-.114:0;
    const post=box(7.489,2.103,z+inset,.073,4.253,.074,alloy,.015);
    const foot=box(7.489,-.02475,z+inset,.092,.0025,.096,seal);
    const shoe=box(7.489,4.24325,z+inset,.098,.0275,.102,alloy,.004);
    foot.castShadow=shoe.castShadow=false;
    layout.postJoints.push([sill,foot,post,shoe,soffit]);
    if(i<6){
     const gap=pitch-(i===0||i===5?.114:0),centre=z+inset+gap*.5;
     box(7.49,.597,centre,.022,1.152,gap-.074,'glass');
     box(7.49,1.195,centre,.058,.044,gap-.074,edge,.021);
     box(7.49,-.0025,centre,.052,.047,gap-.074,edge,.003).castShadow=false
    }
   }
  }
 }
 // Second true reflected view. Clip to the room side of the partition, so the
 // exterior gallery never shows up as a second room seen in transmission.
 if(!renderer.cpu&&renderer.extensions.has('EXT_color_buffer_float')){
  const glassX=5.232;
  const m=new THREE.ShaderMaterial({
   uniforms:{amount:{value:day?.59:.497}},
   vertexShader:`
    varying vec4 clip;varying vec2 pane;
    varying vec3 eyeRay;
    void main(){
     vec4 pos=modelMatrix*vec4(position,1.);
     pane=uv;eyeRay=pos.xyz-cameraPosition;
     clip=projectionMatrix*viewMatrix*pos;
     gl_Position=clip;
    }`,
   fragmentShader:`
    uniform sampler2D plate;
    uniform float amount,inset;uniform vec2 pixel;
    varying vec4 clip;varying vec2 pane;
    varying vec3 eyeRay;
    void main(){
     vec2 sampleUV=clip.xy/clip.w*vec2(-.5,.5)*inset+.5;
     // The return is a second surface behind the glass. A small symmetric
     // filter keeps reflected LED strips continuous as the camera moves.
     vec2 r=pixel*.71;
     vec3 reflected=texture2D(plate,sampleUV).rgb*.36;
     reflected+=(texture2D(plate,sampleUV+r).rgb+texture2D(plate,sampleUV-r).rgb
      +texture2D(plate,sampleUV+vec2(r.x,-r.y)).rgb+texture2D(plate,sampleUV+vec2(-r.x,r.y)).rgb)*.16;
     vec2 edge=min(pane,1.-pane);
     float mask=smoothstep(0.,.008,edge.x)*smoothstep(0.,.033,edge.y);
     vec3 bounce=reflected*vec3(.565,.648,.683);
     float grazing=pow(1.-abs(normalize(eyeRay).x),2.);
     gl_FragColor=vec4(bounce,mask*min(.74,amount+.29*grazing));
     #include <tonemapping_fragment>
     #include <colorspace_fragment>
    }`,transparent:true,depthWrite:false
  });
  const mirror=mesh(new THREE.PlaneGeometry(L-.054,3.884),m,glassX,1.978,mid);
  mirror.rotation.y=-PI*.5;mirror.renderOrder=1;
  registerReflection08(mirror,glassX,true)
 }
 // Cast wing supports under either end of the writing surface. The spread at
 // the shoulder follows the underside of the top, the foot is a separate shoe.
 const roundedCoord=t=>Math.sign(t)*Math.pow(Math.abs(t),.608);
 // Keep the actual support meshes available for the metric test even after
 // batching. Each chain runs from a floor bearing up into the supported top.
 layout.bearings=[];
 function support(parent,s,under){
  const pt=(u,t)=>{
   const angle=2*PI*u;
   const dx=.023+.054*t**4+.014*(1-t)**5;
   const dz=.055+.26*t**4+.21*(1-t)**5;
   return [s*(.472+.049*(1-t)**2-.081*t**4)+dx*roundedCoord(Math.sin(angle)),
    .025+.69*t,dz*roundedCoord(Math.cos(angle))+.112*Math.sin(PI*t)]
  };
  const blade=surface08(32,25,pt,legCoat,parent);
  const foot=group(.522*s,0,0,parent);
  slab(foot,.085,.553,.016,.014,.028,edge,.003);
  slab(foot,.080,.543,.028,.014,.027,enamel,.003);
  for(const z of [-.225,.225])cyl(0,.002,z,.032,.004,groove,.032,foot);
  shade(0,0,.218,.799,.0038,foot);
  const crown=box(s*.392,.713,0,.177,.017,.584,satin,.006,parent);
  layout.bearings.push({kind:'desk',chain:[foot,blade,crown,under]})
 }
 function top(g,w,d,h){
  slab(g,w,d,h,.031,.052,ceramic,.007);
  slab(g,w-.022,d-.022,h-.031,.008,.058,edge,.002);
  slab(g,w-.041,d-.041,h-.039,.003,.055,groove,.001);
  return slab(g,w-.048,d-.048,h-.042,.018,.049,enamel,.006)
 }
 function notes(parent,j,h){
  const book=group(j===6?-.517:-.076+j%3*.024,h,.034,parent);
  book.name='布面笔记本';
  book.rotation.y=.108*Math.cos(2.62*j);
  const cover=paint(['#ab8f75','#d9cdb9','#ccbdae'][j%3],.76,.013);
  const cloth=cached(materials,'casebound-'+j%3,()=>{
   const m=matOf('linen').clone();
   m.color.set(['#af9e84','#c5c8c3','#d8cdbd'][j%3]);
   m.normalScale.setScalar(.25);
   return m
  });
  slab(book,.264,.191,.003,.003,.004,cover,.001);
  // Six stitched signatures. Vary the fore-edge by less than a millimetre
  // and keep the sections in contact from the lower board to the upper one.
  const stock=paint('#eee1c8',.91);
  const q=.0188/6;
  for(let i=0;i<6;i++){
   const cut=.00064*Math.cos(i*1.75+j);
   box(.001+cut/2,.003+(i+.5)*q,.00046*Math.sin(i*1.25),.256+cut,q,.184,
    i%2?stock:'paper',.00038,book)
  }
  slab(book,.264,.191,.0248,.003,.004,cloth,.001);
  box(-.13,.0124,0,.008,.0248,.191,cover,.003,book);
  box(-.119,.025,0,.001,.0007,.188,cover,0,book);
  // Bound spine, inset foil mark, and exposed endpaper on the fore-edge.
  for(const x of [-.115,-.108])box(x,.02497,0,.0018,.0005,.178,edge,0,book);
  box(.062,.025,-.051,.075,.0008,.006,'brass',0,book);
  box(.075,.025,-.041,.049,.0008,.0016,cover,0,book);
  // A woven ribbon leaves the page block, turns over its edge and lies flat.
  surface08(1,10,(u,v)=>[-.038+.006*u+.003*v,.00043+.0088*(1+Math.cos(v*PI))*.5,
   .092+.024*v],cover,book);
  shade(0,0,.422,.292,.001,book);
  const pen=group(.197,.006,.035,book);pen.rotation.y=.09+.079*Math.cos(2*j);
  pen.name='签字笔';
  const barrel=paint('#302e2c',.363,.379);
  const tool=(z,r,t,l,m)=>cyl(0,0,z,r,l,m,t,pen).rotation.x=PI*.5;
  tool(-.014,.0059,.0059,.094,barrel);
  tool(-.064,.005,.005,.006,edge);
  tool(.048,.0059,.0054,.03,groove);
  for(const z of [-.06,.032])tool(z,.006,.006,.002,edge);
  tool(.069,.0054,.001,.012,edge);tool(.076,.001,.00055,.002,barrel);
  path08([[0,.0048,-.058],[0,.007,-.056],[0,.0075,-.033],[0,.0058,-.022]],.00091,edge,pen);
  shade(0,0,.028,.195,-.00535,pen)
 }
 function tumbler(parent,h,seat){
  const cup=group(.436,h,-.131,parent);
  cup.name='随行水杯';
  const shell=cached(materials,'double-glass',()=>{
   const m=matOf('glass').clone();m.opacity=.187;m.metalness=.311;
   m.color.set('#c1c8c8');m.userData.lowIron=true;return m
  });
  const liquid=cached(materials,'meniscus',()=>{
   const m=matOf('glass').clone();m.opacity=.266;m.metalness=.028;
   m.color.set('#c2deea');return m
  });
  const turn=(id,section,m)=>mesh(cached(geoCache,'cup-'+id,()=>new THREE.LatheGeometry(
   section.map(a=>new THREE.Vector2(...a)),48)),m,0,0,0,cup);
  // Continuous 2.6 mm glass wall. Broad bottom radius, raised meniscus and a
  // turned stainless cap with a rolled top lip and a thin dark silicone seal.
  turn('rim',[[0,.003],[.033,.003],[.037,.005],[.039,.009],[.039,.015],
   [.038,.15],[.036,.156],[.0354,.15],[.0364,.015],[.035,.012],[.03,.01],[0,.01]],shell);
  const level=[.111,.078,.129,.094,.118,.068,.102][seat];
  const radius=.0362-(level-.015)/135;
  turn('water-'+seat,[[0,.0101],[.03,.0101],[.0348,.0122],[.0362,.015],[radius,level],
   [radius-.0008,level],[.033,level-.002],[.029,level-.0025],[0,level-.0025]],liquid);
  turn('base',[[0,.001],[.033,.001],[.033,0],[.036,0],[.037,.002],[.037,.005],[0,.005]],edge);
  turn('seal',[[.036,.148],[.0388,.149],[.0388,.154],[.036,.154]],seal);
  turn('lid',[[.036,.152],[.039,.152],[.04,.153],[.04,.171],[.0395,.173],
   [.038,.174],[.033,.174],[.031,.173],[0,.173]],edge);
  turn('lip',[[.0399,.168],[.0402,.1685],[.0402,.1695],[.0399,.17]],alloy);
  shade(0,0,.144,.13,.0009,cup)
 }
 function chair(g){
  const depth=t=>-.262+.478*(1-(1-clamp(t/.65,0,1))**1.58)+.061*t**4;
  const shell=(s,t,e)=>{
   const k=s*2-1,v=clamp((t-.39)/.61,0,1),b=clamp(t/.649,0,1);
   const x=k*(.248+.024*Math.sin(PI*t)-.007*v**2-.013*(1-b)**8);
   const y=.4603+.415*v**1.91+.065*k**4*(1-.33*v)*(1-.8*(1-b)**7)-.011*(1-b)**6-.126*k**6*v**8;
   const z=depth(t)-.097*k**4*(.19+.81*v)+.061*k**6*(1-b)**7;
   const h=clamp((t-.424)/.269,0,1);
   return [x,y-.022*e*(1-h),z+.022*e*h]
  };
  surface08(32,34,(u,v)=>shell(u,v,0),ceramic,g);
  const seat=surface08(32,34,(u,v)=>shell(u,v,1),seatCoat,g);
  for(const end of [0,1]){
   surface08(32,1,(u,v)=>shell(u,end,v),seatCoat,g);
   // Leave the shared edge open between the two roots of the arm.
   surface08(20,1,(u,v)=>shell(end,20*u/34,v),seatCoat,g);
   surface08(4,1,(u,v)=>shell(end,(30+4*u)/34,v),seatCoat,g)
  }
  // Roll the leading lip into the underside, carrying the curve to both corners.
  surface08(22,6,(u,v)=>{
   const [x,y,z]=shell(u,0,.5);
   return [x,y+.011*Math.cos(PI*v),z-.011*Math.sin(PI*v)]
  },ceramic,g);
  // Carry the two skins out from the exact same ten edges of the backrest.
  // The section twists outwards from the back before rolling over at the nose.
  const cubic=(a,b,c,d,t)=>a*(1-t)**3+3*t*(1-t)*(b*(1-t)+c*t)+d*t**3;
  for(const s of [-1,1]){
   function arm(t,u,e){
    const [x,y,z]=shell(s>0?1:0,(20+10*u)/34,e);
    const a=e-.5,b=Math.sin(PI*u);
    const rib=.005*b,wide=(.019+rib)*a;
    if(t<=.5){
     const h=2*t;
     return [s*cubic(s*x,s*x+.018+.007*a,.267+wide,.263+wide,h),
      cubic(y,y+.009-.055*u,.593+.078*u,.608+.052*u,h),
      cubic(z,z-.048,.063,.006,h)]
    }
    const h=2*t-1;
    return [s*cubic(.263+wide,.259+wide,.263+wide,.266+wide,h),
     cubic(.608+.052*u,.623+.026*u,.633+.045*u,.641+.039*u,h),
     cubic(.006,-.051,-.138,-.149-.016*b,h)]
   }
   for(const e of [0,1])surface08(32,10,(t,u)=>arm(t,u,e),e?seatCoat:ceramic,g);
   for(const u of [0,1]){
    surface08(32,8,(t,v)=>{
     const [x,y,z]=arm(t,u,(1-Math.cos(v*PI))/2);
     const roll=.009*Math.sin(v*PI)*Math.sin(t*PI);
     return [x,y+(u?roll:-roll),z]
    },ceramic,g)
   }
   surface08(10,8,(u,v)=>{
    const [x,y,z]=arm(1,u,(1-Math.cos(v*PI))/2);
    return [x,y,z-.009*Math.sin(v*PI)*Math.sin(u*PI)]
   },ceramic,g);
   // Tapered arm bracket reaches the underside of the seat. Its tubular
   // runner is supported by the shoe and two glides, never a wire in free air.
   const bracket=[[s*.264,.646,-.122],[s*.262,.586,-.112],
    [s*.23,.481,-.082],[s*.164,.435,-.054]];
   path08(bracket,.014,enamel,g);
   const runner=[[s*.126,.433,-.068],[s*.206,.421,-.097],
    [s*.223,.392,-.123],[s*.256,.055,-.193],[s*.249,.025,-.2],
    [s*.213,.016,-.201],[0,.016,-.201]];
   path08(runner,.0108,satin,g);
   cyl(s*.218,.0036,-.201,.013,.0072,groove,.013,g);
   oval(s*.264,.641,-.124,.016,.014,.024,ceramic,g)
  }
  const profile=(u,t,lip=0)=>{
   const a=2*PI*u,k=.031+.124*t**4+.191*(1-t)**4+lip;
   return [Math.cos(a)*k,.024+t*.422,Math.sin(a)*k+.032*Math.sin(t*PI)]
  };
  const stem=surface08(48,28,profile,enamel,g);
  // Rolled stainless ferrule, sharing every ring of the underlying stem.
  surface08(48,14,(u,v)=>profile(u,(12+14*v)/28,.0018),collar,g);
  for(const ring of [12,26])surface08(48,1,(u,v)=>profile(u,ring/28,.0018*v),collar,g);
  const base=slab(g,.458,.463,.021,.021,.188,satin,.005);
  const cap=slab(g,.45,.455,.029,.011,.183,pearl,.003);
  layout.bearings.push({kind:'chair',chain:[base,cap,stem,seat]});
  surface08(46,10,(u,t)=>{
   const a=2*PI*u,r=.061+.088*t**2;
   return [Math.cos(a)*r,.35+.091*t,Math.sin(a)*r+.011*(1-t)]
  },collar,g);
  cyl(0,.435,0,.127,.019,edge,.155,g);
  cyl(0,.406,0,.103,.021,seal,.119,g);
  // Rolled shell, chrome clamping ring and a dark compliant seat bushing.
  for(const k of [-1,1]){
   const bead=Array.from({length:21},(_,i)=>shell(k>0?1:0,i/34,.53));
   path08(bead,.0035,stile,g)
  }
  rim(0,.021,0,.44,.445,.183,.0035,satin,g);
  shade(0,0,.742,.728,.004,g)
 }
 for(const [i,[x,z]] of seats.entries()){
  const g=group(x,0,z);
  block(x,z+.28,1.24,1.42,0,1.172);
  const under=top(g,1.224,.641,.769);
  for(const s of [-1,1])support(g,s,under);
  shade(0,.073,1.712,1.368,.004,g);
  chair(group(0,0,.68,g));
  if(day){notes(g,i,.769);tumbler(g,.769,i)}
 }
 const lectern=group(0,0,-2.66);
 const apron=top(lectern,1.643,.71,.992);
 const column=surface08(38,20,(u,t)=>{
  const a=PI*2*u,r=.205+.415*(1-t)**6+.795*t**3;
  return [.749*r*roundedCoord(Math.cos(a)),.026+.91*t,
   .325*r*roundedCoord(Math.sin(a))+.021*Math.sin(t*PI)]
 },white,lectern);
 const shoe=slab(lectern,.948,.45,.019,.019,.19,edge,.004);
 const saddle=slab(lectern,.925,.429,.035,.017,.18,ceramic,.004);
 layout.bearings.push({kind:'lectern',chain:[shoe,saddle,column,apron]});
 block(0,-2.66,1.67,.74,0,1.27);
 shade(0,-2.66,2.69,1.456);shade(0,-2.66,1.45,.841,.009);
 if(day){
  notes(lectern,6,.992);tumbler(lectern,.992,6);
  // Laptop on the teacher's side, absent with the rest of the day props at night.
  const pc=group(-.044,.992,.031,lectern);
  pc.name='讲台电脑';
  pc.rotation.y=.135;
  for(const side of [-1,1])for(const sign of [-1,1])
   cyl(.157*side,.001,.106*sign,.008,.002,groove,.008,pc);
  slab(pc,.363,.25,.014,.012,.014,edge,.002);
  box(0,.0144,.036,.309,.0008,.129,seal,.0003,pc);
  for(let r=0;r<6;r++)for(let j=0;j<15;j++){
   if(!r&&j>4&&j<10&&j!==7)continue;
   box((j-7)*.0202,.0158,r*.0204-.015,!r&&j===7?.099:.0186,.002,.0187,'black',.00074,pc)
  }
  box(0,.0143,-.075,.133,.0006,.078,groove,.0002,pc);
  box(0,.0147,-.075,.131,.0004,.076,satin,.0001,pc);
  for(const sign of [-1,1]){
   cyl(.117*sign,.015,.113,.0058,.063,alloy,.0058,pc).rotation.z=PI*.5;
   for(const a of [-1,1])box(.181*sign,.008,.061+a*.018,.002,.004,.014,seal,.0008,pc)
  }
  const lid=group(0,.015,.113,pc);lid.rotation.x=.365;
  box(0,.108,0,.362,.218,.006,alloy,.002,lid);
  box(0,.108,-.003,.348,.201,.003,seal,.001,lid);
  box(0,.108,-.005,.339,.192,.0025,paint('#46535c',.152,.49),0,lid);
  cyl(0,.207,-.005,.0014,.001,'black',.0014,lid).rotation.x=PI*.5;
  shade(0,0,.492,.37,.001,pc);
 }
}
