'use strict';
/* Real source-mesh route test. Drives the public walk controller and persistent
 * EP07Game rules. The only time jumps are forward game.advance() between stops;
 * actors walk under the same nav controller as the UI. Clock advances at each actual movement tick. Audio is explicitly synthetic
 * test data, not recorded production sound. A test operator switches people without an added human decision delay
 * This is not proof of multiplayer real-time completion. */
const assert=require('node:assert/strict'),path=require('node:path'),base=path.resolve(process.argv[2]||__dirname),T=require(base+'/three.min.js');
global.window=global;global.THREE=T;
require(base+'/ship.js');require('./mechanisms-passenger.js');require(base+'/darkbox.js');
const W=require('./walk.js'),Game=require(base+'/state.js');
const PIDS=['aye','zhou','cheng','ji','chen','lin'],RESULTS=[];
const R=410,variants=process.argv.slice(3).filter(x=>['text','v3'].includes(x));
const modes=variants.length?variants:['text','v3'];
const arr=o=>[o.x,o.y,o.z];
function makeProject(variant){
 const shipObj=buildShip({THREE:T}),ship=shipObj.group,darkboxes=[];
 for(let [idx,y] of [[0,1.25],[1,-2.45]]){
  let d=buildDarkBox({THREE:T,darkboxBackWall:true});d.group.position.set(-2.4,y,5.9);d.group.rotation.y=Math.PI;if(idx)d.group.scale.y=-1;ship.add(d.group);darkboxes.push(d);
 }
 const st=Array.from({length:6},(_,i)=>{
  let a=Math.PI/2-i*Math.PI/3,yaw=Math.atan2(Math.cos(a),Math.sin(a)),mg=new T.Group(),m=buildMechanisms({THREE:T},i+1);
  mg.position.set(Math.cos(a)*R,0,Math.sin(a)*R);mg.rotation.y=yaw;mg.add(m.group);mg.updateMatrixWorld(true);return {id:i+1,a,yaw,mg,m};
 });
 const game=new Game({auto:false,variant});
 let frameCount=0; let lastToast='',captureEvent='',samples=0,contacts=[];
 const controller=W.mountProject({persistentRoster:()=>true,allowMirrorSeat:()=>false,T,shipObj,ship,st,darkboxes,game,getState:()=>game.currentState(),camera:new T.PerspectiveCamera(),
  toast:m=>{lastToast=typeof m==='string'?m:JSON.stringify(m);},
  onCapture:(p,e)=>{captureEvent=e;},recordSample:cfg=>({tag:'QA_SYNTHETIC_STATION_'+cfg.station+'_'+(++samples),waveform:[0,.2,0,.7,.15,0],description:'模拟测试样本，不是播报或实录。'})
 });
 function sync(){
  const s=game.currentState(),q=st[s.station-1],elapsed=s.elapsed,localTime=elapsed-(s.stopNumber-1)*180,p=s.docked?Math.max(0,Math.min(1,localTime/1.4,(30-localTime)/1.3)):0;
  // Same coast-pose transform as main.js at actual dock; no origin-only fixture.
  let t=elapsed,idx=Math.min(9,Math.floor(t/180)),i=idx%6,frac=t-idx*180,p0=Math.max(0,Math.min(1,(frac-30)/150)),e=p0*p0*(3-2*p0),a=st[i].a-e*Math.PI/3;if(t>=1650)a=s.variant==='v3'?st[3].a:st[3].a-(t-1650)/150*.28;
  ship.position.set(R*Math.cos(a),0,R*Math.sin(a));ship.rotation.y=Math.atan2(Math.cos(a),Math.sin(a));shipObj.animation.setTerminalState?.(s);shipObj.animation.setReturnGate(s.variant==='v3'&&!!s.whiteShipReady&&s.elapsed<1800);ship.updateMatrixWorld(true);
  for(let station of st){
   const active=station.id===s.station&&s.docked;
   station.m.update({...s,station:s.station,activeStation:s.station,active,dockProgress:active?p:0,route:s.correctRoute==='up'?'upper':'lower',selected:s.selectedRoute==='up'?'upper':s.selectedRoute==='down'?'lower':null,locked:active&&s.lockRemaining>0,evidence:active&&!(station.id===1&&s.visit<2)?Math.min(1,Math.max(0,(localTime-5)/8)):0},elapsed);
   station.mg.updateMatrixWorld(true);
  }
  for(let d of darkboxes)d.update?.({...s,recordActive:s.docked&&localTime<4},elapsed);
  ship.updateMatrixWorld(true);controller.nav.refreshGeometry();return s;
 }
 function advance(t){let prev=game.currentState().elapsed;assert(t>=prev,'time cannot go back');while(game.currentState().elapsed<t&&!game.currentState().complete&&!game.currentState().failed){let a=game.currentState().elapsed;game.advance(Math.min(1,t-a));}return sync();}
 function tick(){Game.stepFormalFrame(game,1/60,{beforeTick:()=>controller.physical.update(0),move:(h,next)=>{let t=next.elapsed,idx=Math.min(9,Math.floor(t/180)),i=idx%6,frac=t-idx*180,p0=Math.max(0,Math.min(1,(frac-30)/150)),e=p0*p0*(3-2*p0),a=st[i].a-e*Math.PI/3;if(t>=1650)a=next.variant==='v3'?st[3].a:st[3].a-(t-1650)/150*.28;ship.position.set(R*Math.cos(a),0,R*Math.sin(a));ship.rotation.y=Math.atan2(Math.cos(a),Math.sin(a));ship.updateMatrixWorld(true);controller.update(h)}});frameCount++;if(frameCount%60===0)sync();}
 function go(x,z,{max=2800,tolerance=.085}={}){
  let a=controller.actor,n=controller.nav,frame=n.frames.get(a.frame),steps=0,stuck=0;
  const goalNow=()=>W.localToWorld(frame,W.vec(x,a.foot.y,z)); // local destination moves rigidly with vessel.
  for(;steps<max;steps++){
   let goal=goalNow(),p=n.world(a),d=goal.clone?goal.clone().sub(p):W.vec(goal.x-p.x,0,goal.z-p.z),dd=Math.hypot(d.x,d.z);
   if(dd<.018||a.exited)break;
   let prev=p;
   a.yaw=Math.atan2(d.x,d.z) - (a.frame==='ship'?ship.rotation.y:st[game.currentState().station-1].yaw);
   controller.setInput('KeyW',true);tick();controller.setInput('KeyW',false);
   let next=n.world(a);let moved=Math.hypot(next.x-prev.x,next.z-prev.z);
   if(moved<1e-5)stuck++;else stuck=0;
   if(stuck>45)break;
  }
  let goal=goalNow(),p=n.world(a),error=Math.hypot(goal.x-p.x,goal.z-p.z);
  assert(error<tolerance||a.exited,`physical route blocked: station ${game.currentState().station} visit ${game.currentState().visit} actor ${a.id} local goal ${x},${z}, reached ${a.foot.x.toFixed(3)},${a.foot.z.toFixed(3)} error ${error.toFixed(3)}, elapsed ${game.elapsed} collision ${n.obstructed(p,a.layer)}`);
  return steps;
 }
 function senderToTable({record=false}={}){
  const nav=controller.nav,a=controller.actor,who=a.id.split(':')[1],idx=PIDS.indexOf(who),route=shipObj.anchors[a.layer==='upper'?'candidatePathUpper':'candidatePathLower'][idx],entry=shipObj.anchors[a.layer==='upper'?'upperHandoffEntry':'lowerHandoffEntry'];
  assert(route&&entry,'actual new room and handoff entry required');
  let steps=0;for(let p of route.slice(1,4))steps+=go(p[0],p[2]);for(let pt of [[entry[0],shipObj.anchors[a.layer==='upper'?'upperCorridor':'lowerCorridor'][2]],[entry[0],entry[2]+.35],[-2.4,3.72]])steps+=go(...pt);
  if(record){
   steps+=go(-3.17,5.15);
   assert(nav.inReach(a.id,'dark:'+a.layer+':recorder'),'actual recorder out of reach');
   assert(controller.record(),'record failed: '+lastToast);
   assert(game.currentState().recordings[game.currentState().station-1].original?.tag.startsWith('QA_SYNTHETIC'));
   steps+=go(-3.17,4.75);steps+=go(-2.40,4.75);
  }
  steps+=go(-2.4,5.23);
  for(let k of ['selector','keySlot','senderGrip'])assert(nav.inReach(a.id,'dark:'+a.layer+':'+k),`actual darkbox ${k} out of reach: ${JSON.stringify(a.foot)}`);
  return steps;
 }
 function receiverToWindow(layer){
  assert(controller.switchRole(layer),'failed to switch candidate '+layer);
  const a=controller.actor,n=controller.nav,s=game.currentState(),circuit=(game.physicalWindowCircuit?.('original')==='mirror'?'Mirror':'Original'),key='station'+s.station+':'+layer+circuit+'Grip';
  let steps=go(circuit==='Mirror'?.45:-.45,7.40);assert(n.inReach(a.id,key),'actual receiver handle out of reach '+key);
  let an=n.anchors.get(key),world=W.localToWorld(n.frames.get(an.frame),n.pos(an)),actual=st[s.station-1].m.anchors[layer+circuit+'Grip'].getWorldPosition(new T.Vector3());
  assert(Math.hypot(world.x-actual.x,world.y-actual.y,world.z-actual.z)<1e-5,'contact anchor must agree with Three world matrix');
  assert(controller.interact(),'receiver independent hold failed');assert(n.hasHold(a.id,key),'receiver grip not stored');
  contacts.push({station:s.station,visit:s.visit,layer,foot:arr(n.world(a)),anchor:arr(world)});
  return steps;
 }
 function enterAt(t){advance(t);if(controller.active)controller.exit();assert(controller.enter('sender'),'failed to mount current physical station');return game.currentState();}
 function playCurrent({route,record=false,abstain=false,wrong=false,early=false,checkBoth=true}={}){
  let s=game.currentState(),id=s.station,visit=s.visit,steps=senderToTable({record}),total=0;
  const actor=controller.actor;const senderBefore={...actor.foot};
  if(abstain){
   // No key submission; both approaches independently surveyed without a choice.
   if(checkBoth){total+=receiverToWindow('upper');total+=receiverToWindow('lower');assert(controller.switchRole('sender'));assert.deepEqual(controller.actor.foot,senderBefore);}
   assert(!game.currentState().solved[id-1]);return {id,visit,senderFrames:steps,receiverFrames:total,route:'abstain'};
  }
  assert(controller.select(route),'source selection failed '+lastToast);
  assert(controller.interact(),'actual sender handle failed: '+lastToast);
  const selectedLayer=route==='up'?'upper':'lower';
  if(checkBoth){let other=selectedLayer==='upper'?'lower':'upper';total+=receiverToWindow(other);}
  total+=receiverToWindow(selectedLayer);
  assert(controller.switchRole('sender'));assert.deepEqual(controller.actor.foot,senderBefore,'role swap changed sender foot');
  assert(controller.submit(),'physical contact submit failed '+lastToast);
  for(let i=0;i<36;i++)tick();
  if(early){
   assert.equal(game.currentState().pending.length,0,'pre-27:08 must not start confirmation');assert.equal(captureEvent,'route_reconfiguring','early refusal reason '+captureEvent);
   assert(!game.currentState().solved[id-1]);return {id,visit,senderFrames:steps,receiverFrames:total,route,early:true};
  }
  assert.equal(game.currentState().pending.length,1,'strict submit did not start real confirmation: '+captureEvent+' '+lastToast);
  for(let i=0;i<61;i++)tick();sync();
  s=game.currentState();
  if(wrong){assert(!s.solved[id-1]);assert.equal(s.lastResult?.code,'wrong');assert.equal(s.keys[id-1].status,'held');assert.equal(s.keys[id-1].holder,s.keys[id-1].owner);assert(Math.abs(s.locks[id-1]-s.lastResult.time-90)<1e-6);assert.equal(s.recordings[id-1].original,null);assert(s.recordings[0].original,'earlier recording lost');}
  else assert(s.solved[id-1],'correct geometry contact did not score');
  return {id,visit,senderFrames:steps,receiverFrames:total,route,wrong};
 }
 return {game,controller,st,ship,shipObj,advance,sync,go,tick,enterAt,playCurrent,senderToTable,receiverToWindow,contacts,get frames(){return frameCount},readToast:()=>lastToast,readCapture:()=>captureEvent};
}







