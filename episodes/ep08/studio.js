// Teaching bay. Metres. The desk, chair and lectern surfaces are the prop datums.
function studio08(day,seats,white,alloy,pale,pearl,seal,edge,porous,wallFalloff,rounded){
 const start=-5.23,end=4.36,L=end-start,mid=(start+end)/2;
 const chalk=paint('#eeeee9',.53,.046),ceramic=matOf('concrete').clone();
 ceramic.color.set('#fffdf7');ceramic.normalScale.setScalar(.065);ceramic.map=limestone08();
 ceramic.roughness=.774;ceramic.metalness=.048;
 const satin=paint('#cecaca',.286,.859),enamel=paint('#d9dddb',.316,.226);
 const groove=paint('#6b6761',.629,.18),emitter=matOf('glow');
 const diffuser=new THREE.MeshBasicMaterial({color:new THREE.Color(1.98,1.85,1.71)});
 const stile=paint('#e5e4e0',.306,.438);
 function rim(x,y,z,w,d,radius,thick,finish,parent=world){
  const line=new THREE.Shape();rounded(line,x,z,w,d,radius);
  const points=line.getPoints(7);
  const curve=new THREE.CatmullRomCurve3(points.slice(0,-1).map(v=>v3(v.x,y,v.y)),true);
  return mesh(new THREE.TubeGeometry(curve,88,thick,7,true),finish,0,0,0,parent)
 }
 function slab(parent,w,d,h,q,r,coat,bevel=.005){
  const geom=cached(geoCache,'slab-'+[w,d,q,r,bevel],()=>{
   const shape=new THREE.Shape();
   rounded(shape,0,0,w-2*bevel,d-2*bevel,r);
   return new THREE.ExtrudeGeometry(shape,{depth:q-2*bevel,bevelThickness:bevel,bevelSize:bevel,bevelSegments:2,curveSegments:6}).rotateX(-PI/2)
  });
  return mesh(geom,coat,0,h-q+bevel,0,parent)
 }
 // Suspended translucent light panels, separate frame, aluminium reveal and inner
 // diffuser. The two continuous returns stop short of the back gallery.
 box(0,4.534,mid,10.81,.268,L,porous);
 box(0,4.302,mid,.836,.208,L,chalk,.086);
 for(const sign of [-1,1]){
  surface08(16,2,(u,v)=>{
   const a=u*PI/2;
   return [sign*(4.02+1.198*Math.sin(a)),3.587+.816*Math.cos(a),start+v*L]
  },white);
  const trim=group(2.31*sign,4.42,mid);
  slab(trim,3.734,L-.272,0,.119,.729,chalk,.028);
  slab(trim,3.49,L-.497,-.066,.058,.61,pearl,.017);
  rim(0,-.125,0,3.59,L-.402,.667,.018,emitter,trim);
  // Narrow joints in the soffit give the ceiling a consistent panel size.
  for(let k=1;k<4;k++)box(0,-.1238,-L*.5+k*L/4,3.41,.001,.006,pale,0,trim);
  for(let i=0;i<3;i++){
   const z=mid+(i-1)*2.982;
   const g=group(2.37*sign,3.638,z);
   for(const s of [-1,1]){
    cyl(0,.38,.58*s,.005,.67,alloy,.005,g);
    cyl(0,.651,.58*s,.042,.022,satin,.042,g)
   }
   slab(g,.485,1.689,.081,.073,.022,chalk);
   slab(g,.456,1.661,.012,.018,.016,edge,.002);
   slab(g,.411,1.627,.003,.014,.016,diffuser,.003);
  }
 }
 // Broad illumination is from the open sky and west glazing. Keep a cooler
 // falloff near the outer edge, and warm working light on the lectern.
 if(day){
  light(-4.48,2.682,-2.32,'#fff2da',6.36,8.86);
  light(-2.02,1.27,-2.65,'#ffebd2',3.82,7.27);
  light(4.19,3.45,-2.977,'#e0efff',2.8,6.37)
 }else{
  for(const sign of [-1,1])light(sign*2.37,3.353,.434,'#ffefd8',14.6,8.78);
  light(.3,3.175,-3.377,'#ffedd4',9.17,7.63)
 }
 const floor=matOf('concrete').clone();floor.map=limestone08();floor.normalScale.setScalar(.219);
 floor.roughness=.638;floor.metalness=.029;floor.color.set(0xdedcd7);
 box(0,-.188,mid,10.63,.317,L,pearl);
 for(let i=-3;i<=3;i++)for(let j=-3;j<=3;j++){
  const pitch=L/7;
  box(i*1.5,-.017,mid+j*pitch,1.498,.034,pitch-.002,floor,.002)
 }
 const far=layout.floorMirrorEnd||end;
 glazedFloor08(0,(far+start)*.5,10.27,far-start,day?.349:.389);
 for(const sign of [-1,1]){
  const glass=matOf('glass').clone();
  glass.opacity=sign<0?.061:.277;glass.color.set(sign<0?0xc5d4e1:0x648592);
  const curve=t=>sign*(5.25-.232*Math.pow(Math.abs(2*t-1),7));
  const pitch=L/6;
  // A cast return joins glazing to the teaching wall, widening under the cove.
  const bow=t=>.121+.85*(1-t)**4+.23*t**4;
  const cheek=(u,t)=>[sign*Math.max(4.96,Math.abs(curve(t))-.028-.148*Math.sin(PI*u)),
   4.4*t,start+u*bow(t)];
  surface08(12,24,cheek,porous);
  const fillet=Array.from({length:31},(_,j)=>{
   const t=j/30;
   return [sign*(Math.abs(curve(t))-.042),4.4*t,start+bow(t)]
  });
  path08(fillet,.031,pearl);path08(fillet.map(([x,y,z])=>[x+.016*sign,y,z+.024]),.014,edge);
  for(let i=0;i<=6;i++){
   const z=start+i*pitch;
   const rib=Array.from({length:23},(_,j)=>[curve(j/22),4.4*j/22,z]);
   path08(rib,i===0||i===6?.062:.024,stile);
   if(i===6)continue;
   surface08(1,23,(s,t)=>[curve(t),4.4*t,z+pitch*s],glass);
   path08(rib.map(([x,y,z])=>[x-.017*sign,y,z]),.011,seal)
  }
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
   box(6.413,-.15,mid,2.442,.248,L,pale,.059);
   box(6.413,4.423,mid,2.442,.332,L,chalk,.061);
   box(6.673,4.234,mid,.048,.036,L-.343,'glow');
   for(let i=0;i<=6;i++){
    const z=start+pitch*i;
    box(7.489,2.103,z,.073,4.253,.074,alloy,.015);
    if(i<6){
     box(7.49,.611,z+pitch*.5,.022,1.18,pitch-.048,'glass');
     box(7.49,1.195,z+pitch*.5,.058,.044,pitch,edge,.021)
    }
   }
  }
 }
 // Second true reflected view. Clip to the room side of the partition, so the
 // exterior gallery never shows up as a second room seen in transmission.
 if(!renderer.cpu&&renderer.extensions.has('EXT_color_buffer_float')){
  const glassX=5.232,rt=new THREE.WebGLRenderTarget(416,234,{type:THREE.HalfFloatType});
  const eye=new THREE.PerspectiveCamera(),plane=new THREE.Plane(v3(-1,0,0),5.204);
  const m=new THREE.ShaderMaterial({
   uniforms:{plate:{value:rt.texture},amount:{value:day?.437:.457}},
   vertexShader:`
    varying vec4 clip;
    varying vec3 eyeRay;
    void main(){
     vec4 pos=modelMatrix*vec4(position,1.);
     eyeRay=pos.xyz-cameraPosition;
     clip=projectionMatrix*viewMatrix*pos;
     gl_Position=clip;
    }`,
   fragmentShader:`
    uniform sampler2D plate;
    uniform float amount;
    varying vec4 clip;
    varying vec3 eyeRay;
    void main(){
     vec2 uv=clip.xy/clip.w*vec2(-.5,.5)+.5;
     vec3 bounce=texture2D(plate,uv).rgb*vec3(.647,.781,.846);
     float grazing=pow(1.-abs(normalize(eyeRay).x),2.);
     gl_FragColor=vec4(bounce,min(.74,amount+.29*grazing));
     #include <tonemapping_fragment>
     #include <colorspace_fragment>
    }`,transparent:true,depthWrite:false
  });
  const mirror=mesh(new THREE.PlaneGeometry(L-.054,3.884),m,glassX,1.978,mid);
  mirror.rotation.y=-PI*.5;mirror.renderOrder=1;
  m.addEventListener('dispose',()=>rt.dispose());
  const ground=layout.reflect,prev=new THREE.Matrix4(),stamp=new THREE.Matrix4();
  let when=-1,revision=-1;
  layout.reflect=()=>{
   mirror.visible=false;ground?.();
   if(fast||mono||camera.position.x>5.208)return;
   camera.updateMatrixWorld();
   const dir=camera.getWorldDirection(v3());
   if(dir.x<-.934)return;
   stamp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
   if(!prev.equals(stamp)||elapsed-when>.444||revision!==layout.castRevision||renderer.shadowMap.needsUpdate){
    revision=layout.castRevision;
    when=elapsed;prev.copy(stamp);eye.position.copy(camera.position);
    eye.position.x=2*glassX-camera.position.x;dir.x*=-1;
    eye.lookAt(eye.position.clone().add(dir));eye.projectionMatrix.copy(camera.projectionMatrix);
    eye.projectionMatrixInverse.copy(camera.projectionMatrixInverse);
    const planes=renderer.clippingPlanes,last=renderer.getRenderTarget(),shadow=renderer.shadowMap.needsUpdate;
    try{renderer.clippingPlanes=[plane];renderer.setRenderTarget(rt);renderer.render(scene,eye)}
    finally{renderer.clippingPlanes=planes;renderer.setRenderTarget(last);renderer.shadowMap.needsUpdate=shadow}
   }
   mirror.visible=true
  }
 }
 // Cast wing supports under either end of the writing surface. The spread at
 // the shoulder follows the underside of the top, the foot is a separate shoe.
 const roundedCoord=t=>Math.sign(t)*Math.pow(Math.abs(t),.608);
 function support(parent,s){
  const pt=(u,t)=>{
   const angle=2*PI*u;
   const dx=.029+.048*t**3+.011*(1-t)**6;
   const dz=.056+.239*t**4+.215*(1-t)**7;
   return [s*(.472+.049*(1-t)**2-.081*t**4)+dx*roundedCoord(Math.sin(angle)),
    .025+.69*t,dz*roundedCoord(Math.cos(angle))-.082*Math.sin(PI*t)]
  };
  surface08(18,18,pt,ceramic,parent);
  const foot=group(.522*s,0,0,parent);
  slab(foot,.085,.553,.016,.014,.028,edge,.003);
  slab(foot,.080,.543,.028,.014,.027,enamel,.003);
  for(const z of [-.225,.225])cyl(0,.002,z,.032,.004,groove,.032,foot);
  shade(0,0,.218,.799,.0038,foot);
  box(s*.392,.713,0,.177,.017,.584,satin,.006,parent)
 }
 function top(g,w,d,h){
  slab(g,w,d,h,.041,.063,ceramic,.007);
  slab(g,w-.022,d-.022,h-.041,.01,.058,edge,.002);
  slab(g,w-.041,d-.041,h-.051,.004,.055,groove,.001);
  slab(g,w-.048,d-.048,h-.055,.016,.049,pearl,.005)
 }
 function notes(parent,j,h){
  const book=group(-.076+j%3*.024,h,.034,parent);
  book.rotation.y=.108*Math.cos(2.62*j);
  const cover=paint(['#ab8f75','#d9cdb9','#ccbdae'][j%3],.76,.013);
  const cloth=matOf('linen').clone();cloth.color.set(['#af9e84','#c5c8c3','#d8cdbd'][j%3]);
  slab(book,.264,.191,.003,.003,.004,cover,.001);
  for(let i=0;i<3;i++){
   const page=box(.001,.0061+i*.00623,0,.256-i*.0009,.0062,.184,'paper',.001,book);
   page.position.z=.001*Math.sin(1.25*i)
  }
  slab(book,.264,.191,.0248,.003,.004,cloth,.001);
  box(-.13,.012,0,.008,.0248,.191,cover,.003,book);
  box(-.119,.025,0,.001,.0007,.188,cover,0,book);
  // Bound spine, inset foil mark, and exposed endpaper on the fore-edge.
  for(const x of [-.115,-.108])box(x,.02497,0,.0018,.0005,.178,edge,0,book);
  box(.062,.025,-.051,.075,.0008,.006,'brass',0,book);
  box(.075,.025,-.041,.049,.0008,.0016,cover,0,book);
  box(-.035,.009,.097,.006,.001,.027,'brass',0,book);
  shade(0,0,.422,.292,.001,book);
  const pen=group(.177,.0052,.004,book);pen.rotation.y=.167;
  cyl(0,0,0,.0051,.126,seal,.0051,pen).rotation.x=PI*.5;
  for(const z of [-.061,.024])cyl(0,0,z,.0053,.007,edge,.0053,pen).rotation.x=PI*.5;
  cyl(0,0,.069,.0049,.012,edge,.0012,pen).rotation.x=PI*.5;
  rod([0,.005,-.063],[0,.006,-.024],.0012,edge,pen);
  shade(0,0,.025,.191,-.0048,pen)
 }
 function tumbler(parent,h){
  const cup=group(.436,h,-.131,parent);
  const shell=matOf('glass').clone();shell.opacity=.328;
  const liquid=matOf('glass').clone();liquid.opacity=.51;liquid.color.set('#a5c1cd');
  cyl(0,.082,0,.039,.156,shell,.038,cup);
  cyl(0,.112,0,.0354,.0014,shell,.0353,cup);
  for(const y of [.011,.166,.17])cyl(0,y,0,.0395,.0017,satin,.0395,cup);
  cyl(0,.059,0,.035,.106,liquid,.034,cup);
  cyl(0,.004,0,.039,.008,satin,.039,cup);
  cyl(0,.163,0,.039,.021,edge,.039,cup);
  cyl(0,.151,0,.039,.004,seal,.039,cup);
  for(let s of [-1,1])rod([s*.031,.012,.024],[s*.03,.146,.024],.00066,satin,cup);
  shade(0,0,.163,.16,.0009,cup)
 }
 function chair(g){
  const depth=t=>-.262+.478*(1-(1-clamp(t/.65,0,1))**1.58)+.061*t**4;
  const shell=(s,t,e)=>{
   const k=s*2-1,v=clamp((t-.39)/.61,0,1),b=clamp(t/.649,0,1);
   const x=k*(.248+.024*Math.sin(PI*t)-.023*v**2-.013*(1-b)**8);
   const y=.4603+.415*v**1.91+.065*k**4*(1-.33*v)*(1-.8*(1-b)**7)-.011*(1-b)**6-.036*k**6*v**9;
   const z=depth(t)-.097*k**4*(.19+.81*v)+.061*k**6*(1-b)**7;
   const h=clamp((t-.424)/.269,0,1);
   return [x,y-.022*e*(1-h),z+.022*e*h]
  };
  for(const off of [0,1])surface08(18,23,(u,v)=>shell(u,v,off),off?chalk:ceramic,g);
  for(const end of [0,1]){
   surface08(23,1,(u,v)=>shell(u,end,v),chalk,g);
   surface08(23,1,(u,v)=>shell(end,u,v),chalk,g)
  }
  // Roll the leading lip into the underside, carrying the curve to both corners.
  surface08(22,6,(u,v)=>{
   const [x,y,z]=shell(u,0,.5);
   return [x,y+.011*Math.cos(PI*v),z-.011*Math.sin(PI*v)]
  },ceramic,g);
  // A raised rolled arm leaves an open cutout between the seat and the back.
  for(const s of [-1,1]){
   const curve=new THREE.CatmullRomCurve3([
    [.249,.5,-.15],[.273,.55,-.14],[.288,.627,-.115],
    [.291,.644,-.057],[.274,.663,.098],[.241,.706,.182]
   ].map(([x,y,z])=>v3(x*s,y,z)));
   surface08(16,20,(u,t)=>{
    const p=curve.getPoint(t),a=2*PI*u,b=curve.getTangent(t);
    const flare=.014*(1-t)**7+.019*t**6;
    return [p.x+(.028+flare)*Math.cos(a),p.y+b.z*(.016+flare)*Math.sin(a),p.z-b.y*(.016+flare)*Math.sin(a)]
   },ceramic,g);
   // Softly close the join at the top of the arm and under the seat rim.
   oval(s*.247,.703,.168,.027,.024,.027,ceramic,g);
   oval(s*.247,.507,-.147,.027,.023,.036,ceramic,g)
  }
  surface08(30,17,(u,t)=>{
   const a=2*PI*u,k=.033+.114*t**5+.177*(1-t)**4;
   return [Math.cos(a)*k,.024+t*.422,Math.sin(a)*k+.035*Math.sin(t*PI)]
  },enamel,g);
  cyl(0,.0115,0,.216,.023,edge,.212,g);cyl(0,.026,0,.212,.014,pearl,.202,g);
  cyl(0,.437,0,.138,.012,edge,.156,g);
  cyl(0,.406,0,.103,.021,seal,.119,g);
  // Rolled shell, chrome clamping ring and a dark compliant seat bushing.
  for(const k of [-1,1]){
   const bead=Array.from({length:19},(_,i)=>shell(k>0?1:0,i/18,.53));
   path08(bead,.0035,stile,g)
  }
  mesh(cached(geoCache,'shoe-lip',()=>new THREE.TorusGeometry(.204,.005,7,52)),satin,0,.03,0,g).rotation.x=PI/2;
  shade(0,0,.742,.728,.004,g)
 }
 for(const [i,[x,z]] of seats.entries()){
  const g=group(x,0,z);
  block(x,z+.28,1.24,1.42);
  top(g,1.224,.641,.769);
  for(const s of [-1,1])support(g,s);
  shade(0,.073,1.712,1.368,.004,g);
  chair(group(0,0,.68,g));
  if(day){notes(g,i,.769);tumbler(g,.769)}
 }
 const lectern=group(0,0,-2.66);
 top(lectern,1.643,.71,.992);
 surface08(38,20,(u,t)=>{
  const a=PI*2*u,r=.205+.415*(1-t)**6+.795*t**3;
  return [.749*r*roundedCoord(Math.cos(a)),.026+.899*t,
   .325*r*roundedCoord(Math.sin(a))+.021*Math.sin(t*PI)]
 },white,lectern);
 slab(lectern,.948,.45,.019,.019,.19,edge,.004);
 slab(lectern,.925,.429,.035,.017,.18,ceramic,.004);
 block(0,-2.66,1.67,.74);
 shade(0,-2.66,2.69,1.456);shade(0,-2.66,1.45,.841,.009);
 if(day){notes(lectern,0,.992);tumbler(lectern,.992)}
}
