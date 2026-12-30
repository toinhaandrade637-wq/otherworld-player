// Six places and six unlabelled door bays. All apertures use the same floor datum.
const doorX=[-5.75,-3.45,-1.15,1.15,3.45,5.75];
function classroom(state,preview=false,blocking=false){
 const {who=0,act='choice',marks=[],doors=[],choices=[],passed=[]}=state,
  closing=['teacher','withdraw','closing','observation','end'].includes(act),
  day=preview&&state.day,showDoors=preview?!day:choices.filter(Boolean).length===6;
 // At the first return the joints are visible. Door hardware only appears after all six choices.
 const seats=[[-2.58,-.40],[0,-.40],[2.58,-.40],[-2.58,2.02],[0,2.02],[2.58,2.02]];
 const lastShot=preview?(day?['弧背课椅',-3.64,1.06,3.12,-2.21,.69,2.16]:['六扇归途门',0,blocking?1.69:1.49,2.61,0,1.64,-5.23]):
  who===6?['第七行',.1,1.47,-2.27,.1,1,-2.56]:['个人门位',doorX[who]-.34,1.48,-3.14,doorX[who],1.13,-5.2];
 room({bounds:[-7.05,7.05,-5.18,5.66],start:[-1.8,1.6,4.99,0,1.85,-4.9],shots:[
  ['教室全景',-1.46,1.63,5.536,.32,1.492,-4.95],['六个座位',5.68,2.117,4.021,-.952,.984,.271],
  ['讲台反打',.7,1.65,-4.32,.18,1.13,1.39],[showDoors?'红笔与点名册':'讲台',.04,1.481,-2.23,0,1,-2.67],
  ['第七个位置',-2.07,1.44,.144,1.03,1.82,-3.335],lastShot
 ],sky:day?'day':'night',sun:day?[-14,4.75,-5]:[-10,5,-2],span:19,ambient:day?.82:1.02,intensity:day?4.05:1.32});
 layout.desks=seats;
 scene.backgroundIntensity=day?1.27:.973;
 scene.environmentIntensity=day?.76:.46;
 if(day)scene.fog=new THREE.FogExp2('#fff4e8',.018);
 const white='ivory',alloy='steel',pale=paint('#dedcdc',.45,.145),blue=paint('#484849',.728);
 const pearl=paint('#efece5',.386,.071),seal=paint('#615e57',.413,.39),edge=satin08(),porous=paint('#eee9df',.79,.02);
 // The walls receive soft indirect occlusion from the slab and cove.
 function wallFalloff(x,y,z,width,height,top=false,alpha=.21,parent=world){
  const m=cached(materials,'joint-ao'+alpha,()=>{
   const map=paintCanvas(2,128,(c,w,h)=>{
    let grad=c.createLinearGradient(0,0,0,h);
    for(let t of [0,.3,.56,.81,1])grad.addColorStop(t,'rgba(38,28,23,'+Math.pow(t,3)+')');
    c.fillStyle=grad;c.fillRect(0,0,w,h)
   });
   return new THREE.MeshBasicMaterial({map,opacity:alpha,transparent:true,depthWrite:false})
  });
  const plane=mesh(new THREE.PlaneGeometry(width,height),m,x,y,z,parent);
  if(top)plane.rotation.z=PI;
  return plane;
 }
 // Suspended diffusers and rounded recessed ceiling coffers.
 box(0,4.642,.24,15.2,.38,12.31,white,.165);
 box(0,4.348,.22,.832,.21,11.16,pearl,.096);
 for(const side of [-1,1]){
  surface08(20,2,(u,v)=>{
   const ang=u*PI/2;
   return [side*(5.17+1.87*Math.sin(ang)),3.465+.96*Math.cos(ang),v*11.08-5.31]
  },porous);
  for(const [s,x] of [[-1,.693],[1,5.124]]){
   box(side*x,4.406,.09,.205,.11,9.67,pearl,.054);
   box(side*(x-s*.075),4.408,.09,.036,.025,9.153,'glow',.012)
  }
  for(const end of [-1,1]){
   const z=.09+end*4.606;
   box(2.904*side,4.399,z,4.567,.113,.251,pearl,.057);
   box(2.904*side,4.366,z-end*.113,4.303,.029,.045,'glow',.014);
   for(const [s,x] of [[-1,.693],[1,5.124]]){
    const curve=r=>Array.from({length:12},(_,k)=>[side*(x+s*(Math.sin(k*PI/22)*r-.552)),4.365,z+end*(Math.cos(k*PI/22)*r-.552)]);
    path08(curve(.527),.04,white);path08(curve(.478),.014,'glow')
   }
  }
  for(let i=0;i<3;i++){
   const a=group(2.61*side,3.692,(i-1)*3.03-.09);
   for(const j of [-1,1]){
    cyl(0,.41,j*.595,.006,.697,edge,.006,a);
    cyl(0,.748,j*.595,.047,.023,pearl,.047,a)
   }
   box(0,.05,0,.569,.081,1.791,pearl,.04,a);
   box(0,.027,0,.562,.019,1.772,edge,.009,a);
   box(0,.009,0,.497,.025,1.706,'glow',.012,a);
   if(!day)light(2.61*side,3.55,(i-1)*3.03-.09,'#ffeed6',7.2,8.7)
  }
 }
 if(day){
  // Sun bounce from the window and spill from the pale limestone under the lectern.
  light(-4.74,2.12,-2.90,'#fff2da',12.3,9.9);
  light(-1.39,.59,-2.17,'#fff3d6',8.31,7.22);
  light(4.46,3.61,-3.37,'#ecf5ff',4.23,6.53)
 }else light(0,3.88,-3.32,'#ffedd7',10.1,8);
 // Separate glass, gasket, reveal and sill. Thin clear panes keep the left-hand sky legible.
 const floor=matOf('concrete').clone();floor.map=null;floor.normalScale.setScalar(.14);
 floor.roughness=.476;floor.metalness=.068;floor.color.set(0xe2ded6);
 box(0,-.172,.2,15,.31,11.93,pale,.14);
 for(let i=-4;i<=4;i++)for(let j=-3;j<=3;j++)box(i*1.61,-.021,.22+j*1.60,1.607,.042,1.597,floor,.003);
 glazedFloor08(0,.2,13.78,10.825,.27);
 for(const side of [-1,1]){
  const sheet=matOf('glass').clone();sheet.opacity=side===-1?.07:.38;sheet.color.set(0x9bb8c6);
  function curve(t){return side*(7.128-.498*Math.pow(Math.abs(t*2-1),5))}
  for(let k=0;k<=6;k++){
   const z=-5.23+1.82*k,rail=Array.from({length:27},(_,i)=>[curve(i/26),i/26*4.46,z]);
   path08(rail,k===0||k===6?.095:.025,edge);
   if(k<6){
    surface08(2,26,(s,t)=>[curve(t),4.46*t,z+1.82*s],sheet);
    path08(rail.map(([x,y,p])=>[x-.019*side,y,p]),.012,seal)
   }
  }
  block(side*6.98,.22,.92,11.46);
  box(side*6.777,.081,.22,.554,.162,10.99,pearl,.078);
  box(side*6.512,.036,.22,.031,.035,10.95,edge,.012)
 }
 box(0,2.22,5.785,13.06,4.44,.1,'glass');
 for(let x=-6;x<=6;x+=2)box(x,2.21,5.73,.042,4.42,.067,alloy);
 // A flared monocoque with a broad foot at floor level and a soft return under the worktop.
 function pedestal(p,height,width,depth,splay,offset){
  const perimeter=(s,t)=>{
   const a=2*PI*s, shape=k=>Math.sign(k)*Math.abs(k)**.8;
   const u=.19+.45*(1-t)**7+.81*t**4;
   return [shape(Math.cos(a))*width*u,height*t,shape(Math.sin(a))*depth*u+offset*Math.sin(t*PI)+splay*(1-t)]
  };
  surface08(36,20,perimeter,pearl,p);
  cyl(0,.012,splay,.635*width,.022,edge,.613*width,p).scale.z=depth/width;
  cyl(0,.027,splay,.623*width,.017,pearl,.555*width,p).scale.z=depth/width
 }
 function worktop(g,width,depth,h){
  const top=cached(geoCache,'honed'+width,()=>{
   const planar=new THREE.Shape();
   rounded(planar,0,0,width-.023,depth-.023,.071);
   const geom=new THREE.ExtrudeGeometry(planar,{depth:.03,curveSegments:6,bevelThickness:.011,bevelSize:.011,bevelSegments:3});
   return geom.rotateX(-PI/2)
  });
  mesh(top,pearl,0,h-.041,0,g);
  box(0,h-.054,0,width-.061,.011,depth-.058,edge,.005,g);
  box(0,h-.071,0,width-.071,.03,depth-.067,white,.014,g)
 }
 function notebook(a,x,h,z,rotation){
  const b=group(x,h,z,a);b.rotation.y=rotation;
  box(0,.002,0,.237,.004,.164,'walnut',.002,b);
  box(.002,.015,0,.227,.023,.158,'paper',.004,b);
  box(0,.028,0,.237,.004,.164,'linen',.002,b);
  box(-.115,.014,0,.009,.029,.164,'walnut',.004,b);
  box(-.069,.005,.087,.007,.002,.027,'brass',0,b);
  const pen=group(.183,.005,.016,b);pen.rotation.y=.19;
  cyl(0,0,0,.005,.138,seal,.005,pen).rotation.x=PI*.5;
  cyl(0,0,.067,.004,.015,edge,.001,pen).rotation.x=PI*.5;
  rod([0,.006,-.066],[0,.006,-.036],.0018,edge,pen);
  shade(0,0,.388,.253,.001,b)
 }
 function classBottle(p,x,z){
  const b=group(x,.769,z,p);
  cyl(0,.096,0,.039,.191,'glass',.038,b);cyl(0,.068,0,.034,.132,paint('#d1d8d5',.22,.37),.033,b);
  cyl(0,.005,0,.039,.009,alloy,.038,b);cyl(0,.192,0,.04,.031,edge,.04,b);
  cyl(0,.174,0,.039,.006,seal,.039,b);
  shade(0,0,.207,.147,.0008,b);return b
 }
 for(let [j,[x,z]] of seats.entries()){
  const a=group(x,0,z);
  block(x,z+.28,1.24,1.42);shade(0,.23,1.39,1.13,.005,a);shade(0,.045,.884,.541,.009,a);
  worktop(a,1.224,.641,.769);
  pedestal(a,.686,.485,.292,-.074,-.069);
  // The chair is a continuous folded seat, rolled across each side. The centre sits 460 mm above the floor.
  const chair=group(0,0,.68,a);
  const skin=(s,t,off)=>{
   const x=2*s-1,u=clamp((t-.363)/.637,0,1),v=clamp((t-.02)/.676,0,1);
   const yy=.46+.395*u*u+.068*x**4*(1-.34*u)+.017*(1-v)**5-.031*x*x*u**3;
   const zz=-.256+.483*(1-(1-v)**1.37)+.057*u**2-.103*x**4*(.58+.42*u);
   return [x*(.25+.023*Math.sin(PI*t)-.009*u),yy-.027*off*(1-u),zz+.026*off*u]
  };
  for(const off of [0,1])surface08(16,18,(s,t)=>skin(s,t,off),off?pearl:white,chair);
  for(const endpoint of [0,1]){
   surface08(20,1,(s,o)=>skin(s,endpoint,o),pearl,chair);
   surface08(20,1,(t,o)=>skin(endpoint,t,o),pearl,chair)
  }
  surface08(32,19,(s,t)=>{
   const a=2*PI*s,k=.036+.181*t**3+.181*(1-t)**6;
   return [Math.cos(a)*k,t*.448,Math.sin(a)*k+.05*Math.sin(t*PI)]
  },edge,chair);
  cyl(0,.027,0,.211,.048,pearl,.172,chair);cyl(0,.414,0,.117,.023,alloy,.18,chair);
  shade(0,0,.616,.524,.009,chair);
  if(day){notebook(a,-.116,.769,.015,.045*Math.cos(j*3));classBottle(a,.423,-.095)}
  if(!closing&&choices[j]==='leave'&&!passed.includes(j)){
   if(j===3){prop(j,x+.9,0,z+.39);block(x+.9,z+.39,.44,.27)}else prop(j,x,.769,z)
  }
  if(!closing&&blocking&&(preview||j!==who)&&!passed.includes(j)){
   if(doors[j]&&choices[j]==='leave'){
    const foot=marks08.class[j]||{x:doorX[j]+.32,z:-4.49};
    actor(j,foot.x,foot.z,PI-.42);block(foot.x,foot.z,.43,.37)
   }else if(!choices[j]||choices[j]!=='stay'||['invite','yieldPen'].includes(act))actor(j,x,z+.68,PI,'sit')
  }
 }
 // The rear gallery is outside the control area. The teacher has no return door.
 if(act==='withdraw'){
  layout.departure=true;
  for(const z of [4.332,4.45])box(0,.004,z,13.06,.009,.048,'brass');
  for(const side of [-1,1]){
   box(3.79*side,.008,4.39,5.52,.013,.038,'glow');
   for(let i=0;i<3;i++)rod([.18*side,.012,4.09+.27*i],[0,.012,4.21+.27*i],.013,'brass');
  }
  for(const x of [-1.09,1.09]){
   cyl(x,.4,4.39,.036,.8,alloy);cyl(x,.035,4.39,.135,.07,'brass');
   cyl(x,.813,4.39,.039,.077,'glow');block(x,4.39,.26,.26)
  }
  layout.start=[0,1.6,-1.917,0,.56,4.46]
 }
 // The work surface and guest pen remain fixed between every signature.
 const lectern=group(0,0,-2.66);
 worktop(lectern,1.643,.71,.992);
 pedestal(lectern,.912,.749,.322,0,.018);
 block(0,-2.66,1.67,.74);
 shade(0,-2.66,2.69,1.456);shade(0,-2.66,1.45,.841,.009);
 if(showDoors){prop(6,0,.992,-2.66,world,marks.filter(x=>x===true).length);prop(7,.55,.992,-2.68)}
 else if(day){notebook(lectern,-.38,.992,-.05,-.042);classBottle(lectern,.61,.026).position.y=.992}
 if(act==='teacher')layout.start=[1.38,1.6,-3.253,0,1.01,-2.68];
 if((!preview||blocking)&&!['teacher','withdraw','observation'].includes(act)&&!state.seventh){
  actor(6,1.38,-3.253,-.36);block(1.38,-3.253,.46,.39);shade(1.38,-3.253,.99,.72)
 }
 const words=closing?(state.seventh?'到':state.invited&&!state.refused?'第七位玩家，是否入场？':''):'留下，或者离开。';
 const by=showDoors?3.39:2.39,bh=showDoors?1.15:1.761,bw=showDoors?5.59:5.191;
 box(0,by,-5.12,bw+.158,bh+.143,.16,alloy,.041);
 box(0,by,-5.033,bw+.061,bh+.061,.078,seal,.021);
 box(0,by,-4.999,bw,bh,.035,blue,.016);
 for(let j of [-1,1]){
  box(j*(bw/2+.048),by,-4.987,.02,bh+.097,.042,edge,.009);
  box(0,by+j*(bh/2+.045),-4.986,bw+.114,.021,.043,edge,.009)
 }
 box(0,by-bh*.5,-4.932,bw*.90,.033,.101,alloy,.011);
 for(let k=0;k<3;k++)rod([.85+k*.096,by-bh*.5+.027,-4.909],[.921+k*.096,by-bh*.5+.027,-4.909],.008,k===1?'#e1aa87':'paper');
 if(!preview&&words)panel(0,by,-4.971,4.82,.532,words,'#f4eee0',null);
 // The clock is a mechanical, fixed point of reference in the daytime scout only.
 if(day){
  const clock=group(0,3.824,-5.169);
  cyl(0,0,0,.263,.081,edge,.263,clock).rotation.x=PI/2;
  cyl(0,0,.042,.245,.006,white,.245,clock).rotation.x=PI/2;
  for(let i=0;i<12;i++){
   const a=i*PI/6;
   box(.211*Math.sin(a),.211*Math.cos(a),.046,.011,.036,.003,seal,0,clock).rotation.z=-a
  }
  rod([0,0,.051],[.138,.109,.051],.006,seal,clock);
  rod([0,0,.056],[-.103,.065,.056],.009,seal,clock);
  cyl(0,0,.064,.016,.021,'brass',.016,clock).rotation.x=PI/2
 }
 // Fine longitudinal tooling and two broad reflected light sources. The viewing
 // vector turns across the brushed finish, unlike a highlight baked into albedo.
 const brushed=paint('#cdc7be',.324,.535);
 if(!renderer.cpu){
  brushed.onBeforeCompile=shader=>{
   shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
    vec3 R=reflect(-normalize(vViewPosition),normal);
    vec3 ray=inverseTransformDirection(R,viewMatrix);
    float tool=0.5+0.5*sin(128.*ray.y+5.*sin(20.*ray.x));
    float band=exp(-pow(abs((ray.y+.03)*4.6),2.0));
    float edgeLight=exp(-pow(abs((ray.x-.54)*4.7),2.0));
    outgoingLight*=.87+.024*tool;
    outgoingLight+=vec3(.139,.128,.116)*band + vec3(.061,.07,.078)*edgeLight;
    #include <opaque_fragment>`);
  };
 }
 // Counterbored sockets are cut through the outer skin, inside the leaf's actual thickness.
 function rounded(slot,x,y,w,h,r){
  const l=x-w/2,b=y-h/2,R=x+w/2,t=y+h/2;
  slot.moveTo(l+r,b);slot.lineTo(R-r,b);slot.quadraticCurveTo(R,b,R,b+r);
  slot.lineTo(R,t-r);slot.quadraticCurveTo(R,t,R-r,t);slot.lineTo(l+r,t);
  slot.quadraticCurveTo(l,t,l,t-r);slot.lineTo(l,b+r);slot.quadraticCurveTo(l,b,l+r,b)
 }
 const skinGeo=cached(geoCache,'leafInset',()=>{
  const face=new THREE.Shape(),h=new THREE.Path();
  rounded(face,0,1.298,1.165,2.564,.014);rounded(h,.45,1.02,.146,.381,.03);
  face.holes.push(h);
  return new THREE.ExtrudeGeometry(face,{depth:.046,bevelEnabled:true,bevelSegments:3,curveSegments:5,bevelSize:.004,bevelThickness:.004})
 });
 for(let i=0;i<6;i++){
  let x=doorX[i];
  if(!showDoors){
   box(x,2.244,-5.306,2.302,4.488,.166,white);
   box(x,2.22,-5.204,2.296,4.433,.036,porous,.011);
   box(x,.041,-5.157,2.297,.079,.063,edge,.012);
   if(!day){
    for(const s of [-1,1])box(x+s*.633,1.31,-5.181,.01,2.62,.012,pale,.003);
    box(x,2.62,-5.181,1.276,.009,.012,pale,.003)
   }
   wallFalloff(x,.296,-5.181,2.3,.592,false,.154);
   wallFalloff(x,4.062,-5.181,2.3,.778,true,.24);
   continue
  }
  const g=group(x,0,-5.29);
  for(let sign of [-1,1]){
   box(sign*.906,1.344,0,.491,2.69,.26,porous,.027,g);
   box(sign*.639,1.328,-.01,.075,2.656,.216,edge,.011,g);
   box(sign*.611,1.297,-.048,.022,2.595,.138,seal,.004,g);
   wallFalloff(sign*.906,.391,.132,.487,.782,false,.25,g)
  }
  box(0,3.587,0,2.296,1.897,.26,porous,.019,g);
  box(0,2.63,-.005,1.309,.079,.219,edge,.015,g);
  box(0,.005,.016,1.221,.012,.208,edge,.004,g);
  wallFalloff(0,4.067,.132,2.3,.765,true,.28,g);
  // Each portal opens away from the visitor into its own illuminated alcove.
  box(0,2.21,-3.37,2.31,4.42,.173,paint(['#894936','#93b7c8','#a68c6a','#93afa8','#c99a69','#71322e'][i],.73),0,g);
  box(0,2.78,-1.74,2.27,.077,3.37,'ivory',.018,g);
  box(0,2.723,-1.96,1.46,.026,.148,'glow',0,g);
  for(let sign of [-1,1]){
   box(sign*1.08,.085,-1.71,.048,.17,3.15,'walnut',.015,g);
   box(sign*1.059,1.35,-1.66,.026,2.54,.159,'brass',.012,g)
  }
  box(0,-.064,-1.732,2.31,.128,3.48,'oak',0,g);
  for(let j of [-1,1])box(j*1.14,1.4,-1.63,.075,2.8,3.3,white,.025,g);
  const c=colors08[i];
  if(i===1){
   box(0,.005,-1.811,2.22,.01,3.25,'#b94b32',0,g);
   for(let j of [-1,1])box(j*.54,.014,-1.81,.04,.01,3.25,white,0,g);
   for(let j=0;j<4;j++){
    box(0,.2+j*.17,-2.94-.079*j,2.16,.16,.084,j%2?'#486f84':'#95a6a0',.01,g);
    box(0,.293+.17*j,-2.94-.079*j,2.16,.026,.102,'ivory',0,g)
   }
   for(let j=0;j<9;j++)cyl(-.905+j*.221,1.2,-3.185,.019,.953,'chrome',.019,g);
   box(0,1.67,-3.185,2.104,.034,.052,'chrome',0,g)
  }else if(i===3){
   for(let y of [.39,1.59]){
    box(-.165,y,-2.42,1.81,.13,.8,'oak',.036,g);
    box(-.165,y+.105,-2.42,1.8,.1,.8,'linen',.045,g);
    box(-.79,y+.218,-2.41,.43,.159,.665,'paper',.076,g);
    box(.21,y+.199,-2.42,1.076,.115,.804,'#648a92',.046,g)
   }
   for(let x of [-1.02,.779])cyl(x,1,-2.042,.031,2,alloy,.031,g)
  }else if(i===4){
   box(0,.796,-2.51,1.91,.086,.83,'oak',.025,g);
   for(let x of [-.87,.87])box(x,.39,-2.48,.1,.78,.58,'steel',0,g);
   for(let j=0;j<4;j++)cyl(.44,.875+j*.07,-2.61,.04,.602,'paper',.04,g).rotation.z=PI/2;
   cyl(-.25,1.21,-2.4,.023,.74,'brass',.023,g);oval(-.25,1.454,-2.406,.19,.297,.14,'linen',g);
   cyl(-.25,1.255,-2.41,.263,.366,'#762734',.142,g)
  }else if(i===5){
   box(.43,1.3,-2.62,1.2,2.6,.14,'walnut',.016,g).rotation.y=-.78;
   box(-.604,1.4,-2.88,.064,2.81,.13,'steel',0,g);
   box(0,2.82,-2.97,2.1,.31,.36,'#9d4536',.04,g);
   panel(0,2.23,-2.5,.86,.26,'礼 堂','#fff7e5','#8d4436',g);
  }else if(i===0){
   for(let j=0;j<12;j++)cyl((j-5.5)*.187,1.72,-2.81+Math.sin(j)*.066,.122,3.44,'#832530',.12,g)
  }else{
   for(let j=0;j<4;j++)box(0,.56+j*.42,-2.59,1.84,.039,.42,'oak',0,g);
   for(let side of [-1,1])box(.92*side,1.216,-2.59,.058,1.96,.437,'walnut',.012,g);
   for(let shelf=0;shelf<4;shelf++)for(let j=0;j<13;j++){
    const h=.227+.098*Math.abs(Math.cos(j*17.2+shelf)),x=(j-6)*.129;
    box(x,.58+.42*shelf+h/2,-2.57,.109,h,.214,colors08[(j+3*shelf)%6],.004,g);
    box(x,.645+.42*shelf,-2.46,.105,.015,.008,'paper',0,g)
   }
  }
  const pivot=group(-.594,0,0,g),leaf=group(.59,0,0,pivot);
  box(0,1.299,-.022,1.177,2.572,.048,brushed,.012,leaf);
  mesh(skinGeo,brushed,0,0,.005,leaf);
  // A soft S seam crosses the width of the leaf without approaching the lever.
  const line=Array.from({length:23},(_,k)=>[-.176+.357*(.5-.5*Math.cos(k/22*PI)),.025+2.54*k/22,.056]);
  path08(line,.0047,seal,leaf);
  path08(line.map(([x,y,z])=>[x+.007,y,z]),.0027,edge,leaf);
  for(let h of [.24,1.28,2.36]){
   cyl(-.592,h,.026,.019,.131,alloy,.019,leaf);
   cyl(-.592,h+.018,.026,.021,.007,seal,.021,leaf)
  }
  box(.45,1.02,.006,.133,.36,.016,seal,.008,leaf);
  box(.45,1.018,.014,.120,.332,.008,paint('#c2b49e',.286,.322),.003,leaf);
  box(.45,1.136,.024,.101,.015,.015,'glow',.006,leaf);
  box(.45,.89,.024,.101,.013,.013,'glow',.006,leaf);
  cyl(.45,1.02,.033,.037,.03,alloy,.037,leaf).rotation.x=PI/2;
  const lever=group(.45,1.02,.05,leaf);
  box(0,0,0,.107,.052,.024,paint('#eee7df',.274,.546),.011,lever);
  box(0,.008,.013,.081,.005,.003,white,0,lever);
  if(doors[i]&&!passed.includes(i)){
   const moving=state.fresh===i;
   motion(t=>{
    const u=moving?clamp((t-.25)/.84,0,1):1;
    pivot.rotation.y=u*u*(3-2*u)*PI*.5;
    lever.rotation.z=moving?.53*Math.sin(PI*clamp(t/.56,0,1)):0
   },pivot)
  }
 }
 if(['invite','teacher','closing'].includes(act))target(0,1.018,-2.596,0,-1.917);
 if(act==='pass'){
  // Only the current owner's doorway becomes a walkable extension.
  layout.bounds[2]=-6.67;layout.exitDelay=state.fresh===who?1.12:0;
  // The open recessed handle is the narrowest point. Reserve a symmetric 1.052 m between collision rails.
  for(let s of [-1,1])block(doorX[who]+s*8.526,-5.86,16,2);
 }
 if(act==='open'||act==='pass')target(doorX[who]+(act==='open'?.446:0),1.02,act==='open'?-5.228:-5.179,doorX[who]+(act==='open'?.32:0),-4.49);
 if(act==='choice'||act==='yieldPen')target(seats[who][0],.769,seats[who][1]-.19,seats[who][0],seats[who][1]-1.127)
}