const p=makeProject('text'),c=p.controller,n=c.nav,g=p.game,ship=p.ship,shipObj=p.shipObj,a=shipObj.anchors;
p.enterAt(2);let refs=new Map(n.actors);c.exit();p.advance(300); // source rule: between dock2 and dock3; no scored keys.
const ids=['orig:aye','mirror:aye','orig:zhou','mirror:zhou'];
function shipPose(next){let t=next.elapsed,idx=Math.min(9,Math.floor(t/180)),i=idx%6,frac=t-idx*180,p0=Math.max(0,Math.min(1,(frac-30)/150)),e=p0*p0*(3-2*p0),az=p.st[i].a-e*Math.PI/3;if(t>=1650)az=p.st[3].a-(t-1650)/150*.28;ship.position.set(R*Math.cos(az),0,R*Math.sin(az));ship.rotation.y=Math.atan2(Math.cos(az),Math.sin(az));ship.updateMatrixWorld(true);}
function routeDriver(routes,phase){
 const D=new Map(Object.entries(routes).map(([id,way])=>[id,{way,idx:0}]));let frames=0;
 while([...D.values()].some(q=>q.idx<q.way.length)&&frames<4200){
  let inputs={};for(let [id,q] of D){let o=n.actors.get(id),w=n.world(o),local=W.worldToLocal(n.frames.get('ship'),w);while(q.idx<q.way.length&&Math.hypot(q.way[q.idx][0]-local.x,q.way[q.idx][1]-local.z)<.035)q.idx++;if(q.idx>=q.way.length)continue;
   let [x,z]=q.way[q.idx],dx=x-local.x,dz=z-local.z,len=Math.hypot(dx,dz),den=Math.max(len,n.speed/60);inputs[id]=[dx/den,dz/den];}
  for(let id of Object.keys(inputs))assert.equal(n.actors.get(id),refs.get(id));
  if(phase==='sail'){g.advance(1/60);shipPose(g.currentState());assert(c.stepPrearrivalConcurrent(1/60,inputs));}
  else Game.stepFormalFrame(g,1/60,{beforeTick:()=>c.physical.update(0),move:(h,next)=>{shipPose(next);assert(c.stepDockConcurrent(h,inputs));c.physical.update(h);}});
  frames++;
 }
 assert([...D.values()].every(q=>q.idx>=q.way.length),'blocked '+phase+' '+JSON.stringify([...D].map(([id,d])=>[id,d.idx,n.actors.get(id).foot])));
 return frames;
}
function cabinPath(id){let i=PIDS.indexOf(id.split(':')[1]),actor=n.actors.get(id);return a[actor.layer==='upper'?'candidatePathUpper':'candidatePathLower'][i].slice(1).map(q=>[q[0],q[2]]);}
const pairReceiver=['orig:zhou','mirror:zhou'],pairSender=['orig:aye','mirror:aye'];
let paths={};for(let id of pairReceiver)paths[id]=cabinPath(id).concat([[3.75,2.25],[3.75,5.82],[3.85,6.25]]);let f1=routeDriver(paths,'sail');
let senderPaths={};for(let id of pairSender){let actor=n.actors.get(id),entry=a[actor.layer==='upper'?'upperHandoffEntry':'lowerHandoffEntry'],corr=a[actor.layer==='upper'?'upperCorridor':'lowerCorridor'];senderPaths[id]=cabinPath(id).slice(0,3).concat([[entry[0],corr[2]],[entry[0],entry[2]+.35],[-2.4,3.72],[-2.4,5.23]]);}
let f2=routeDriver(senderPaths,'sail');console.log('PRESTAGED',g.elapsed,'receiver frames',f1,'sender frames',f2);
assert(g.elapsed<360);p.enterAt(364);const station=3,st=p.st[2];
st.m.passenger.setAuthorized(true);st.m.passenger.update({authorized:true,docked:true,dockProgress:1});shipObj.animation.setPassengerGate(true);ship.updateMatrixWorld(true);st.mg.updateMatrixWorld(true);n.refreshGeometry();
 const fold=require('./fold-connector')(T,st);fold.update(8);st.mg.updateMatrixWorld(true);
 function polygonRects(face,mesh){
  mesh.geometry.computeBoundingBox();let b=mesh.geometry.boundingBox,top=b.max.y;
  let points=[[b.min.x,b.min.z],[b.max.x,b.min.z],[b.max.x,b.max.z],[b.min.x,b.max.z]].map(q=>st.mg.worldToLocal(mesh.localToWorld(new T.Vector3(q[0],top,q[1])))),zmin=Math.min(...points.map(q=>q.z)),zmax=Math.max(...points.map(q=>q.z)),out=[];
  function xs(z){let o=[];for(let i=0;i<points.length;i++){let a=points[i],b=points[(i+1)%points.length];if(z>=Math.min(a.z,b.z)-1e-6&&z<=Math.max(a.z,b.z)+1e-6&&Math.abs(a.z-b.z)>1e-8)o.push(a.x+(b.x-a.x)*(z-a.z)/(b.z-a.z));}return o.sort((a,b)=>a-b);}
  for(let i=0;i<40;i++){let z0=zmin+(zmax-zmin)*i/40,z1=zmin+(zmax-zmin)*(i+1)/40,x=xs(z0+1e-7),xx=xs(z1-1e-7);if(x.length<2||xx.length<2)continue;out.push({id:'physical_passenger_'+face+'_'+i,face,xMin:Math.max(x[0],xx[0]),xMax:Math.min(x.at(-1),xx.at(-1)),zMin:z0,zMax:z1,y:points[0].y,active:true});}return out;
 }
 let surface=[],obstacles=[];
 for(let [face,side] of [['A','upper'],['B','lower']]){
  let host=st.m.passenger[side].pieces[2];
  const deck=host.children.find(o=>o.name==='actual_passenger_antiskid_deck_section');
  surface.push(...polygonRects(face,deck));
  // Actual passenger railing members remaining after cut are conservatively
  // registered as obstacles. Structural parts beneath deck are excluded.
  for(let o of host.children){if(!o.isMesh||!o.geometry||o===deck)continue;o.geometry.computeBoundingBox();let bb=o.geometry.boundingBox.clone().applyMatrix4(new T.Matrix4().multiplyMatrices(st.mg.matrixWorld.clone().invert(),o.matrixWorld)),base=st.m.passenger[side].base,sign=face==='A'?1:-1;
   if(sign===1?bb.max.y<base+.22:bb.min.y>base-.22)continue;obstacles.push({id:'actual_remaining_rail_'+face+obstacles.length,face,xMin:bb.min.x,xMax:bb.max.x,zMin:bb.min.z,zMax:bb.max.z,yMin:bb.min.y,yMax:bb.max.y,active:true});}
 }
 const f=fold.provider();W.bindGeometry(n,{id:'station'+station+'FoldProposal',object:st.mg,provider:{getWalkSurfaces:()=>[...surface,...f.getWalkSurfaces()],getWalkObstacles:()=>[...obstacles,...f.getWalkObstacles().filter(o=>!(station===4&&o.id.startsWith('actual_fold_guard_B')))]}});fold.bindOrientedGuards(n);n.refreshGeometry();

