// Browser regression. Measurements use world-space triangles or live controller
// queries, not the dimensions declared in the asset ledger.
function testScale08(){
 const require=(v,label)=>{if(!v)throw Error('EP08 '+label+' '+JSON.stringify({act:story.act,who:story.who,feet}))};
 const round=x=>Number(x.toFixed(4)), pt=(x,y,z)=>v3(x,y,z);
 const result={units:'m',coach:{},classroom:{},doors:[],returnChecks:[],route:{}};
 const prevCast=classCast,prevBlock=blocking;
 const advance=(t=3)=>{elapsed=t;moves.forEach(f=>f(t,.033));world.updateMatrixWorld(true)};
 const load=(act,who=0,phase=0,extra={})=>{
  preview=null;crossing=null;story={...opening08(),act,who,phase,...extra};buildWorld();advance()
 };
 const walk=()=>{
  navigate();let n=0,travel=0;
  while((path08Now||standby)&&n++<2400){
   const foot={...feet};frameWalk(.04);advance(elapsed+.04);travel+=distance(foot,feet);
   require(stands(feet.x,feet.z),'unwalkable path')
  }
  require(nearby()&&facing()&&!path08Now&&!standby,'unreachable action');return round(travel)
 };
 const sample=()=>{
  const list=[];
  world.traverseVisible(o=>{
   if(o.isMesh&&!o.material.transparent&&!o.material.isShaderMaterial)list.push(o)
  });
  return (p,d,max=4)=>{
   const ray=new THREE.Raycaster(p,d,0,max);
   const hits=ray.intersectObjects(list,false);
   return hits.map(h=>h.distance)
  }
 };
 const down=(ray,x,y,z)=>round(y-ray(pt(x,y,z),pt(0,-1,0),y+.15)[0]);
 const gap=(ray,x,y,z)=>{
  const p=pt(x,y,z);
  return round(ray(p,pt(-1,0,0),3)[0]+ray(p,pt(1,0,0),3)[0])
 };
 // Scan out from a legal point. Add back the radius on each side to
 // distinguish geometric clearance from the centreline range.
 const corridor=(x,z,confirm=false)=>{
  require(stands(x,z,confirm),'blocked centre');
  let width=2*radius08;
  for(const sign of [-1,1]){
   let lo=0,hi=0;
   while(hi<4&&stands(x+sign*hi,z,confirm))hi+=.05;
   require(hi<4,'missing side collision');
   for(let k=0;k<15;k++){
    const h=(lo+hi)*.5;
    if(stands(x+sign*h,z,confirm))lo=h;else hi=h
   }
   width+=lo
  }
  return round(width)
 };
 const previewCheck=label=>{
  const before=JSON.stringify(story),f={...feet},c=camera.position.clone(),q=camera.quaternion.clone(),zoom=camera.fov;
  const group=layout.graduates?.map(g=>g.student.position.clone());
  previewScene(2);
  if(label==='key'){
   previewScene(11);
   require(layout.flyOnly&&roomID==='station'&&layout.terminal&&layout.keyRing,'exterior must use the live train and station');
   const start={...feet};
   keys.add('w');frameWalk(.05);keys.clear();
   require(!distance(feet,start),'fly camera moved actor')
  }
  require(!issue('use'),'preview advanced');
  resume();world.updateMatrixWorld(true);
  const err={label,feet:round(distance(f,feet)),eye:round(c.distanceTo(camera.position)),
   angleDegrees:round(q.angleTo(camera.quaternion)*180/PI),fovDegrees:round(Math.abs(camera.fov-zoom))};
  if(group)err.graduates=round(Math.max(...group.map((p,i)=>p.distanceTo(layout.graduates[i].student.position))));
  result.returnChecks.push(err);
  require(before===JSON.stringify(story)&&stands(feet.x,feet.z),'lost progress on preview');
  require(err.feet<.002&&err.eye<.002&&err.angleDegrees<.1&&err.fovDegrees<.1&&!(err.graduates>.01),'preview jump '+JSON.stringify(err))
 };
 classCast=true;blocking=false;marks08={class:[],station:[]};load('key');
 const car=result.coach,xc=0,zc=-3.23;
 let U=sample();
 car.opening=gap(U,xc,1.25,-3.323);
 car.headroom=round(U(pt(xc,.3,-3.59),pt(0,1,0))[0]+.3);
 car.walkWidth=corridor(xc,zc);
 car.eye=round(camera.position.y);
 const P=world.getObjectByName('钥匙').getWorldPosition(v3());
 car.platformSeat=down(U,P.x+.057,.69,P.z);
 car.keyBase=round(P.y);
 car.floor=[-5.98,-3.7,-3.22,-2.92,-1.41].map(z=>down(U,0,.4,z));
 car.cushions=layout.coachSeats.map(({x,z})=>down(U,x,.88,z));
 require(Math.abs(car.eye-1.68)<.0005&&car.walkWidth>=.90,'car scale');
 require(car.floor.every(y=>Math.abs(y)<.03),'coach sill');
 require(Math.abs(P.y-car.platformSeat)<.018,'floating key');
 require(car.opening>.84&&car.headroom>1.95&&car.walkWidth<=car.opening+.004,'train doorway');
 require(car.cushions.length===6&&car.cushions.every(y=>y>.38&&y<.56),'seats');
 U=null;car.walkToKey=walk();previewCheck('key');
 const original=JSON.stringify(story),oldFoot={...feet},oldEye=camera.position.clone();
 previewScene(9);startLesson08();
 require(lesson08&&story.act==='choice'&&!story.choices.some(Boolean)&&!layout.bays,'invalid first visit');
 walk();require(issue('stay')&&story.act==='choice'&&story.who===1,'first visit interrupted');
 previewScene(12);require(layout.bays&&layout.rosterStatus==='closed'&&!issue('sign'),'preview leak');
 endLesson08();
 require(!lesson08&&preview===null&&JSON.stringify(story)===original&&distance(oldFoot,feet)<.0001&&oldEye.distanceTo(camera.position)<.0001,'standalone rehearsal leak');
 result.route.lessonRestored=true;
 feet={x:xc,z:zc};viewpoint();previewCheck('bridge');
 let classInfo=result.classroom;
 classCast=false;load('choice');
 let C=sample();const loc=layout.desks;
 viewpoint();classInfo.eye=round(camera.position.y);
 require(Math.abs(classInfo.eye-1.68)<.0005,'class eye level');
 // Check world-space intersections between adjacent support bounds, including
 // the internal links. Floor reference comes from the exposed slab by each foot.
 const contacts=layout.bearings.map(({kind,chain})=>{
  const boxes=chain.map(o=>new THREE.Box3().setFromObject(o,true));
  const base=boxes[0],centre=base.getCenter(pt(0,0,0));
  const floor=down(C,base.max.x+.056,.083,centre.z);
  require(Number.isFinite(floor)&&Math.abs(floor)<.001,'floor reference '+kind);
  require(Math.abs(base.min.y-floor)<.001,'grounding '+kind+' '+base.min.y);
  for(let i=1;i<boxes.length;i++)require(boxes[i-1].intersectsBox(boxes[i]),'separated support '+kind+' '+i);
  return round(Math.abs(base.min.y-floor)*1000)
 });
 classInfo.bearingCount=contacts.length;
 classInfo.floorGapMM=Math.max(...contacts);
 require(contacts.length===19,'missing support chain');
 // The paired faces must meet within 0.1 mm. A model origin does not
 // certify either the underside of the fitting or its mating surface.
 function jointMM(chain,axis){
  const bounds=chain.map(o=>new THREE.Box3().setFromObject(o,true));
  return bounds.slice(1).map((b,i)=>{
   const gap=(b.min[axis]-bounds[i].max[axis])*1000;
   require(Math.abs(gap)<.1&&b.clone().expandByScalar(.0001).intersectsBox(bounds[i]),'joint '+axis+' '+gap);
   return round(gap)
  })
 }
 classInfo.clockJointsMM=jointMM(layout.clockJoints,'z');
 classInfo.outerGalleryJointsMM=layout.postJoints.map(chain=>jointMM(chain,'y'));
 require(classInfo.outerGalleryJointsMM.length===7,'seven outer supports');
 const board=layout.board.slice(),front=C(pt(0,2.39,-4),pt(0,0,-1))[0];
 require(!layout.bays&&layout.rosterStatus==='absent'&&!layout.doorPivots.length,'premature doors or roster');
 require([-2.6,0,2.6].every(x=>!stands(x,-4.73)&&stands(x,-4.49)),'front tray clearance');
 for(const side of [-1,1]){
  require(!stands(side*6.7,5.3)&&stands(side*6.58,5.3),'skirting intrusion');
  for(let j=0;j<=100;j++){
   const z=-4.43+8.27*j/100;
   require(!stands(side*4.73,z)&&stands(side*4.64,z),'glass intrusion')
  }
 }
 classInfo.deskTops=loc.map(([x,z])=>down(C,x-.35,.9,z+.131));
 classInfo.seats=loc.map(([x,z])=>down(C,x,.57,z+.686));
 classInfo.lectern=down(C,.165,1.30,-2.667);
 classInfo.aisles=[(loc[0][0]+loc[1][0])/2,(loc[1][0]+loc[2][0])/2].map(x=>corridor(x,loc[0][1]));
 require(classInfo.deskTops.length===6&&classInfo.deskTops.every(y=>Math.abs(y-.769)<.002),'desk height');
 C=null;
 require(classInfo.seats.every(y=>Math.abs(y-.46)<.003),'chair height');
 require(Math.abs(classInfo.lectern-.992)<.002,'lectern height');
 require(classInfo.aisles.every(v=>Math.abs(v-1.34)<.002),'classroom clearance');
 const all={choices:Array(6).fill('leave'),doors:Array(6).fill(true)};
 load('pass',0,6,all);
 let D=sample();
 const back=D(pt(0,2.39,-4),pt(0,0,-1))[0];
 require(layout.bays&&layout.doorPivots.length===6&&Math.abs(front-back)<.001&&distance({x:board[0],z:board[2]},{x:layout.board[0],z:layout.board[2]})===0,'moving chalkboard');
 classInfo.boardDriftMM=round(1000*Math.abs(front-back));
 classInfo.boardToDoors=round(returnZ08+4+back);
 classInfo.windowChecks=202;
 for(let k=0;k<6;k++){
  const x=doorX[k],z=returnZ08;
  const w=gap(D,x,1.26,z),sill=down(D,x,.25,z);
  const clear=[-.45,0,.45].map(dx=>{
   const y=down(D,x+dx,.25,z);
   const head=D(pt(x+dx,.25,z),pt(0,1,0))[0]+.25;
   return round(head-y)
  });
  const h=Math.min(...clear);
  require(clear.every(v=>Math.abs(v-2.1)<.001)&&Math.abs(sill-.011)<.001,'threshold datums '+k+' '+[sill,...clear]);
  // With the leaf turned through ninety degrees its lever projects into the alcove.
  const leverLeft=round(D(pt(x,1.02,returnZ08+1.04),pt(1,0,0),1)[0]);
  const open={width:w,height:h,sill,clear,openLeverToAxis:leverLeft};
  require(w>=.90&&w<1.65&&h>=1.9,'physical opening '+k);
  result.doors.push(open)
 }
 D=null;
 for(let k=0;k<6;k++){
  if(k)load('pass',k,6,all);
  const width=corridor(doorX[k],returnZ08+.09,true);
  const d=result.doors[k];d.walkWidth=width;
  require(width>=.9&&width<=Math.min(d.width,2*d.openLeverToAxis)+.002,'walk width '+k);
  require(!issue('use')&&!stands(doorX[k],returnZ08+.09),'remote or early crossing');
  walk();require(issue('use')&&crossing,'crossing not armed');
  require(!issue('use')&&!setCamera(0),'crossing interrupted');
  for(let n=0;n<150&&crossing;n++)frameWalk(.04);
  require(story.passed.includes(k),'wrong owner');
 }
 // Standing in reach does not authorize operating an off-screen lever.
 // Keep the angle inside the old dot-product limit so the projection check matters.
 load('open',0,6,{choices:all.choices});
 feet={...goalFoot()};faceTarget();
 const originalAspect=camera.aspect,originalFov=camera.fov,aligned=heading;
 result.offscreen=[];
 for(const [width,height,fov] of [[390,820,72],[1280,720,25]]){
  camera.aspect=width/height;camera.fov=fov;camera.updateProjectionMatrix();
  heading=aligned;viewpoint();
  require(nearby()&&facing(),'aligned lever not operable');
  heading=aligned+PI/6;viewpoint();camera.updateMatrixWorld(true);
  const p=pt(focusPoint.x,focusPoint.y,focusPoint.z).project(camera);
  require(Math.abs(p.x)>1&&nearby(),'invalid off-screen fixture');
  require(!facing()&&!issue('use')&&story.act==='open'&&!story.doors[0],'lever opened off screen');
  result.offscreen.push({width,height,fov,projectedX:round(p.x),rejected:true})
 }
 camera.aspect=originalAspect;camera.fov=originalFov;camera.updateProjectionMatrix();
 classCast=true;
 load('invite',3,6,{choices:all.choices});walk();previewCheck('register');
 load('campus',0,6,{...all,passed:[0,1,2,3,4,5],exited:6});
 result.route.campusToGate=walk();previewCheck('campus');
 const actors=group();
 result.standingHeights=Array.from({length:7},(_,i)=>{
  const person=actor(i,0,0,0,'stand',0,actors);
  const b=new THREE.Box3().setFromObject(person,true);
  return round(b.max.y-b.min.y)
 });
 require(result.standingHeights.every(h=>h>1.48&&h<2.09),'cast scale');
 load('life',1,0);
 const track=sample();
 const run=track(pt(.17,.0025,0),pt(0,0,1),33)[0]+track(pt(.17,.0025,0),pt(0,0,-1),33)[0];
 const lane=gap(track,0,.0025,4.1);
 result.holds=testHolds08();
 result.track={insidePaintLength:round(run),insidePaintWidth:lane};
 require(run>59.88&&run<60.01&&lane>1.12&&lane<1.23,'lane markings');
 blocking=prevBlock;classCast=prevCast;load('arrival');
 return result
}

