// Cloud terminal. +Z leads from the vehicle through the station to the city.
const colors08=['#8199aa','#bd472d','#37648b','#c88962','#843649','#bb6632'];
const gates08=[-7.5,-4.5,-1.5,1.5,4.5,7.5];
function surface08(n,m,fn,mat,parent=world){
 const geo=new THREE.PlaneGeometry(1,1,n,m),pos=geo.attributes.position;
 for(let j=0;j<=m;j++)for(let i=0;i<=n;i++)pos.setXYZ(j*(n+1)+i,...fn(i/n,j/m));
 geo.computeVertexNormals();const source=matOf(mat);
 const coat=source.side===THREE.DoubleSide?source:cached(materials,'shell-'+source.uuid,()=>{
  const m=source.clone();m.side=THREE.DoubleSide;return m
 });
 return mesh(geo,coat,0,0,0,parent);
}
function path08(points,r,m,p=world){
 let curve=new THREE.CatmullRomCurve3(points.map(a=>v3(...a)));return mesh(new THREE.TubeGeometry(curve,Math.max(10,points.length*2),r,8),m,0,0,0,p);
}
function flare08(x,z,r,h,R,p=world){
 const f=group(x,0,z,p);
 surface08(80,32,(s,t)=>{let a=s*PI*2,k=r+(R-r)*Math.pow(t,2.82)+.36*Math.pow(1-t,6);
 return [Math.sin(a)*k,h*(1-Math.pow(1-t,1.65)),Math.cos(a)*k]},paint('#faf6ee',.215,.29),f);
 cyl(0,.048,0,r+.36,.096,'chrome',r+.36,f);
 cyl(0,h+.15,0,R+.06,.31,'ivory',R+.06,f);
 cyl(0,h+.04,0,R+.08,.09,'steel',R+.08,f);
 const satin=satin08();
 // Pressed aluminium soffit follows the flare instead of intersecting it
 // with a flat ring. Chrome and reveal are separate radial sections.
 surface08(104,12,(u,v)=>{
  const t=.748+.252*v,a=2*PI*u;
  const w=r+(R-r)*Math.pow(t,2.82)+.36*Math.pow(1-t,6);
  return [Math.sin(a)*w,h*(1-Math.pow(1-t,1.65))-.009,Math.cos(a)*w]
 },satin,f);
 for(let t of [.021,.811,.975]){
  const v=h*(1-Math.pow(1-t,1.65)),w=r+(R-r)*Math.pow(t,2.82)+.36*Math.pow(1-t,6);
  cyl(0,v,0,w+.016,.018,satin,w+.021,f)
 }
 for(let q=0;q<14;q++){
  const a=2*PI*q/14;
  path08(Array.from({length:19},(_,i)=>{let t=i/18,w=r+(R-r)*Math.pow(t,2.82)+.36*Math.pow(1-t,6);
   return [w*Math.sin(a),h*(1-Math.pow(1-t,1.65)),w*Math.cos(a)]}),.005,satin,f)
 }cyl(0,h+.1,0,R+.085,.026,'glow',R+.085,f);
 shade(0,0,4*r,4*r,.002,f);return f
}
function station(stage=0,selected=0,people=false){
 room({bounds:[-10.9,22.9,-7.17,28.05],start:[-6.12,1.54,6.55,-1.25,1.53,-3.3],
 shots:[['云海站台',-9.57,1.493,2.918,-.67,1.746,-4.54,48.33],['车尾会客舱',12.022,1.055,-5.35,20.45,.745,-5.35,63.5],['车门内侧',0,1.57,-5.98,0,1.32,5.5],['钥匙与长椅',3.53,.666,-.267,3.4,.455,-.465],['车站外观',-30.7,3.1,-14.6,0,4.59,6.83],['无人街',-2.264,1.68,10.31,.376,2.252,23.54,53.43],['蒸笼',-4.185,1.64,14.48,-5.21,1.295,15.471],['六段生活',.1,1.64,18.6,0,2.37,27.8],['入口全貌',-12,14,14,.2,1,22],
 ['第二节 · 向驾驶室',11.72,1.68,-5.35,-4.812,1.49,-5.35,58],
 ['第三节 · 过道',19.52,1.68,-5.35,4.21,1.454,-5.35,57],
 ['驾驶室门前',-4.35,1.68,-5.35,-5.63,1.13,-5.35,65],
 ['接驳侧台',22.17,1.68,4.12,9.5,1.178,-4.91,51],
 ['云上全景',-68.5,1.68,-5.9,0,4.28,5.74,29.55],
 ['站台西侧',-69,2.4,1.4,0,3.95,2.9,28.4],
 ['从车头看车尾',-5.095,1.259,-5.35,3.8,1.184,-5.35,65.5],
 ['三节列车全景',19.35,6.32,-32.67,6.7,4.53,-1.86,44.6]],sky:'day',ambient:.513,intensity:4.68,sun:[20.85,6.56,-3.4],span:48});
 scene.fog=new THREE.FogExp2('#bdd1e3',.0161);
 scene.backgroundIntensity=1.15;
 scene.environmentIntensity=.48;
 light(0,1.843,-5.29,'#fffbf3',1.87,5.1);
 // Open side of the concourse illuminates the upholstery across the shadow line.
 const fill=new THREE.DirectionalLight(0xf3f8ff,.81);
 fill.position.set(-12,3.12,4.8);world.add(fill);
 // The panel lights are recessed above a polished soffit, with a reveal at each ring.
 layout.terminal=true;layout.gateDelay=stage===2?.95:0;
 sun.target.position.z=9;sun.position.z+=9;
 const metal='steel',white='ivory',dark='#27363c',tile=matOf('concrete').clone(),warm=paint('#f5eee1',.24,.18);
 tile.map=limestone08();
 tile.normalScale.setScalar(.218);tile.roughness=.637;tile.metalness=.014;
 const boards=['#dfdedb','#dcdada','#dad7d4','#e4dfd8'].map(c=>{
  const m=tile.clone();m.color.set(c);return m
 });
 // Tapered terminal and support mast. The platform is independent of the open vestibule.
 box(0,-.48,12.5,22.16,.90,31.4,white,.43);box(0,-.52,12.5,22.2,.084,31.3,metal,.04);
 for(let x=-10;x<11;x+=2)for(let z=-2.1;z<28;z+=2)box(x,-.017,z,1.993,.034,1.993,boards[Math.abs((x*19+Math.round(z*10)*3)%7)%4],.006);
 // Level eastern extension. The original right rail starts only beyond
 // the return corner, leaving a continuous eight-metre walking apron.
 box(17,-.48,.90,12.16,.90,8.2,white,.11);
 for(let x=12;x<23;x+=2)for(let z=-2.1;z<4.9;z+=2)
  box(x,-.017,z,1.993,.034,1.993,boards[(x/2)%4],.006);
 for(const [x,from,to] of [[-10.95,-3.055,27.995],[10.95,4.85,27.995],[22.95,-3.055,4.85]]){
  box(x,.56,(from+to)/2,.05,1.12,to-from,'glass');
  box(x,1.12,(from+to)/2,.043,.056,to-from,metal);
  for(let z=from;z<to;z+=2)box(x,.52,z,.036,1.06,.035,metal)
 }
 box(16.95,.56,4.85,12,1.12,.05,'glass');
 box(16.95,1.12,4.85,12,.056,.043,metal);
 for(let x=10.95;x<=23;x+=2)box(x,.52,4.85,.035,1.06,.036,metal);
 block(16.95,16.53,12.1,23.46);
 for(let x of [-8,8]){
  flare08(x,4.6,1.02,4.28,6.12);block(x,4.6,2.9,2.9);
  for(const [r,h,d,m] of [[6.046,4.247,.039,'chrome'],[5.902,4.255,.024,'black'],[5.78,4.254,.016,'glow'],[4.93,4.245,.036,'steel']]){
   const ring=mesh(cached(geoCache,'r'+r,()=>new THREE.TorusGeometry(r,d,6,100)),m,x,h,4.6);ring.rotation.x=PI/2;
  }
  for(let j=0;j<17;j++){
   const a=j*2*PI/17,X=x+Math.cos(a)*5.28,Z=4.6+Math.sin(a)*5.28;
   cyl(X,4.249,Z,.127,.047,'steel');cyl(X,4.223,Z,.088,.013,'glow');
   rod([x+Math.cos(a)*4.93,4.263,4.6+Math.sin(a)*4.93],[x+Math.cos(a)*5.9,4.263,4.6+Math.sin(a)*5.9],.007,'steel')
  }
 }
 box(0,4.49,7.143,11.59,.272,4.7,white,.118);
 for(let i=-20;i<=20;i++)box(i*.214,4.249,7.08,.038,.18,3.82,i%11?'steel':'glow',.013);
 for(let x of [-4.95,4.95]){box(x,2.07,8.6,5.15,4.14,.055,'glass');block(x,8.6,5.15,.11);for(let k=-2.5;k<=2.55;k+=1.25)box(x+k,2.1,8.6,.05,4.2,.12,metal)}
 for(let x of [-9.28,9.28])block(x,8.6,3.55,.12),box(x,2,8.6,3.6,4,.1,white);
 box(0,3.62,8.58,4.93,1.16,.22,white);panel(0,3.58,8.444,3.76,.65,'第 零 号 世 界',dark,'#eeeae2').rotation.y=PI;
 for(let x of [-2.35,2.35])box(x,1.57,8.6,.12,3.14,.22,'chrome',.03);
 terminalShell08();
 coach08(stage,selected,people);
 const key=prop(7,3.4,.45,-.49);layout.keyRing=key;layout.keyShadow=shade(3.4,-.49,.24,.154,.45019);
 key.userData.live=layout.keyShadow.userData.live=true;
 const penumbra=layout.keyShadow.material.clone();
 penumbra.opacity=.352;layout.keyShadow.material=penumbra;
 if(people&&stage===0)for(let [j,x,z] of [[1,-3,1],[2,-2.5,-2.31],[3,1.3,-2],[4,-4.33,1.2],[5,2.14,1.03],[6,4.13,.93]]){actor(j,x,z,Math.atan2(-x,1-z));block(x,z,.47,.37)}
 if(stage===0)target(3.4,.456,-.49,3.4,.19);
 else if(stage===1)target(0,1.57,19.65,0,18.85);
 else target(gates08[selected],1.23,26.7,gates08[selected],25.9);
 city08(stage,selected);
 glazedFloor08(0,12.48,21.94,30.92,.285);
}
function city08(stage,selected){
 // Quiet transit stop and automated shop. Passenger lane is separated by the glazed edge.
 const white='ivory',dark='#1c3039',rail='#60808b',silver='steel';
 districtDetail08();
 const sprays=[];
 for(let side of [-1,1]){
  box(side*8.56,.29,20.5,3.51,.61,2.8,white,.27);block(side*8.56,20.5,3.52,2.8);
  // The planting bed has a dark inset and tapered, arched leaves.
  const trough=paint('#594334',.94,.01);
  box(side*8.56,.593,20.5,3.006,.058,2.36,trough,.028);
  const beds=['#939f61','#435938','#657948','#859854'].map(c=>paint(c,.77,.035));
  const jitter=rng08(side+8541);
  for(let q=0;q<149;q++){
   const a=q*2.3998,r=.2+.66*jitter(),x=side*8.56+Math.cos(a)*r,z=20.5+.77*Math.sin(a)*r;
   const d=a+.64*(jitter()-.5),l=.215+jitter()*.401,b=.027+.038*jitter(),h=.174+jitter()*.382;
   surface08(2,7,(u,t)=>{
    const v=(u*2-1)*b*(1-t*t),reach=l*t**1.47;
    return [x+Math.cos(d)*reach-Math.sin(d)*v,.616+h*Math.sin(t*(1.5+l))+.43*Math.abs(v),z+Math.sin(d)*reach+Math.cos(d)*v]
   },beds[q%4])
  }
  cyl(side*8.56,1.72,20.5,.12,2.48,'walnut',.075);
  for(let j=0;j<19;j++){
   const X=side*8.56+Math.sin(j*2.4)*1.02,Y=3.014+Math.cos(j*1.36)*.434,Z=20.5+Math.cos(j*2.4)*1.08;
   rod([side*8.56,1.98,20.5],[X,Y,Z],.037,'walnut');
   sprays.push([X,Y,Z,.638+.107*Math.sin(j),.47+.084*Math.cos(3*j),28]);
   if(renderer.cpu)for(let k=0;k<19;k++){
    const u=k*2.4,r=.62*Math.sqrt(k/19);
    const leaf=mesh(cached(geoCache,'leaves',()=>new THREE.IcosahedronGeometry(1,0)),['#738853','#365947','#a1a951','#486749'][k%4],X+Math.sin(u)*r,Y+.18*Math.sin(k*1.57),Z+Math.cos(u)*r);
    leaf.scale.set(.39,.23,.36);leaf.rotation.set(.4,u,.2);
   }
  }
  box(side*10.97,2.17,27.6,.42,4.34,.67,white,.18);
  for(let i=0;i<5;i++)box(side*(.13+i*.065),.006,16.7,.021,.01,16.35,silver);
 }
 boughs08(sprays,85091);
 // Bus decelerates, stops and departs on a dedicated guideway.
 const line=busViaduct08();
 const bus=layout.bus=group(13.63,0,18);
 // Continuous enamel shoulder and smoked glass band, recessed wheels, door seals.
 box(0,1.65,0,2.79,2.77,8.3,white,.66,bus);
 box(0,1.81,0,2.84,1.35,8.36,paint('#294756',.19,.48),.49,bus);
 box(0,.638,0,2.76,.287,8.198,paint('#454d51',.43,.61),.14,bus);
 box(0,3.053,.47,1.736,.183,4.201,paint('#b5bcb9',.473,.327),.083,bus);
 for(let s of [-1,1]){
  for(const y of [.788,1.191,2.451])box(s*1.399,y,0,.063,.03,7.368,'steel',.013,bus);
  for(let k=0;k<5;k++)box(s*1.42,2.18,k-2.5,.014,.044,.89,paint('#69919e',.196,.43),.006,bus);
  for(const x of [-.99,.99]){
   box(x,.954,4.135*s,.32,.106,.06,'chrome',.019,bus);
   box(x,.96,4.17*s,.22,.057,.02,s===1?'glow':'#b34233',.009,bus)
  }
  for(let k=0;k<8;k++)box(s*1.26,2.845,.09*k-2.43,.108,.069,.041,rail,.01,bus);
  for(let z of [-2.6,2.6]){
   cyl(s*1.478,.474,z,.334,.031,silver,.328,bus).rotation.z=PI/2;
   cyl(s*1.497,.474,z,.214,.022,white,.201,bus).rotation.z=PI/2
  }
 }
 for(let d of [-1,1]){box(0,1.02,4.118*d,2.22,.05,.08,'glow',.022,bus);
 for(let i=-3;i<=3;i++)box(d*1.414,1.83,i,.06,1.43,.073,silver,0,bus);
 for(let z of [-2.6,2.6])cyl(d*1.22,.474,z,.474,.49,'rubber',.474,bus).rotation.z=PI/2}
 // At grade for boarding. The vehicle reverses along the single-track
 // spur. Use the tangent of the guideway for the axle and the audio source.
 const shuttle=t=>{
  const a=t%28-14,d=Math.max(0,Math.abs(a)-3);
  const k=line(15+70.18*(.5-.5*Math.cos(PI*d/11)));
  if(bus.position.x!==k.x||bus.position.z!==k.z){
   bus.position.set(k.x,0,k.z);bus.rotation.y=k.heading;
   // Move even while outside the frame. A return pan must never show
   // a bus or its shadow frozen at the last audible position.
   layout.shuttleMoved=true;
  }
 };
 const area=new THREE.Sphere(v3(),4.87),frustum=new THREE.Frustum(),m=new THREE.Matrix4();
 layout.shuttleVisible=t=>{
  shuttle(t);
  camera.updateMatrixWorld();
  area.center.copy(bus.position);area.center.y=1.58;
  return frustum.setFromProjectionMatrix(m.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)).intersectsSphere(area)
 };
 motion(shuttle,bus);
 for(let x of [7.3,10.1]){box(x,1.61,14,.16,3.22,.16,silver,.046);block(x,14,.18,.18)}
 box(8.7,3.25,14,3.56,.15,5.32,white,.063);box(8.8,.48,14,1.4,.95,.6,white,.16);block(8.8,14,1.4,.6);
 box(7.198,2.39,14,.055,.165,.165,silver,.013);
 const clock=group(7.113,2.39,14);clock.rotation.y=-PI/2;
 cyl(0,0,0,.47,.12,silver,.47,clock).rotation.x=PI/2;cyl(0,0,.07,.42,.024,'porcelain',.42,clock).rotation.x=PI/2;
 for(let i=0;i<12;i++){let a=i*PI/6;box(.34*Math.sin(a),.34*Math.cos(a),.09,.022,.065,.01,dark,0,clock).rotation.z=-a}
 box(0,.15,.11,.02,.31,.024,dark,0,clock);box(-.09,-.05,.112,.231,.04,.024,dark,0,clock).rotation.z=.52;
 // Breakfast kiosk
 box(-8,1.85,15,5,3.7,5,white,.3);block(-8,15,5.02,5.02);
 for(let k=0;k<25;k++)box(-5.39,2.68,12.64+k*.196,1.49,.08,.088,'oak',.021);
 box(-5.24,2.62,15,1.56,.057,4.86,white);
 box(-5,2.58,15,.047,.038,4.62,'glow');
 box(-5.48,1.8,15,.19,2.15,4.69,'walnut',.06);box(-5.29,1.71,15,.32,1.6,4.05,dark,.1);
 for(let k=0;k<19;k++)box(-5.134,1.85,12.99+k*.225,.044,1.39,.017,'brass');
 box(-5.12,2.05,15,.056,.318,4.114,'walnut',.024);
 for(let k=0;k<4;k++)panel(-5.088,2.05,13.52+k*.98,.81,.23,['鲜 肉','笋 丁','豆 沙','素 菜'][k],'#e5d6a8','#17242b').rotation.y=PI/2;
 box(-5.2,.49,15,1.05,.98,4.34,'walnut',.07);block(-5.14,15,1.20,4.34);
 const battens=['#c69867','#cca778','#cc9c6a','#cca174'].map(c=>{
  const wood=matOf('oak').clone();wood.color.set(c);return wood
 });
 for(let k=0;k<54;k++)box(-4.635,.52,12.88+.08*k,.085,.856,.076,battens[(k*59+Math.floor(k/5))%4],.014);
 box(-4.617,.071,15,.093,.095,4.31,silver,.019);
 box(-4.602,.936,15,.067,.064,4.35,'brass',.012);
 box(-5.16,1,15,1.24,.064,4.56,'porcelain',.03);
 panel(-5.47,3.17,15,2.57,.41,'早　食　铺',dark,'#eee9de').rotation.y=PI/2;
 for(let i=0;i<6;i++){
  let z=13.45+i*.62;
  for(let j=0;j<=i%3;j++){
   const y=1.097+j*.134;
   cyl(-4.95,y-.014,z,.263,.103,'oak');
   for(let k of [-1,1])cyl(-4.95,y+.049*k,z,.27,.026,'#b37039',.27);
   cyl(-4.95,y+.061,z,.245,.007,'#d69c6a');
   for(let q=-1;q<=1;q++){
    const a=.64*q-.11;
    for(let t of [-.055,.055])box(-4.95+.269*Math.cos(a+t),y,z+.269*Math.sin(a+t),.012,.086,.006,'brass').rotation.y=-(a+t)
   }
  }
  shade(-4.95,z,.84,.74,1.034);
  let y=1.16+i%3*.134;
  for(let j=0;j<5;j++){
   const x=-4.95+.14*Math.cos(j*1.26),d=z+.14*Math.sin(j*1.26);
   oval(x,y+.045,d,.076,.057,.075,'#fff0c9');
   for(let n=0;n<9;n++){let a=j+n*.698;oval(x+.026*Math.sin(a),y+.088,d+.026*Math.cos(a),.015,.019,.031,'#fff1d2').rotation.y=a+.39}
  }
  const mist=group(-4.95,y+.07,z);
  for(let j=0;j<3;j++)mesh(new THREE.PlaneGeometry(.42,.66),new THREE.MeshBasicMaterial({map:cached(materials,'steam',()=>paintCanvas(64,128,c=>{c.scale(1,2);let g=c.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'#fff');g.addColorStop(1,'#fff0');c.fillStyle=g;c.fillRect(0,0,64,64)})),transparent:true,opacity:.3,side:THREE.DoubleSide,depthWrite:false}),Math.sin(j)*.035,j*.147,.07*Math.cos(j),mist).rotation.y=1.28;
  motion(t=>{let f=(t*.54+i*.32)%1;mist.position.y=y+.078+f*.57;mist.position.x=-4.95+.066*Math.sin(i+4*t);mist.children.forEach(o=>o.material.opacity=.31*(1-f))},mist);
 }
 light(-4.82,2.34,15,'#ffd397',4.21,3.98);
 for(let j of [-1,1]){
  box(-5.09,1.79,15+2.23*j,.43,1.574,.089,silver,.017);
  for(let k of [-1,1])box(8.7+k*1.634,2.961,14+j*2.34,.114,.468,.122,'steel',.028)
 }
 // Six independent portal frames. No life decisions are made here.
 for(let x of [-9,0,9]){
   box(x,1.58,27.37,1.3,3.16,.09,'glass');
 }
 box(0,.29,28.04,22,.59,.1,silver);
 // A glazed clerestory rises over the screens. The entire line of text
 // is visible from the station threshold as well as from the six portals.
 box(0,5.26,27.37,22.79,.194,2.56,white,.092);
 box(0,5.332,27.37,22.806,.049,2.572,silver,.017);
 box(0,4.27,27.43,22.6,1.92,1,white,.38);
 box(0,4.22,26.92,13.63,1.79,.2,dark,.09);
 if(stage===1||stage===3){
  layout.screenGroup=group();layout.screenGroup.userData.live=true;
  panel(0,4.79,26.792,4.44,.36,'你 们 可 以 留 下。','#fff8da',null,layout.screenGroup).rotation.y=PI;
  textures.lives.forEach((map,j)=>mesh(new THREE.PlaneGeometry(2.05,1.11),new THREE.MeshBasicMaterial({map,toneMapped:false}),j*2.132-5.33,3.999,26.803,layout.screenGroup).rotation.y=PI)
 }
 // Four synchronized leaves stack in two independent tracks inside each
 // side pocket. Real clear aperture is 1.648 x 2.100 above the 17 mm sill.
 layout.portals=[];
 for(let [j,x] of gates08.entries()){
  const pivot=group(x,0,27),portal={x,leaves:[]};
  layout.portals.push(portal);
  for(const d of [-1,1]){
   // Cavity x .824…1.315, z −.163…+.126. Both tracks are empty.
   box(d*1.406,1.62,.14,.182,3.24,.891,paint('#9d9888',.41,.34),.04,pivot);
   box(d*1.07,1.62,.395,.492,3.24,.538,white,.025,pivot);
   box(d*1.07,1.62,-.243,.492,3.24,.16,white,.015,pivot);
   for(let k=0;k<4;k++)box(d*(.948+.116*k),1.64,-.342,.048,3.28,.053,k?'ivory':'steel',.009,pivot);
   box(d*.844,1.506,-.352,.04,2.988,.055,'brass',.01,pivot);
   box(d*.86,1.51,.153,.066,3,.044,'steel',.007,pivot);
  }
  box(0,2.968,-.329,1.958,.081,.478,'steel',.037,pivot);
  box(0,2.922,-.445,1.592,.015,.063,'glow',0,pivot);
  box(0,.008,-.248,1.646,.018,.64,'steel',.005,pivot);
  box(0,3.15,0,1.89,.34,.49,white,.072,pivot);
  box(0,2.517,-.087,1.647,.800,.433,white,.024,pivot);
  box(0,2.139,-.309,1.648,.044,.054,'steel',.005,pivot);
  box(0,2.524,-.312,1.545,.643,.035,colors08[j],.017,pivot);
  block(x,27,1.648,.649,2.117,3.32);
  for(const d of [-1,1])for(const front of [true,false]){
   const from=front?.21:.622,z=front?-.071:.046;
   const leaf=group(d*from,1.067,z,pivot);
   const skin=box(0,0,0,.415,2.091,.076,colors08[j],.014,leaf);
   box(-d*.203,0,0,.011,2.088,.078,'steel',.004,leaf);
   if(front){
    box(-d*.128,-.047,-.044,.043,.335,.012,'steel',.005,leaf);
    box(-d*.128,-.047,-.051,.023,.307,.008,'black',.003,leaf)
   }
   portal.leaves.push({leaf,skin,front,d,from});
   if(stage>=2)motion(t=>{
    const k=clamp(t/.95,0,1),u=k*k*(3-2*k);
    leaf.position.x=d*(from+(1.071-from)*u)
   },leaf)
  }
  box(0,1.5,.959,1.79,3,.051,'steel',0,pivot);
  if(stage>=2){
   const frame=mesh(new THREE.PlaneGeometry(1.75,2.955),new THREE.MeshBasicMaterial({map:textures.lives[j],toneMapped:false}),0,1.49,.893,pivot);
   frame.rotation.y=PI;
   const pic=textures.lives[j].clone();pic.repeat.x=.335;pic.offset.x=.3325;pic.needsUpdate=true;
   frame.material.map=pic;frame.material.addEventListener('dispose',()=>pic.dispose());
  }
  for(let a of [-1,1])box(a*.858,1.489,.5,.049,2.985,.95,white,0,pivot);
  const icons=['饭厅','跑道','发布厅','卧室','裁衣','海岸'];
  panel(x,3.16,26.74,1.15,.271,icons[j],dark,'#ece9e2').rotation.y=PI;
 }
 if(stage<2)block(0,27.2,22,1.12);
 else{
  block(0,28.03,22,.27);
  for(const s of [-1,1])block(gates08[selected]+s*13.68,27.365,26,1.45)
 }
}