assert.equal(c.actor.id,'orig:aye');assert(c.select('up'));assert(c.interact());
const zc=7.71,approach=[[3.85,zc],[.2,zc],[-.45,7.45]];
let fr=routeDriver(Object.fromEntries(pairReceiver.map(id=>[id,approach])),'dock');
assert(c.switchRole('upper'));assert.equal(c.actor.id,'orig:zhou');assert(c.interact());assert(c.switchRole('sender'));assert(c.submit());
for(let i=0;i<180&&!g.currentState().solved[2];i++)Game.stepFormalFrame(g,1/60,{beforeTick:()=>c.physical.update(0),move:(h)=>c.physical.update(h)});
assert(g.currentState().solved[2]);assert.equal(g.currentState().keysCount,1);console.log('ACTUAL_STATION3_KEY',g.elapsed,g.currentState().keysCount,'receiver frames',fr);
const ret=[[.2,zc],[3.85,zc],[3.85,6.25]];
let fr2=routeDriver(Object.fromEntries(pairReceiver.map(id=>[id,ret])),'dock');
for(let id of pairReceiver)assert.equal(n.actors.get(id).frame,'ship');
console.log('RETREAT_REAL_SHIP',g.elapsed,'receiver frames',fr2);
assert(g.elapsed<386.6,'must clear fold before retract starts');
let cabinReturn={};
for(let id of pairReceiver){let actor=n.actors.get(id),i=PIDS.indexOf(id.split(':')[1]),back=a[actor.layer==='upper'?'candidatePathUpper':'candidatePathLower'][i].slice(0,4).reverse().map(q=>[q[0],q[2]]);cabinReturn[id]=[[3.75,5.82],[3.75,2.25],...back];}
for(let id of pairSender){let actor=n.actors.get(id),i=PIDS.indexOf(id.split(':')[1]),entry=a[actor.layer==='upper'?'upperHandoffEntry':'lowerHandoffEntry'],corr=a[actor.layer==='upper'?'upperCorridor':'lowerCorridor'],back=a[actor.layer==='upper'?'candidatePathUpper':'candidatePathLower'][i].slice(0,4).reverse().map(q=>[q[0],q[2]]);cabinReturn[id]=[[-3.05,5.0],[-3.05,3.72],[entry[0],entry[2]+.35],[entry[0],corr[2]],...back];}
let cabinFrames=routeDriver(cabinReturn,'dock');for(let id of ids){let o=n.actors.get(id),i=PIDS.indexOf(id.split(':')[1]),q=a[o.layer==='upper'?'candidateUpper':'candidateLower'][i];assert.equal(o.frame,'ship');assert(Math.hypot(o.foot.x-q[0],o.foot.z-q[2])<.05);}
console.log('RETURN_REAL_CABINS',g.elapsed,cabinFrames);assert(g.elapsed<390);
for(let id of ids)assert.equal(n.actors.get(id),refs.get(id));
console.log('PASS source stage3 same-layer four actors preposition physically during sail, real original key scored by actual two-end grip, both receivers returned aboard before fold closes. No injected keys; no other station score claims.');