// Check the actual contact surfaces prior to static batching. Rotate each actor
// away from world axes so the test catches misuse of local coordinates.
function testHolds08(){
 const rig=group(),ray=new THREE.Raycaster(),result=[];
 const check=(ok,id)=>{if(!ok)throw Error('EP08 持物接触 '+id)};
 const mm=x=>Math.round(10000*x)/10;
 for(let i=0;i<6;i++){
  const a=actor(i,i-2,.71*i,.34*i-.8,'return',0,rig);
  const {keepsake,holds}=a.userData;a.updateWorldMatrix(true,true);
  check(holds.length===(i===1||i===3?1:2),a.name);
  const gapMM=holds.map(h=>{
   const p=keepsake.localToWorld(h.contact.clone()),n=h.normal.clone().transformDirection(keepsake.matrixWorld);
   ray.set(p.clone().addScaledVector(n,.03),n.clone().negate());
   const o=ray.intersectObject(keepsake,true).find(k=>k.object.visible&&!k.object.material.transparent);
   ray.set(p.clone().addScaledVector(n,-.003),n);
   const f=ray.intersectObject(h.hand,true)[0];
   check(o&&f&&f.point.distanceTo(o.point)<.001,a.name);
   const e=h.forearm.getWorldPosition(v3()),s=h.upper.getWorldPosition(v3());
   const w=h.forearm.parent.localToWorld(h.wrist.clone());
   check(Math.abs(s.distanceTo(e)/.302-w.distanceTo(e)/.256)<.0001,a.name);
   return mm(n.dot(f.point.clone().sub(o.point)))
  });
  const b=new THREE.Box3();keepsake.traverseVisible(o=>{if(o.isMesh&&!o.material.transparent)b.expandByObject(o,true)});
  const baseMM=mm(b.min.y);
  check(i===3?baseMM===0:baseMM>900,a.name);
  result.push({actor:a.name,prop:keepsake.name,gapMM,baseMM})
 }
 for(const book of [closedRoster08(0,1,0,rig),prop(6,0,1,0,rig,6)]){
  const base=new THREE.Box3().setFromObject(book,true).min.y;
  const pen=new THREE.Box3().setFromObject(book.userData.pen,true).min.y;
  check(Math.abs(base-1)<.0001&&Math.abs(pen-1-(book.userData.closed?.0268:.0148))<.0002,'点名册与红笔')
 }
 rig.visible=false;
 return result
}
