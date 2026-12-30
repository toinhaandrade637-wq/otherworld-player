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
 surface08(80,32,(s,t)=>{let a=s*PI*2,k=r+(R-r)*Math.pow(t,4.2)+.36*Math.pow(1-t,8);
 return [Math.sin(a)*k,h*(1-Math.pow(1-t,1.65)),Math.cos(a)*k]},paint('#faf6ee',.215,.29),f);
 cyl(0,.048,0,r+.36,.096,'chrome',r+.36,f);
 cyl(0,h+.15,0,R+.06,.31,'ivory',R+.06,f);
 cyl(0,h+.04,0,R+.08,.09,'steel',R+.08,f);
 const satin=satin08();
 for(let t of [.04,.48,.82,.975]){
  const v=h*(1-Math.pow(1-t,1.65)),w=r+(R-r)*Math.pow(t,4.2)+.36*Math.pow(1-t,8);
  cyl(0,v,0,w+.016,.018,satin,w+.021,f)
 }
 for(let q=0;q<14;q++){
  const a=2*PI*q/14;
  path08(Array.from({length:19},(_,i)=>{let t=i/18,w=r+(R-r)*Math.pow(t,4.2)+.36*Math.pow(1-t,8);
   return [w*Math.sin(a),h*(1-Math.pow(1-t,1.65)),w*Math.cos(a)]}),.005,satin,f)
 }cyl(0,h+.1,0,R+.085,.026,'glow',R+.085,f);
 shade(0,0,4*r,4*r,.002,f);return f
}
function station(stage=0,selected=0,people=false){
 room({bounds:[-10.9,10.9,-7.17,28.05],start:[-6.12,1.54,6.55,-1.25,1.53,-3.3],
 shots:[['云海站台',5.74,1.56,7.06,3.91,1.58,-5.18],['空列车',-4.97,1.319,-5.34,3.5,1.16,-5.32],['车门内侧',0,1.57,-5.98,0,1.32,5.5],['钥匙与长椅',3.583,.715,-.13,3.4,.463,-.51],['车站外观',-30.7,3.1,-14.6,0,4.59,6.83],['无人街',-3.08,1.76,10.31,1.4,2.4,23.54],['蒸笼',-4.185,1.64,14.48,-5.21,1.295,15.471],['六段生活',.1,1.64,18.6,0,2.37,27.8],['入口全貌',-12,14,14,.2,1,22]],sky:'day',ambient:.863,intensity:3.18,sun:[-18,10.8,-8.3],span:48});
 scene.fog=new THREE.FogExp2('#c7d9e5',.0103);
 scene.backgroundIntensity=.822;
 scene.environmentIntensity=.68;
 light(0,2.36,-5.29,'#ffdfae',5.3,6.88);
 layout.terminal=true;layout.gateDelay=stage===2?.95:0;
 sun.target.position.z=9;sun.position.z+=9;
 const metal='steel',white='ivory',dark='#27363c',tile=matOf('concrete').clone(),warm=paint('#f5eee1',.24,.18);
 tile.roughness=.39;tile.metalness=.095;tile.color.set(0xefe5d4);
 tile.normalScale.setScalar(.118);tile.map=null;tile.roughness=.386;
 const boards=['#ddd8ce','#d4cfc5','#d4d2ce','#dbd7d2'].map(c=>{
  const m=tile.clone();m.color.set(c);return m
 });
 // Tapered terminal and support mast. The platform is independent of the open vestibule.
 box(0,-.48,12.5,22.16,.90,31.4,white,.43);box(0,-.52,12.5,22.2,.084,31.3,metal,.04);
 for(let x=-10;x<11;x+=2)for(let z=-2.1;z<28;z+=2)box(x,-.017,z,1.993,.034,1.993,boards[Math.abs((x*19+Math.round(z*10)*3)%7)%4],.006);
 for(const x of [-10.95,10.95]){
  box(x,.56,12.46,.05,1.12,31.05,'glass');box(x,1.12,12.46,.043,.056,31.05,metal);
  for(let z=-3;z<28;z+=2)box(x,.52,z,.036,1.06,.035,metal)
 }
 for(let x of [-8,8]){
  flare08(x,4.6,1.02,4.28,6.12);block(x,4.6,2.9,2.9);
  for(let j=0;j<13;j++){let a=j*2*PI/13;cyl(x+Math.cos(a)*4.83,4.23,4.6+Math.sin(a)*4.83,.077,.04,'glow')}
 }
 box(0,4.49,7.143,11.59,.272,4.7,white,.118);
 for(let i=-20;i<=20;i++)box(i*.214,4.249,7.08,.038,.18,3.82,i%11?'steel':'glow',.013);
 for(let x of [-4.95,4.95]){box(x,2.07,8.6,5.15,4.14,.055,'glass');block(x,8.6,5.15,.11);for(let k=-2.5;k<=2.55;k+=1.25)box(x+k,2.1,8.6,.05,4.2,.12,metal)}
 for(let x of [-9.28,9.28])block(x,8.6,3.55,.12),box(x,2,8.6,3.6,4,.1,white);
 box(0,3.62,8.58,4.93,1.16,.22,white);panel(0,3.58,8.444,3.76,.65,'第 零 号 世 界',dark,'#eeeae2').rotation.y=PI;
 for(let x of [-2.35,2.35])box(x,1.57,8.6,.12,3.14,.22,'chrome',.03);
 surface08(96,56,(u,v)=>{let a=2*PI*u,r=.24+7.8*Math.pow(1-v,6)+1.1*Math.pow(1-v,1.6);
 return [Math.cos(a)*r,4.65+15*v,8+Math.sin(a)*r*.46]},white);
 surface08(88,26,(u,v)=>{let a=2*PI*u,r=1.3+7*Math.pow(1-v,6);return [Math.cos(a)*r+v*v*18,-.83-39*v,9+Math.sin(a)*r]},white);
 // Sealed glazed car, passenger sill at y = 0. Only the central pair opens onto the bridge.
 const Z=-5.35,X=5.1;
 box(0,-.014,Z,10.27,.026,3.94,paint('#e9dfcf',.28,.22));
 box(0,-.161,Z,11.09,.314,3.93,white,.154);
 const profile=[[.02,-.61],[.95,-.59],[1.55,-.45],[1.88,-.2],[1.965,.12],[1.999,.3],[2.025,.44],[2.055,1],[2.04,1.65],[1.965,2.14],[1.85,2.37],[1.64,2.56],[1.32,2.7],[.98,2.785],[.52,2.85],[0,2.87]];
 trainTrim08(Z,X,profile);
 const point=(k,a,s)=>[s*(X+Math.sin(a)*profile[k][0]),profile[k][1],Z+Math.cos(a)*profile[k][0]];
 for(let k=0;k<profile.length-1;k++){
  const glass=k>=6&&k<10,m=glass?'glass':[4,5,10,11].includes(k)?'steel':white;
  for(let side of [-1,1]){
   surface08(36,1,(u,v)=>point(k+v,u*PI,side),m);
   let line=(a,b)=>surface08(1,1,(u,v)=>[a+(b-a)*u,profile[k+v][1],Z+side*profile[k+v][0]],m);
   if(side===1&&k>2&&k<10){line(-X,-.97);line(.97,X)}else line(-X,X);
   if([4,6,10,12].includes(k))path08(Array.from({length:28},(_,j)=>point(k,PI*j/27,side)),.014,k===4?'glow':'chrome');
  }
 }
 for(const side of [-1,1]){
  for(let x of [-5.1,-3.1,-.985,.985,3.1,5.1]){
   path08(profile.slice(5,13).map(([r,y])=>[x,y,Z+side*r]),.047,metal);
   path08(profile.slice(5,13).map(([r,y])=>[x,y,Z+side*(r-.07)]),.036,white)
  }
  box(0,2.61,Z+side*.96,9.94,.04,.073,'glow',.018);
  box(0,2.74,Z+side*.93,10.2,.226,.18,white,.07);
  for(let i=0;i<3;i++){
   let x=side*(2+i*1.25);
   for(let sign of [-1,1]){terminalChair(x,Z+1.35*sign,sign===1?PI:0,true);block(x,Z+1.35*sign,.89,.82)}
  }
  // Doors ride to the exterior, preventing a leaf from sweeping through a seat.
  let leaf=group(side*.49,0,-3.23);
  box(0,1.16,0,.959,2.28,.052,'glass',.02,leaf);
  for(let u of [-.45,.45])box(u,1.16,0,.058,2.31,.088,metal,.018,leaf);
  for(let y of [.18,2.196])box(0,y,0,.96,y>1?.16:.32,.075,white,.025,leaf);
  box(0,1.075,0,.93,.048,.076,metal,0,leaf);
  motion(t=>{leaf.position.x=side*(.48+.99*(stage>0?1:clamp(t/.98,0,1)))},leaf);
  block(side*5.98,-3.2,10.04,.17);
  block(side*8.43,-5.41,5,4.25);
  for(let i=0;i<3;i++)terminalChair(side*(2.64+.76*i),-.59,0);
  box(side*3.4,.32,-.59,2.15,.106,.118,metal,.026);block(side*3.4,-.59,2.32,.81);
  box(side*5.97,.008,-2.79,10,.012,.14,'steel');box(side*5.97,.021,-2.76,10,.01,.029,'glow')
 }
 block(0,-7.25,13,.23);
 box(0,-.066,-3.2,1.95,.132,.73,'steel',.015);
 for(let side of [-1,1])for(let i=0;i<35;i++){
  const x=side*(1.141+i*.277);box(x,.004,-2.573,.202,.009,.042,satin08());
  for(let d of [-1,1])cyl(x+.07*d,.006,-2.687,.019,.013,'steel')
 }
 for(let i=-7;i<=7;i++)box(i*.127,.005,-3.17,.016,.008,.56,'rubber');
 for(let j of [-1,1]){box(j*5.18,1.18,Z,.04,2.36,3.79,'glass');block(j*5.18,Z,.08,3.79);for(let q of [-.49,.49])box(j*5.18,1.2,Z+q,.046,2.43,.058,'steel');box(j*5.8,.56,Z,.6,1.07,1.88,metal,.18);box(j*5.76,1.12,Z,.43,.09,1.57,dark,.035)}
 for(let side of [-1,1]){
  for(let k of [5,10])for(let d of [-1,1])box(d*3.035,profile[k][1],Z+side*profile[k][0],4.13,.039,.042,'chrome');
  for(let j=0;j<6;j++){
   let x=side*(1.52+j*.635);
   box(x,2.42,Z,.55,.024,.037,metal);
   rod([x,2.44,Z+.61],[x,2.23,Z+.61],.015,metal);
   const ring=mesh(new THREE.TorusGeometry(.094,.012,8,24),j%3?'ivory':'orange',x,2.14,Z+.61);
  }
  rod([side*.96,.34,-3.55],[side*.96,2.27,-3.55],.023,metal);
  box(0,2.445,Z+side*.61,10.12,.08,.074,metal,.018);
  for(let x of [-4.55,-2.51,2.51,4.55])rod([x,2.46,Z+side*.61],[x,2.76,Z+side*.61],.019,metal);
 }
 for(let s of [-1,1]){
  for(let i=0;i<7;i++)box(s*5.7,1.171,Z+(i-3)*.15,.14,.025,.074,i===2?'orange':'glow',.008);
  box(s*5.76,.74,Z,.579,.545,1.91,white,.076);
  for(let i=0;i<3;i++)box(s*5.8,1.122,Z+.31*i,.07,.076,.1,metal,.022);
 }
 box(-.01,2.49,-3.477,1.87,.257,.12,dark,.055);
 panel(0,2.49,-3.405,1.48,.163,'第 零 号 世 界','#ffe7b8',dark);
 const key=prop(7,3.4,.451,-.49);shade(3.4,-.49,.24,.154,.446);
 if(people&&stage===0)for(let [j,x,z] of [[1,-3,1],[2,-2.5,-2.31],[3,1.3,-2],[4,-4.33,1.2],[5,2.14,1.03],[6,4.13,.93]]){actor(j,x,z,Math.atan2(-x,1-z));block(x,z,.47,.37)}
 if(stage===0)target(3.4,.456,-.49,3.4,.19);
 else if(stage===1)target(0,1.57,19.65,0,18.85);
 else target(gates08[selected],1.23,26.7,gates08[selected],25.9);
 city08(stage,selected);
 glazedFloor08(0,12.48,21.94,30.92,.247);
}
function city08(stage,selected){
 // Quiet transit stop and automated shop. Passenger lane is separated by the glazed edge.
 const white='ivory',dark='#1c3039',rail='#60808b',silver='steel';
 district08();
 for(let side of [-1,1]){
  box(side*8.56,.29,20.5,3.51,.61,2.8,white,.27);block(side*8.56,20.5,3.52,2.8);
  for(let q=0;q<18;q++){
   let a=q*2.4;rod([side*8.5,.55,20.5],[side*8.5+Math.cos(a)*1.26,.88+.26*Math.sin(5*a),20.5+Math.sin(a)],.071,q%2?'#7c9569':'#4a7854')
  }
  cyl(side*8.56,1.72,20.5,.12,2.48,'walnut',.075);
  for(let j=0;j<19;j++){
   const X=side*8.56+Math.sin(j*2.4)*1.02,Y=3.13+Math.cos(j*1.36)*.56,Z=20.5+Math.cos(j*2.4)*1.08;
   rod([side*8.56,1.98,20.5],[X,Y,Z],.037,'walnut');
   for(let k=0;k<19;k++){
    const u=k*2.4,r=.62*Math.sqrt(k/19);
    const leaf=mesh(cached(geoCache,'leaves',()=>new THREE.IcosahedronGeometry(1,0)),['#738853','#365947','#a1a951','#486749'][k%4],X+Math.sin(u)*r,Y+.18*Math.sin(k*1.57),Z+Math.cos(u)*r);
    leaf.scale.set(.39,.23,.36);leaf.rotation.set(.4,u,.2);
   }
  }
  box(side*10.97,2.17,27.6,.42,4.34,.67,white,.18);
  for(let i=0;i<5;i++)box(side*(.13+i*.065),.006,16.7,.021,.01,16.35,silver);
 }
 // Bus decelerates, stops and departs on a dedicated guideway.
 box(13.61,-.22,49,4.5,.38,84,'#56636b');for(let x of [12.2,15.1])box(x,-.01,49,.13,.04,84,white);
 const bus=group(13.63,0,18);
 box(0,1.65,0,2.79,2.77,8.3,white,.66,bus);box(0,1.81,0,2.84,1.35,8.36,paint('#294756',.19,.48),.49,bus);
 for(let d of [-1,1]){box(0,1.02,4.118*d,2.22,.05,.08,'glow',.022,bus);
 for(let i=-3;i<=3;i++)box(d*1.414,1.83,i,.06,1.43,.073,silver,0,bus);
 for(let z of [-2.6,2.6])cyl(d*1.22,.474,z,.474,.49,'rubber',.474,bus).rotation.z=PI/2}
 motion(t=>{let a=t%28-14;bus.position.z=15+Math.max(0,Math.abs(a)-3)**2*.58},bus);
 for(let x of [7.3,10.1]){box(x,1.61,14,.16,3.22,.16,silver,.046);block(x,14,.18,.18)}
 box(8.7,3.25,14,3.56,.15,5.32,white,.063);box(8.8,.48,14,1.4,.95,.6,white,.16);block(8.8,14,1.4,.6);
 const clock=group(7.34,2.39,14.15);clock.rotation.y=-PI/2;
 cyl(0,0,0,.47,.12,silver,.47,clock).rotation.x=PI/2;cyl(0,0,.07,.42,.024,'porcelain',.42,clock).rotation.x=PI/2;
 for(let i=0;i<12;i++){let a=i*PI/6;box(.34*Math.sin(a),.34*Math.cos(a),.09,.022,.065,.01,dark,0,clock).rotation.z=-a}
 box(0,.15,.11,.02,.31,.024,dark,0,clock);box(-.09,-.05,.112,.231,.04,.024,dark,0,clock).rotation.z=.52;
 // Breakfast kiosk
 box(-8,1.85,15,5,3.7,5,white,.3);block(-8,15,5.02,5.02);
 for(let k=0;k<25;k++)box(-5.39,2.68,12.64+k*.196,1.49,.08,.088,'oak',.021);
 box(-5.24,2.62,15,1.56,.057,4.86,white);
 box(-5,2.58,15,.047,.038,4.62,'glow');
 box(-5.48,1.8,15,.19,2.15,4.69,'walnut',.06);box(-5.29,1.71,15,.32,1.6,4.05,dark,.1);
 for(let k=0;k<19;k++)box(-5.11,1.85,12.99+k*.225,.043,1.39,.017,'brass');
 for(let k=0;k<4;k++)panel(-5.095,2.05,13.52+k*.98,.81,.23,['鲜 肉','笋 丁','豆 沙','素 菜'][k],'#e5d6a8','#17242b').rotation.y=PI/2;
 box(-5.16,.49,15,1.13,.98,4.34,'oak',.07);block(-5.16,15,1.13,4.34);box(-5.16,1,15,1.24,.064,4.56,'porcelain',.03);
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
 for(let k=0;k<4;k++)box(0,5.37+k*.109,27.37,22.8-k*.46,.06,2.56-k*.32,silver,.026);
 box(0,4.27,27.43,22.6,1.92,1,white,.38);
 box(0,4.22,26.92,13.63,1.79,.2,dark,.09);
 if(stage===1||stage===3){
  panel(0,4.79,26.792,4.44,.36,'你 们 可 以 留 下。','#fff8da',null).rotation.y=PI;
  textures.lives.forEach((map,j)=>mesh(new THREE.PlaneGeometry(2.05,1.11),new THREE.MeshBasicMaterial({map,toneMapped:false}),5.33-j*2.132,3.999,26.803).rotation.y=PI)
 }
 for(let [j,x] of gates08.entries()){
  const pivot=group(x,0,27);
  for(let s of [-1,1]){
   box(s*1.231,1.62,.335,.54,3.24,.65,paint('#9d9888',.41,.34),.059,pivot);
   for(let k=0;k<4;k++)box(s*(1.087+.116*k),1.64,-.076,.048,3.28,.194,k?'ivory':'steel',.018,pivot);
   box(s*.843,1.506,-.183,.04,2.988,.055,'brass',.01,pivot)
  }
  box(0,2.968,-.329,1.958,.081,.478,'steel',.037,pivot);
  box(0,2.922,-.445,1.592,.015,.063,'glow',0,pivot);
  box(0,.008,-.278,1.67,.018,.373,'steel',0,pivot);
  for(let d of [-1,1])box(d*.951,1.66,0,.211,3.34,.48,white,.061,pivot);
  box(0,3.15,0,1.89,.34,.49,white,.072,pivot);
  for(let d of [-1,1]){let leaf=group(d*.42,1.49,0,pivot);box(0,0,0,.83,2.98,.118,colors08[j],.03,leaf);
   box(-d*.345,-.18,-.085,.036,.62,.086,'chrome',.017,leaf);
   if(stage>=2)motion(t=>{leaf.position.x=d*(.42+.70*clamp(t/.95,0,1))},leaf)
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