// The canopy, street, guideway and three cars share a single apron.
// Rounded deck edges have thickness, with a marine-alloy rub rail.
function terminalShell08(){
 const milk=paint('#e9e6df',.42,.18),edge=satin08(),welt=paint('#766f64',.34,.68);
 const opal=paint('#e8e6de',.418,.13);
 const pow=(s,e)=>Math.sign(s)*Math.abs(s)**e;
 function shell(x,z,w,d,section,mat){
  return surface08(160,section.length-1,(u,v)=>{
   const t=u*2*PI,[scale,y]=section[Math.round(v*(section.length-1))];
   return [x+w*scale*pow(Math.cos(t),.30),y,z+d*scale*pow(Math.sin(t),.30)]
  },mat)
 }
 // Wide spoon-shaped hull under the rails and the eastern side apron.
 layout.apron=[];
 const body=(profile,m)=>layout.apron.push(shell(5.3,14.02,19.2,17.213,profile,m));
 body([[0,-1.63],[.61,-1.61],[.82,-1.437],[.92,-1.186],[.977,-.69],[.998,-.348],[1,-.225]],opal);
 body([[1,-.225],[1,-.155],[.998,-.133],[.985,-.133]],edge);
 body([[.998,-.134],[.996,-.074],[.989,-.052],[.68,-.049],[0,-.049]],milk);
 body([[.997,-.308],[.9995,-.29],[1,-.246],[1,-.226]],welt);
 // A continuous swept support flares into the plenum. The stone core
 // gradually recedes into the cloud bank below the station.
 const base=matOf('ivory').clone();base.userData.below=true;
 base.color.set('#a7b2c0');base.roughness=.509;
 surface08(104,64,(u,v)=>{
   const t=2*PI*u,h=49*v*v,r=Math.pow(1+h*.335,-1.82);
   const reach=1.277*(h-3.53*(1-Math.exp(-h/3.53)));
   return [3+.115*h+(3.42+8.4*r)*Math.cos(t),-1.05-h,
     13.8+reach+(3.52+10.87*r)*Math.sin(t)]
 },base);
 // The crest is a curved, closed blade. Both sides share the same rolled
 // lip. A concave western face folds into a narrow return toward the crown.
 const crest=paint('#d1d6dd',.47,.191);
 surface08(156,112,(u,f)=>{
   const a=2*PI*u,v=Math.sin(f*PI*.5),r=1-v,taper=Math.cos(f*PI*.5);
   const d=Math.sin(a),c=Math.cos(a);
   const width=6.37*r**5.05+1.355*r**1.5+1.01*taper;
   const depth=7.45*r**5.16+1.129*r**1.73+.82*taper;
   const curl=1.39*taper*(1-r**8);
   const x=c*width+curl*(Math.tanh(2.23*(.092-d))*.78+.128*d*d);
   const z=d*depth+1.04*v-1.12*taper*r-.288*c*taper;
   return [x,4.727+15.54*v,13.32+z]
 },crest);
  // A sun screen follows the west edge of the arcade. The insulated
 // spandrel hides the back of the kiosk, not the view across the street.
 const pearl=paint('#e6e3db',.458,.134),flute=paint('#b4afa5',.401,.611);
 const reveal=paint('#544f46',.516,.493),tint=paint('#6a6d70',.275,.53);
 box(-11.405,3.744,18.318,1.15,.433,19.72,pearl,.193);
 box(-11.643,3.887,18.31,1.298,.054,19.79,edge,.026);
 box(-11.355,4.022,18.31,1.258,.266,19.65,pearl,.121);
 box(-11.285,4.266,18.31,.486,.375,19.53,milk,.139);
 box(-11.929,3.571,18.318,.045,.061,19.356,flute,.019);
 const front=-11.361;
 for(const side of [-1,1]){
  box(front,1.804,15.331+side*2.914,.322,3.648,.382,pearl,.064);
  box(front,1.761,15.331+side*2.757,.338,3.551,.043,flute,.014)
 }
 const pitch=.913,top=3.039,baseY=.057;
 for(let j=0;j<6;j++){
  const z=15.331+(j-2.5)*pitch;
  const center=(top+baseY)/2,h=top-baseY;
  box(front,3.365,z,.324,.653,pitch-.002,pearl,.008);
  box(front,.006,z,.315,.102,pitch-.002,flute,.007);
  box(front+.073,center,z,.086,h,pitch-.093,reveal,.012);
  box(front+.025,center,z,.034,h-.08,pitch-.137,tint,.011);
  for(const sign of [-1,1]){
   box(front,center,z+sign*(pitch-.092)/2,.302,h,.091,pearl,.011);
   box(front-.104,center,z+sign*(pitch-.196)/2,.06,h-.067,.027,edge,.007)
  }
 }
 // Return wall and parapet continue around the west end of the six portals.
 box(front,1.806,23.237,.326,3.686,9.612,pearl,.114);
 for(let k=0;k<6;k++)box(front-.163,1.783,18.563+1.571*k,.007,3.39,.008,flute);
 box(front-.147,.041,23.315,.073,.122,9.29,edge,.011);
 const roof=(profile,m)=>shell(0,13.22,11.94,8.32,profile,m);
 const sill=19.683;
 for(let i=-6;i<=6;i++){
  const x=i*1.676;
  const pane=lowIron08();pane.opacity=.247;
  const rooflet=box(x,4.83,22.983,1.655,.034,6.73,pane);
  rooflet.rotation.x=-.1322;
 }
 for(let i=-7;i<7;i++){
  const x=(i+.5)*1.676;
  box(x,4.83,22.983,.034,.125,6.73,edge,.01).rotation.x=-.1322;
 }
 box(0,4.39,sill,22.32,.212,.194,edge,.064);
 for(const x of [-11.114,11.114]){
  box(x,4.828,22.983,.138,.225,6.789,milk,.071).rotation.x=-.1322;
  box(x,4.766,22.983,.145,.039,6.79,edge,.012).rotation.x=-.1322;
 }
 for(const x of [-6.53,-2.43,2.43,6.53]){
  box(x,4.261,14.35,.111,.062,9.32,edge,.023);
  box(x,4.228,14.35,.059,.012,9.214,'glow',.005)
 }
 roof([[0,4.279],[.77,4.28],[.9,4.309],[.993,4.51],[1,4.596]],milk);
 roof([[1,4.596],[1,4.683],[.999,4.717]],edge);
 roof([[.999,4.717],[.996,4.77],[.966,4.803],[.79,4.881],[.28,4.91],[0,4.912]],milk);
 for(const side of [-1,1]){
  // The street can still be seen through the screened arcade. All
  // uprights stay outside its existing safety rail and circulation.
  for(let j=0;j<=9;j++){
   const z=9.7+j*1.604;
   const rise=Math.max(0,z-sill)*.133;
   box(side*11.114,2.14+rise*.5,z,.119,4.39+rise,.065,edge,.012);
   if(j===9)continue;
   const glass=matOf('glass').clone();glass.opacity=.27;
   box(side*11.114,2.14+rise*.5,z+.802,.024,4.39+rise,1.539,glass);
  }
 }
}
// A reversing electric shuttle serves the sole stop. One analytic curve
// is used for the deck, recess, kerbs and bus heading, in arc metres.
function busViaduct08(){
 const R=11,s0=20.5,L=.5*PI*R;
 function axis(s,offset=0){
  const d=s-s0,heading=clamp(d/R,0,PI*.5),x=13.61+R-(R-offset)*Math.cos(heading)+Math.max(0,d-L);
  return {x,z:s0+Math.min(0,d)+(R-offset)*Math.sin(heading),heading}
 }
 const base=matOf('ivory').clone();base.userData.below=true;
 const alloy=satin08(),curb=paint('#ebe5da',.52,.16);
 function strip(a,b,y,h,mat){
  const section=[[a,y],[b,y],[b,y-h],[a,y-h],[a,y]];
  surface08(102,4,(u,v)=>{
   const [d,height]=section[Math.round(v*4)],p=axis(7.1+u*87,d);
   return [p.x,height,p.z]
  },mat)
 }
 strip(-2.25,2.25,0,.453,'#787777');
 strip(-2.14,2.14,-.445,.568,curb);
 for(const sign of [-1,1]){
  strip(sign*2.083,sign*2.223,.131,.141,curb);
  strip(sign*1.532,sign*1.694,.001,.013,alloy);
  strip(sign*2.137,sign*2.166,-.616,.079,alloy)
 }
 for(const s of [41,59,77,93.8]){
  const p=axis(s);
  cyl(p.x,-34.52,p.z,.75,67.16,base,1.02);
  cyl(p.x,-1.45,p.z,1.02,.91,curb,1.77)
 }
 box(11.2,-.185,14,.96,.352,5.25,'steel',.035);
 for(const s of [7.15,94.04]){
  const p=axis(s);
  box(p.x,-.404,p.z,4.52,1.21,.18,curb,.046).rotation.y=p.heading
 }
 return axis
}
