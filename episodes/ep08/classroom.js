// One continuous room. The board and lectern face +Z. The opposite wall hosts the six homeward doors.
const doorX=[5.75,3.45,1.15,-1.15,-3.45,-5.75],returnZ08=8.56;
const gatherX08=[4.77,2.91,1.083,-1.083,-2.91,-4.77];
const classSpots08=[[3.82,-1.59],[2.55,-1.39],[1.27,-1.32],[-1.27,-1.32],[-2.55,-1.39],[-3.82,-1.59]];
function keepBlock08(j,x,z,yaw){
 if(j===3)return;
 const [cx,w,front,back]=[
 [0,.164,.402,.196],[-.166,.149,.379,.184],[0,.254,.303,.181],null,[0,.49,.463,.137],[0,.31,.35,.192]
 ][j];
 const cz=(front+back)*.5,d=front-back,c=Math.cos(yaw),s=Math.sin(yaw);
 block(x+c*cx+s*cz,z-s*cx+c*cz,Math.abs(c*w)+Math.abs(s*d),Math.abs(s*w)+Math.abs(c*d));
}
function classroom(state,preview=false,blocking=false){
 const {who=0,act='choice',marks=[],doors=[],choices=[],passed=[],returned=[]}=state;
 const day=preview&&state.day,first=act==='choice'||preview&&state.first;
 const showDoors=!day&&!first&&choices.filter(Boolean).length===6;
 const closing=['teacher','withdraw','closing','observation','end'].includes(act);
 const gathering=['assemble','record','unseal'].includes(act)||preview&&showDoors;
 const signing=['invite','yieldPen','offer'].includes(act);
 const seats=[[-2.58,-.40],[0,-.40],[2.58,-.40],[-2.58,2.02],[0,2.02],[2.58,2.02]];
 const at=doorX[who]??0;
 room({bounds:[-6.87,6.87,-5.13,returnZ08-.13],start:[-1.28,1.6,3.86,-.25,1.85,-4.9],shots:[
  ['教室全景',...(day?[-.94,1.43,5.93,.781,1.322,-5.12,58]:[-.41,1.52,6.23,.415,1.455,-5.12,60])],
  ['六张课桌',4.53,2.21,3.94,-.9,.95,.25,58],
  ['从讲台看门区',.06,1.63,-3.8,.04,1.28,6.44,53],
  [showDoors?'竹条点名册':'讲台',.072,1.576,-2.293,.04,1,-2.675,37],
  ['黑板与讲台',-1.49,1.52,.442,.19,1.94,-4.06,58],
  [showDoors?'归途门正面':'后墙与接缝',0,1.58,.842,0,1.46,returnZ08,56],
  ['第七个位置',.017,1.66,.524,.01,1.14,6.36,61],
  ['回望徐主任',.03,1.54,7.93,.036,1.64,-3.6,38],
  ['从窗边看两区',-4.28,1.57,-1.04,.32,1.242,4.64,65],
  [showDoors?'门把与感应光':'窗边座位',...(showDoors?[at-.014,1.219,8.016,at-.435,1.047,8.51,49]:[-3.61,1.059,3.32,-2.35,.69,2.15,53])],
  ['课桌通道',1.29,1.60,3.65,.34,1.413,-4.99,65],
  ['讲台侧面',3.85,1.48,-.56,0,1.09,-2.75,51],
  [gathering?'重聚近景':showDoors?'讲台斜侧':'前排近景',...(gathering?[-.609,1.628,5.201,-1.075,1.534,6.413,26]:showDoors?[-1.134,1.474,-1.92,0,1.18,-2.665,39]:[-1.789,1.265,-1.052,-2.534,1.169,.19,24])]
 ],sky:day?'day':'night',sun:day?[-14,5.7,-5]:[-10,5,-2],span:22,ambient:day?.728:.958,intensity:day?4.27:1.46});
 layout.desks=seats;layout.bays=showDoors;layout.floorMirrorEnd=returnZ08-.15;
 layout.board=[0,2.39,-4.999];layout.rosterStatus='absent';layout.players=[];layout.doorPivots=[];
 scene.backgroundIntensity=day?1.012:1.21;
 scene.environmentIntensity=day?.59:.55;
 if(day)scene.fog=new THREE.FogExp2('#fff4e8',.018);
 const white='ivory',alloy='steel',pale=paint('#dedcdc',.45,.145),blue=chalkSlate08();
 const pearl=paint('#efece5',.386,.071),seal=paint('#615e57',.413,.39),edge=satin08(),porous=matOf('concrete').clone();
 porous.color.set('#f6f2e9');porous.map=limestone08();porous.normalScale.setScalar(.104);
 porous.roughness=.898;porous.metalness=0;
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
 function rounded(slot,x,y,w,h,r){
  const l=x-w/2,b=y-h/2,R=x+w/2,t=y+h/2;
  slot.moveTo(l+r,b);slot.lineTo(R-r,b);slot.quadraticCurveTo(R,b,R,b+r);
  slot.lineTo(R,t-r);slot.quadraticCurveTo(R,t,R-r,t);slot.lineTo(l+r,t);
  slot.quadraticCurveTo(l,t,l,t-r);slot.lineTo(l,b+r);slot.quadraticCurveTo(l,b,l+r,b)
 }

 studio08(day,seats,white,alloy,pale,pearl,seal,edge,porous,wallFalloff,rounded);
 // Glazed teaching bay opens directly into a wider, enclosed return gallery.
 const slab=matOf('concrete').clone();slab.map=limestone08();slab.color.set(0xe0dcd4);slab.normalScale.setScalar(.17);slab.roughness=.48;
 box(0,-.11,6.49,14.4,.17,4.27,pale,.023);
 for(let i=-4;i<=4;i++)for(let j=0;j<3;j++)box(i*1.59,-.026,5.06+j*1.4,1.587,.052,1.397,slab,.003);
 box(0,.002,4.369,10.47,.005,.029,edge);
 box(0,4.535,6.48,14.6,.294,4.29,pearl,.066);
 box(0,4.213,4.383,14.17,.36,.197,porous,.079);
 box(0,4.012,4.43,9.273,.027,.031,'glow');
 box(0,4.36,6.423,12.66,.11,3.792,white,.036);
 box(0,4.28,6.423,12.41,.05,3.548,new THREE.MeshBasicMaterial({color:new THREE.Color(1.94,1.81,1.66)}),.023);
 for(const side of [-1,1]){
  box(6.259*side,4.307,6.423,.045,.038,3.563,edge,.008);
  box(0,4.307,6.423+1.824*side,12.59,.038,.045,edge,.008);
 }
 for(const side of [-1,1]){
  box(side*7.027,2.2,6.477,.21,4.411,4.45,porous,.033);
  box(side*6.901,.05,6.48,.049,.1,4.31,edge,.013);
  box(side*6.04,2.2,4.369,1.93,4.424,.211,porous,.086);
  box(side*5.073,2.187,4.351,.218,4.37,.31,edge,.072);
  block(side*6.042,4.37,2.17,.309);
  // A narrow metallic expansion joint separates the two pours.
  for(const z of [4.585,8.236])box(side*6.908,2.2,z,.046,4.383,.014,edge);
  light(side*3.27,3.71,6.215,0xfff3dd,day?4.9:15.7,7.4)
 }
 // Fixed front wall. No portal ever occupies the space behind the board.
 box(0,2.218,-5.344,10.621,4.445,.233,porous,.045);
 wallFalloff(0,.363,-5.209,10.2,.726,false,.147);
 wallFalloff(0,3.99,-5.21,10.28,.801,true,.17);
 box(0,.057,-5.178,10.42,.114,.088,edge,.013);
 const by=2.39,bh=1.76,bw=5.19;
 box(0,by,-5.161,bw+.07,bh+.066,.147,seal,.012);
 box(0,by,-5.12,bw+.158,bh+.143,.16,alloy,.024);
 // Shallow reveal at the backplate and cast shadow on the classroom wall.
 wallFalloff(0,by-bh/2-.132,-5.224,bw+.215,.16,true,.18);
 box(0,by,-5.033,bw+.061,bh+.061,.078,seal,.021);
 box(0,by,-4.999,bw,bh,.035,blue,.016);
 for(let j of [-1,1]){
  box(j*(bw/2+.048),by,-4.987,.02,bh+.097,.042,edge,.009);
  box(0,by+j*(bh/2+.045),-4.986,bw+.114,.021,.043,edge,.009)
 }
 box(0,by-bh*.5,-4.932,bw*.90,.033,.101,alloy,.011);
 box(0,by-bh*.5+.018,-4.884,bw*.90,.021,.009,edge,.004);
 const rail=by-bh*.5+.0165;
 for(let k=0;k<3;k++){
  const x=1.421+k*.096;
  rod([x,rail+.008,-4.925],[x+.068-k*.01,rail+.008,-4.919],.008,'paper')
 }
 box(1.799,rail+.009,-4.928,.172,.018,.066,paint('#857e72',.949),.005);
 box(1.799,rail+.025,-4.928,.171,.016,.065,'oak',.005);
 for(let k of [-1,1])box(1.799+k*.056,rail+.034,-4.928,.009,.004,.059,seal,.002);

 block(0,-5.04,4.72,.321);
 const choiceWords='留下，或者离开。',question='第七位玩家，是否入场？';
 const words=closing?(state.seventh?'到':state.invited?question:''):choiceWords;
 if(!day){
  if(act==='teacher'){
   const former=panel(0,by,-4.97,4.82,.541,choiceWords,'#f4eee0',null);
   former.material.depthWrite=false;
   const prompt=words?panel(0,by,-4.964,4.82,.541,words,'#f7f0d8',null):null;
   motion(t=>{
    former.material.opacity=1-clamp(t/.87,0,1);
    if(prompt){const u=clamp((t-.77)/.94,0,1);prompt.position.y=by-.51*(1-u);prompt.material.opacity=u}
   },former)
  }else if(words)panel(0,by,-4.971,4.82,.532,words,'#f4eee0',null);
  if(closing&&state.invited&&!state.refused&&!state.seventh)box(0,1.928,-4.957,1.68,.014,.012,'glow')
 }
 {
  const clock=group(0,3.824,-5.169);
  cyl(0,0,0,.263,.081,edge,.263,clock).rotation.x=PI/2;
  cyl(0,0,.042,.245,.006,white,.245,clock).rotation.x=PI/2;
  for(let j=0;j<60;j++){
   if(!(j%5))continue;
   const a=j*PI/30;
   box(.219*Math.sin(a),.219*Math.cos(a),.047,.0036,.013,.003,seal,0,clock).rotation.z=-a
  }
  for(let i=0;i<12;i++){
   const a=i*PI/6;
   box(.211*Math.sin(a),.211*Math.cos(a),.046,.011,.036,.003,seal,0,clock).rotation.z=-a
  }
  rod([0,0,.051],[.153,.088,.051],.006,seal,clock);
  rod([0,0,.056],day?[-.094,.067,.056]:[-.112,.0097,.056],.009,seal,clock);
  cyl(0,0,.064,.016,.021,'brass',.016,clock).rotation.x=PI/2
 }

 // First visit is a shared choice. Only the second visit carries objects.
 const active=!preview&&!['record','assemble','lookback','closing','end'].includes(act);
 const held=showDoors&&!closing;
 for(let j=0;j<6;j++){
  const [dx,dz]=seats[j],chosen=choices[j],taking=chosen==='leave'&&returned.includes(j);
  if(closing||passed.includes(j))continue;
  if(active&&j===who){
   // The reverse shot includes all six. Drop only the viewpoint body when walking.
   if(blocking&&first){
    layout.currentStudent=actor(j,dx,dz+.68,PI,'sit');
    layout.currentStudent.userData.live=true
   }
   continue
  }
  if(!held){
   if(blocking)actor(j,dx,dz+.68,PI,'sit');
   continue
  }
  if(act==='record'&&!taking)continue;
  if(chosen==='stay'&&!signing&&!gathering)continue;
  let [x,z]=classSpots08[j],yaw=Math.atan2(-x,-2.66-z);
  if(gathering){x=gatherX08[j];z=6.52;yaw=PI+Math.atan2(x,12)}
  else if(doors[j]){
   const p=marks08.class[j];x=p&&p.z>7?p.x:doorX[j]-.32;z=returnZ08-.80;
   yaw=act==='lookback'?PI+Math.atan2(x,9):.09
  }
  // The visible cast may be toggled for scouting. Their footprints stay reserved.
  block(x,z,.677,.533);
  if(taking)keepBlock08(j,x,z,yaw);
  if(taking&&j===3)block(x-.401*Math.cos(yaw)+.076*Math.sin(yaw),z+.401*Math.sin(yaw)+.076*Math.cos(yaw),.452,.433);
  if(blocking)layout.players.push({j,object:actor(j,x,z,yaw,taking?'return':'stand')})
 }
 const seventh=gathering?[0,6.599,PI]:[1.38,-3.253,-.36];
 if(!closing){
  if(!preview||blocking)block(seventh[0],seventh[1],.46,.39);
  if(blocking)actor(6,...seventh)
 }
 if(showDoors){
  const bookOpen=state.bookOpen||closing||signing;
  const book=bookOpen?prop(6,0,.992,-2.66,world,marks.filter(Boolean).length):closedRoster08(0,.992,-2.66);
  layout.rosterStatus=bookOpen?'open':'closed';
  if(state.offered||closing){
   const push=state.offered&&act==='sensor';
   // The back edge stays within the .71 m worktop.
   if(push)motion(t=>{book.position.z=-2.66-.157*clamp(t/.65,0,1)},book);
   else book.position.z=-2.817
  }
  if(act==='teacher')prop(7,.586,.992,-2.729);
  if(act==='teacher')layout.start=[1.38,1.6,-3.253,0,1.01,-2.68]
 }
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

 // Drawn nickel on the leaf, bronze satin on the reveal. Linear roughness
 // and shallow tool marks stay attached to the metal as the door opens.
 const brushed=cached(materials,'return-leaf',()=>new THREE.MeshStandardMaterial({
  color:'#d1ccc4',roughness:.467,metalness:.73,
  roughnessMap:edge.roughnessMap,bumpMap:edge.roughnessMap,bumpScale:.00032,
  envMapIntensity:1.38
 }));
 if(!renderer.cpu){
  brushed.onBeforeCompile=shader=>{
   shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
    vec3 R=reflect(-normalize(vViewPosition),normal);
    vec3 ray=inverseTransformDirection(R,viewMatrix);
    // Long, soft reflections of the overhead panel and the warm bays opposite.
    float band=exp(-pow(abs((ray.y-.145)*4.8),2.0));
    float bounce=exp(-pow(abs((ray.y+.245)*14.5),2.0));
    float edgeLight=exp(-pow(abs((abs(ray.x)-.57)*6.2),2.0));
    outgoingLight+=vec3(.176,.171,.162)*band+vec3(.071,.048,.029)*bounce+vec3(.042,.054,.061)*edgeLight;
    #include <opaque_fragment>`);
  };
 }
 // Counterbored sockets are cut through the outer skin, inside the leaf's actual thickness.
 const skinGeo=cached(geoCache,'leafInset',()=>{
  const face=new THREE.Shape(),h=new THREE.Path();
  rounded(face,0,1.298,1.165,2.564,.014);rounded(h,.438,1.02,.203,.393,.036);
  face.holes.push(h);
  return new THREE.ExtrudeGeometry(face,{depth:.064,bevelEnabled:true,bevelSegments:3,curveSegments:6,bevelSize:.004,bevelThickness:.004})
 });
 for(let i=0;i<6;i++){
  let x=doorX[i];

  if(!showDoors){
   const g=group(x,0,returnZ08);g.rotation.y=PI;
   box(0,2.21,-.088,2.302,4.437,.182,white,0,g);
   box(0,2.2,.023,2.297,4.4,.035,porous,.011,g);
   box(0,.044,.062,2.297,.088,.049,edge,.01,g);
   if(first){
    for(const s of [-1,1])box(s*.593,1.305,.043,.014,2.61,.012,seal,.003,g);
    box(0,2.611,.043,1.2,.012,.012,seal,.003,g);
    box(0,.013,.091,1.172,.018,.035,'glow',.004,g)
   }
   wallFalloff(0,.296,.045,2.3,.592,false,.154,g);
   wallFalloff(0,4.018,.045,2.3,.766,true,.24,g);
   continue
  }
  const g=group(x,0,returnZ08);g.rotation.y=PI;
  for(let sign of [-1,1]){
   box(sign*.906,1.344,0,.49,2.69,.26,porous,.015,g);
   box(sign*.668,1.332,.11,.041,2.632,.021,edge,.004,g);
   box(sign*.625,1.327,.068,.012,2.605,.086,seal,.004,g);
   box(sign*.615,1.327,.079,.009,2.615,.036,edge,.004,g);
   box(sign*.914,.032,.133,.471,.064,.023,edge,.007,g);
   if(sign<0){
    // Rebate the hinge jamb behind its front lip. The outside rear corner of
    // the leaf swings 46 mm behind the axis at 90 degrees and needs that space.
    box(-.66,1.328,-.01,.026,2.656,.216,edge,.006,g);
    box(-.631,1.328,.061,.061,2.656,.074,edge,.007,g);
    box(-.641,1.297,.016,.025,2.595,.02,seal,.004,g)
   }else{
    box(.639,1.328,-.01,.075,2.656,.216,edge,.011,g);
    box(.611,1.297,-.048,.022,2.595,.138,seal,.004,g)
   }
   wallFalloff(sign*.906,.391,.132,.487,.782,false,.25,g)
  }
  box(0,3.587,0,2.296,1.897,.26,porous,.012,g);
  box(0,2.646,.11,1.314,.041,.021,edge,.004,g);
  box(0,2.63,-.005,1.309,.079,.219,edge,.015,g);
  box(0,.005,.016,1.221,.012,.208,edge,.004,g);
  wallFalloff(0,4.067,.132,2.3,.765,true,.28,g);
  // Each portal opens away from the visitor into its own illuminated alcove.
  box(0,2.21,-3.37,2.31,4.42,.173,paint(['#894936','#93b7c8','#a68c6a','#93afa8','#c99a69','#71322e'][i],.73),0,g);
  box(0,2.78,-1.74,2.27,.077,3.37,'ivory',.018,g);
  box(0,2.723,-1.96,1.46,.026,.148,'glow',0,g);
  // The physical depth of the threshold remains free of trim and of door props.
  box(0,2.657,-.162,1.636,.051,.077,'glow',.012,g);
  for(let sign of [-1,1])box(sign*.824,1.31,-.162,.042,2.629,.077,edge,.01,g);
  for(let sign of [-1,1]){
   box(sign*1.08,.085,-1.71,.048,.17,3.15,'walnut',.015,g);
   box(sign*1.059,1.35,-1.66,.026,2.54,.159,'brass',.012,g)
  }
  box(0,-.064,-1.732,2.31,.128,3.48,'oak',0,g);
  for(let j of [-1,1])box(j*1.14,1.4,-1.63,.075,2.8,3.3,white,.025,g);
  if(i===1){
   box(0,.005,-1.811,2.22,.01,3.25,'#b94b32',0,g);
   for(let j of [-1,1])box(j*.54,.014,-1.81,.04,.01,3.25,white,0,g);
   for(let j=0;j<4;j++){
    const height=.277+j*.17;
    box(0,.01+height/2,-2.94-.079*j,2.16,height,.082,j%2?'#486f84':'#95a6a0',.006,g);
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
   for(let x of [-1.02,.758]){
    for(let z of [-2.042,-2.794])cyl(x,1,z,.031,2,alloy,.031,g);
    rod([x,1.993,-2.042],[x,1.993,-2.794],.022,alloy,g)
   }
   rod([-.973,1.99,-2.042],[.401,1.99,-2.042],.018,alloy,g);
   for(let x of [-.95,.397])rod([x,1.6,-2.042],[x,1.99,-2.042],.017,alloy,g);
   for(let x of [.399,.77])cyl(x,.806,-1.97,.017,1.613,alloy,.017,g);
   for(let k=0;k<5;k++)rod([.399,.229+k*.3,-1.97],[.77,.229+k*.3,-1.97],.016,alloy,g)
  }else if(i===4){
   box(0,.796,-2.51,1.91,.086,.83,'oak',.025,g);
   for(let x of [-.87,.87])box(x,.39,-2.48,.1,.78,.58,'steel',0,g);
   for(let j=0;j<4;j++){
    const z=-2.713+j*.083;
    cyl(.44,.879,z,.04,.602,'paper',.04,g).rotation.z=PI/2;
    for(const x of [.257,.666])cyl(x,.879,z,.041,.014,'brass',.041,g).rotation.z=PI/2
   }
   cyl(-.25,1.21,-2.4,.023,.74,'brass',.023,g);oval(-.25,1.454,-2.406,.19,.297,.14,'linen',g);
   cyl(-.25,1.255,-2.41,.263,.366,'#762734',.142,g)
  }else if(i===5){
   box(.43,1.159,-2.62,1.2,2.318,.14,'walnut',.016,g).rotation.y=-.78;
   box(.886,1.163,-2.196,.076,2.326,.126,'steel',.009,g);
   for(const y of [.192,1.123,2.093])cyl(.853,y,-2.199,.024,.123,'brass',.024,g);
   box(0,2.82,-2.97,2.1,.31,.36,'#9d4536',.04,g);
   box(0,2.487,-2.179,2.114,.319,.119,'walnut',.009,g);
   box(0,2.486,-2.107,.866,.264,.031,edge,.009,g);
   panel(0,2.486,-2.089,.84,.239,'礼 堂','#fff7e5','#8d4436',g);
   for(const x of [-1.018,1.018])box(x,1.24,-2.179,.079,2.48,.119,'walnut',.008,g);
   box(.43,1.263,-2.62,1.11,.043,.161,'brass',.011,g).rotation.y=-.78;
  }else if(i===0){
   const velvet=matOf('linen').clone();velvet.color.set('#92313e');
   surface08(99,6,(u,v)=>[-1.157+2.314*u,.006+v*2.71,-2.734+.085*Math.sin(22*PI*u+v*.24)+.026*Math.sin(31*u+v)],velvet,g);
   rod([-1.122,2.671,-2.61],[1.122,2.671,-2.61],.031,'brass',g);
   for(let k=0;k<11;k++)rod([-.997+k*.202,2.636,-2.61],[-.997+k*.202,2.699,-2.737],.009,'brass',g)
  }else{
   for(let j=0;j<4;j++)box(0,.56+j*.42,-2.59,1.84,.039,.42,'oak',0,g);
   for(let side of [-1,1])box(.92*side,1.107,-2.59,.058,2.214,.437,'walnut',.012,g);
   box(0,2.228,-2.59,1.919,.057,.476,'oak',.012,g);
   box(0,.282,-2.607,1.819,.562,.384,'walnut',.009,g);
   for(let shelf=0;shelf<4;shelf++)for(let j=0;j<13;j++){
    const h=.227+.098*Math.abs(Math.cos(j*17.2+shelf)),x=(j-6)*.129;
    box(x,.58+.42*shelf+h/2,-2.57,.109,h,.214,['#74402f','#ccb891','#ad8251','#366065','#704036','#615246','#40696c'][(j+3*shelf)%7],.004,g);
    box(x,.645+.42*shelf,-2.46,.105,.015,.008,'paper',0,g)
   }
  }
  const pivot=group(-.594,0,0,g),leaf=group(.59,0,0,pivot);
  box(0,1.299,-.03,1.177,2.572,.032,brushed,.007,leaf);
  mesh(skinGeo,brushed,0,0,-.013,leaf);
  // A soft S seam crosses the width of the leaf without approaching the lever.
  const line=Array.from({length:23},(_,k)=>[-.176+.357*(.5-.5*Math.cos(k/22*PI)),.025+2.54*k/22,.056]);
  path08(line,.0047,seal,leaf);
  path08(line.map(([x,y,z])=>[x+.007,y,z]),.0027,edge,leaf);
  for(let h of [.24,1.28,2.36]){
   // Fixed knuckles share the actual pivot axis, with a rotating centre bush.
   for(const sign of [-1,1]){
    cyl(-.594,h+.049*sign,0,.012,.043,alloy,.012,g);
    box(-.621,h+.049*sign,0,.053,.041,.009,alloy,.003,g)
   }
   cyl(-.59,h,0,.012,.051,edge,.012,leaf);
   box(-.581,h,0,.018,.046,.009,alloy,.002,leaf)
  }
  // Counterbore reaches down to the rear plate. The hub is offset to the right,
  // so a downward press on the 124 mm lever actually turns the lock spindle.
  const inset=group(.438,1.02,0,leaf),sensor=i===0&&state.covered?seal:'glow';
  box(0,0,-.011,.197,.39,.009,seal,.019,inset);
  box(0,0,-.007,.191,.378,.009,edge,.012,inset);
  box(0,0,-.003,.172,.36,.008,paint('#6a6662',.479,.594),.004,inset);
  for(const side of [-1,1]){
   box(side*.097,0,.017,.004,.313,.059,edge,.001,inset);
   box(0,side*.193,.017,.129,.004,.059,edge,.001,inset);
   const y=side*.116;
   box(0,y,.004,.133,.039,.011,seal,.005,inset);
   box(0,y,.01,.118,.012,.007,side>0?sensor:edge,.003,inset);
   for(const x of [-.062,.062]){
    cyl(x,side*.155,.003,.006,.004,edge,.006,inset).rotation.x=PI/2;
    box(x,side*.155,.005,.007,.001,.001,seal,0,inset).rotation.z=x*9
   }
  }
  for(const [radius,z,h,mat] of [[.037,.006,.009,seal],[.033,.012,.008,edge],[.021,.016,.009,alloy],[.016,.031,.029,edge]]){
   cyl(.049,0,z,radius,h,mat,radius,inset).rotation.x=PI/2
  }
  const lever=group(.049,0,.049,inset);
  box(-.046,0,0,.124,.032,.026,paint('#eee7df',.274,.793),.012,lever);
  box(-.054,0,.012,.092,.014,.003,edge,.001,lever);
  for(let n=0;n<4;n++)box(-.071-n*.005,0,.0136,.001,.01,.0009,seal,0,lever);
  for(const h of [.27,2.319]){
   box(.583,h,0,.009,.23,.073,alloy,.003,leaf);
   for(const s of [-1,1])cyl(.588,h+s*.08,0,.004,.004,seal,.004,leaf).rotation.z=PI*.5
  }
  box(.585,1.02,0,.008,.219,.073,edge,.002,leaf);
  box(.591,1.02,0,.008,.029,.019,seal,.003,leaf);
  layout.doorPivots.push(pivot);
  if(doors[i]&&!passed.includes(i)){
   if(state.fresh===i){
    motion(t=>{
     const u=clamp((t-.25)/.84,0,1);
     pivot.rotation.y=u*u*(3-2*u)*PI*.5;
     lever.rotation.z=.53*Math.sin(PI*clamp(t/.56,0,1))
    },pivot)
   }else pivot.rotation.y=PI*.5
  }else if(i===state.lastThrough){
   motion(t=>{const u=clamp(t/.81,0,1);pivot.rotation.y=PI*.5*(1-u*u*(3-2*u))},pivot)
  }
 }
 if(['unseal','invite','offer','teacher','closing'].includes(act)){
  if(act==='teacher')target(.16,1.018,-2.827,.18,-3.408);
  else target(act==='invite'?.134:0,1.018,-2.596,0,-1.917)
 }
 if(act==='pass'){
  layout.bounds[3]=returnZ08+1.38;layout.exitDelay=state.fresh===who?1.12:0;
  for(let s of [-1,1])block(at+s*8.526,returnZ08+.57,16,2)
 }
 if(['sensor','open','pass'].includes(act)){
  const sensor=act==='sensor',opening=act!=='pass';
  target(at-(opening?.434:0),sensor?1.136:1.02,returnZ08-(sensor?.0135:opening?.062:.111),at-(opening?.32:0),returnZ08-.8)
 }
 if(act==='choice'){
  // Cut from the seated group to this pupil's own chair-side standing mark.
  const [x,z]=seats[who];
  layout.start=[x+(x<0?-1:1)*1.046,1.6,z+.673,x,.769,z];
  target(x,.769,z-.19,x,z-1.127)
 }
 if(act==='yieldPen'){
  const [x,z]=classSpots08[who];target(x,1.038,z-.225,x,z)
 }
 if(act==='unseal')layout.start=[gatherX08[0],1.6,6.52,0,1.04,-2.66];
 if(signing||act==='open'||act==='sensor'){
  const [x,z]=classSpots08[who];layout.start=[x,1.6,z,0,1.013,-2.667]
 }
}

// Powder left in the pores of an erased slate. Arc fragments, felt tracks and dust
// share a rough face. Their colour stays on the board when the camera moves.
function chalkSlate08(){
 const rand=rng08(6428),map=textures.chalkSlate??=paintCanvas(1024,352,(c,w,h)=>{
  const stone=c.createLinearGradient(0,0,0,h);
  stone.addColorStop(0,'#32363d');stone.addColorStop(.67,'#3e4349');stone.addColorStop(1,'#353b42');
  c.fillStyle=stone;c.fillRect(0,0,w,h);
  for(let j=0;j<80;j++){
   const x=rand()*w,y=rand()*h,k=rand()*132+48,down=(rand()-.5)*110;
   c.lineCap='round';c.strokeStyle=rand()>.4?'rgba(232,227,207,.015)':'rgba(9,12,22,.05)';
   c.lineWidth=rand()*22+7;c.beginPath();c.moveTo(x-k,y);
   c.quadraticCurveTo(x,y-57,x+k,y+down);c.stroke();
   c.lineWidth=.68;
   for(let i=0;i<7;i++){
    const z=y-8+rand()*16;c.beginPath();c.moveTo(x-k,z);
    c.quadraticCurveTo(x,z-57,x+k,z+down);c.stroke()
   }
  }
  const pixels=c.getImageData(0,0,w,h);
  for(let i=0;i<pixels.data.length;i+=4){
   const a=(rand()-.5)*10+(rand()>.998?22:0);
   for(let k=0;k<3;k++)pixels.data[i+k]+=a
  }
  c.putImageData(pixels,0,0)
 });
 map.userData.persistent=true;
 return new THREE.MeshStandardMaterial({map,roughness:.728,metalness:.018})
}
