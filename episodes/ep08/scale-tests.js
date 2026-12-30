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
   require(layout.flyOnly,'external view walkable');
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
 require(car.eye>=1.45&&car.eye<=1.75&&car.walkWidth>.84,'car scale');
 require(car.floor.every(y=>Math.abs(y)<.03),'coach sill');
 require(Math.abs(P.y-car.platformSeat)<.018,'floating key');
 require(car.opening>.84&&car.headroom>1.95&&car.walkWidth<=car.opening+.004,'train doorway');
 require(car.cushions.length===6&&car.cushions.every(y=>y>.38&&y<.56),'seats');
 U=null;car.walkToKey=walk();previewCheck('key');
 feet={x:xc,z:zc};viewpoint();previewCheck('bridge');
 let classInfo=result.classroom;
 classCast=false;load('choice');
 let C=sample();const loc=layout.desks;
 classInfo.deskTops=loc.map(([x,z])=>down(C,x-.35,.9,z+.131));
 classInfo.seats=loc.map(([x,z])=>down(C,x,.57,z+.686));
 classInfo.lectern=down(C,.165,1.30,-2.667);
 classInfo.aisles=[(loc[0][0]+loc[1][0])/2,(loc[1][0]+loc[2][0])/2].map(x=>corridor(x,loc[0][1]));
 require(classInfo.deskTops.length===6&&classInfo.deskTops.every(y=>y>.69&&y<.83),'desk height');
 C=null;
 require(classInfo.seats.every(y=>y>.38&&y<.54),'chair height');
 require(classInfo.lectern>.89&&classInfo.lectern<1.23,'lectern height');
 require(classInfo.aisles.every(v=>v>.9),'classroom clearance');
 const all={choices:Array(6).fill('leave'),doors:Array(6).fill(true)};
 load('pass',0,6,all);
 let D=sample();
 for(let k=0;k<6;k++){
  const x=doorX[k],z=-5.29;
  const w=gap(D,x,1.26,z),h=round(D(pt(x,.25,z),pt(0,1,0))[0]+.25);
  // With the leaf turned through ninety degrees its lever projects into the alcove.
  const leverLeft=round(D(pt(x,1.02,-6.33),pt(-1,0,0),1)[0]);
  const open={width:w,height:h,openLeverToAxis:leverLeft};
  require(w>.80&&w<1.65&&h>2&&h<3.12,'physical opening '+k);
  result.doors.push(open)
 }
 D=null;
 for(let k=0;k<6;k++){
  if(k)load('pass',k,6,all);
  const width=corridor(doorX[k],-5.38,true);
  const d=result.doors[k];d.walkWidth=width;
  require(width>.76&&width<=Math.min(d.width,2*d.openLeverToAxis)+.002,'walk width '+k);
  require(!issue('use')&&!stands(doorX[k],-5.38),'remote or early crossing');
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
 result.track={insidePaintLength:round(run),insidePaintWidth:lane};
 require(run>59.88&&run<60.01&&lane>1.12&&lane<1.23,'lane markings');
 blocking=prevBlock;classCast=prevCast;load('arrival');
 return result
}
