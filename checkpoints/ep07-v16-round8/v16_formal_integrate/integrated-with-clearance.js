'use strict';
/* Real source-mesh route test. Drives the public walk controller and persistent
 * EP07Game rules. The only time jumps are forward game.advance() between stops;
 * actors walk under the same nav controller as the UI. Clock advances at each actual movement tick. Audio is explicitly synthetic
 * test data, not recorded production sound. A test operator switches people without an added human decision delay
 * This is not proof of multiplayer real-time completion. */
const assert=require('node:assert/strict'),path=require('node:path'),base=path.resolve(process.argv[2]||__dirname),T=require(base+'/three.min.js');
global.window=global;global.THREE=T;
require(base+'/ship.js');require(base+'/characters.js');require(base+'/hero.js');require(base+'/central_transfer.js');require(base+'/scan_rocks.js');require(base+'/cargo-demo.js');require(base+'/islands.js');require('./mechanisms.js');require(base+'/darkbox.js');
const W=require('./walk.js'),Game=require(base+'/state.js');
const PIDS=['aye','zhou','cheng','ji','chen','lin'],RESULTS=[];
const R=410,variants=process.argv.slice(3).filter(x=>['text','v3'].includes(x));
const modes=variants.length?variants:['text','v3'];
const arr=o=>[o.x,o.y,o.z];
function makeProject(variant){
 const shipObj=buildShip({THREE:T}),ship=shipObj.group,darkboxes=[];if(global.upgradeShipProps)upgradeShipProps({THREE:T},shipObj);const cast=EP07Characters.create(T);
 for(let [idx,y] of [[0,1.25],[1,-2.45]]){
  let d=buildDarkBox({THREE:T,darkboxBackWall:true});d.group.position.set(-2.4,y,5.9);d.group.rotation.y=Math.PI;if(idx)d.group.scale.y=-1;ship.add(d.group);darkboxes.push(d);
 }
 const st=Array.from({length:6},(_,i)=>{
  let a=Math.PI/2-i*Math.PI/3,yaw=Math.atan2(Math.cos(a),Math.sin(a)),mg=new T.Group(),m=buildMechanisms({THREE:T},i+1);
  mg.position.set(Math.cos(a)*R,0,Math.sin(a)*R);mg.rotation.y=yaw;mg.add(m.group);mg.updateMatrixWorld(true);return {id:i+1,a,yaw,mg,m};
 });
 const game=new Game({auto:false,variant});
 let frameCount=0; let lastToast='',captureEvent='',samples=0,contacts=[];
 const controller=W.mountProject({persistentRoster:()=>true,allowMirrorSeat:()=>false,actorProfile:id=>cast.profile(id),confirmationDelay:(station,visit,variant)=>variant==='text'&&station===4&&visit===2?6:1,T,shipObj,ship,st,darkboxes,game,getState:()=>game.currentState(),camera:new T.PerspectiveCamera(),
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
 return {cast,game,controller,st,ship,shipObj,advance,sync,go,tick,enterAt,playCurrent,senderToTable,receiverToWindow,contacts,get frames(){return frameCount},readToast:()=>lastToast,readCapture:()=>captureEvent};
}








const p=makeProject('text'),c=p.controller,n=c.nav,g=p.game,ship=p.ship,shipObj=p.shipObj,a=shipObj.anchors,glue=require('./formal-glue');
p.enterAt(2);let refs=new Map(n.actors),rigs=new Map();for(let [id,o] of refs){const model=p.cast.make(id);ship.parent?.add(model);rigs.set(id,model);const profile=p.cast.profile(id);assert.equal(o.eye,profile.eye);assert.equal(o.height,profile.height);}
const rigIds=new Map([...rigs].map(([id,r])=>[id,r.uuid]));c.exit();
const stageRows=[],sceneRows=[];
function syncRigs(label,ids){let max=0;for(let id of ids){let obj=n.actors.get(id),rig=rigs.get(id);assert.equal(obj,refs.get(id));assert.equal(rig.uuid,rigIds.get(id));p.cast.updateFromNav(rig,n,obj,{force:true,time:g.elapsed,visible:true});let w=n.world(obj),error=Math.hypot(rig.position.x-w.x,rig.position.y-w.y,rig.position.z-w.z);max=Math.max(max,error);assert(error<.0001,'native rig root vs nav foot '+id+' '+error);}
 console.log('NATIVE_RIGS',label,ids.length,max);}
function checkHand(id){let o=n.actors.get(id),r=rigs.get(id);assert(o.hold);p.cast.updateFromNav(r,n,o,{force:true,time:g.elapsed,visible:true});let target=p.cast.navAnchorWorld(n,o.hold);let error=p.cast.contactError(r,target,'R');console.log('NATIVE_GRIP',id,o.hold,error);return error;}
let artClearance=null;function loadActualIsland(station){let st=p.st[station-1],groups=[];for(let face of ['A','B']){let ob=buildIsland({THREE:T},station,face),group=ob.group||ob;group.position.y+=(face==='A'?1.25:-2.45);if(face==='B')group.rotation.z+=Math.PI;st.mg.add(group);groups.push(group);group.updateMatrixWorld(true,true);let meshes=0,min=Infinity;group.traverse(o=>{if(!o.isMesh)return;meshes++;o.geometry.computeBoundingBox();let b=o.geometry.boundingBox.clone().applyMatrix4(new T.Matrix4().multiplyMatrices(st.mg.matrixWorld.clone().invert(),o.matrixWorld));if(b.max.x>=-1&&b.min.x<=4.7&&b.max.y>-(face==='A'?-1.25:4.3))min=Math.min(min,b.min.z);});sceneRows.push({station,face,meshes,nearestZ:min});}console.log('FROZEN_WORKSTATION_MESHES',sceneRows.slice(-2));artClearance=require('./island-clearance')(T,st,groups);}
function shipPose(next){let t=next.elapsed,idx=Math.min(9,Math.floor(t/180)),i=idx%6,frac=t-idx*180,p0=Math.max(0,Math.min(1,(frac-30)/150)),e=p0*p0*(3-2*p0),az=p.st[i].a-e*Math.PI/3;if(t>=1650)az=p.st[3].a-(t-1650)/150*.28;ship.position.set(R*Math.cos(az),0,R*Math.sin(az));ship.rotation.y=Math.atan2(Math.cos(az),Math.sin(az));ship.updateMatrixWorld(true);}
let activeFoldContext=null,lastWalkCrumbs={};
function routeDriver(routes,phase){lastWalkCrumbs={};for(let id of Object.keys(routes))lastWalkCrumbs[id]=[];
 const D=new Map(Object.entries(routes).map(([id,way])=>[id,{way,idx:0}]));let frames=0;
 while([...D.values()].some(q=>q.idx<q.way.length)&&frames<4200){
  let inputs={};for(let [id,q] of D){let o=n.actors.get(id),w=n.world(o),local=W.worldToLocal(n.frames.get('ship'),w);while(q.idx<q.way.length&&Math.hypot(q.way[q.idx][0]-local.x,q.way[q.idx][1]-local.z)<.035)q.idx++;if(q.idx>=q.way.length)continue;
   let [x,z]=q.way[q.idx],dx=x-local.x,dz=z-local.z,len=Math.hypot(dx,dz),den=Math.max(len,n.speed/60);inputs[id]=[dx/den,dz/den];}
  for(let id of Object.keys(inputs))assert.equal(n.actors.get(id),refs.get(id));
  if(phase==='sail'){g.advance(1/60);shipPose(g.currentState());assert(c.stepPrearrivalConcurrent(1/60,inputs));}
  else Game.stepFormalFrame(g,1/60,{beforeTick:()=>c.physical.update(0),move:(h,next)=>{shipPose(next);if(activeFoldContext){const {fold,station,dock,st}=activeFoldContext,local=next.elapsed-dock,occ=!glue.foldOccupancy(g,n,station).clear;let f=fold.update(local,occ);assert(f.ok,'unsafe occupied fold '+JSON.stringify(f));shipObj.animation.setPassengerGate(f.ready);st.m.passenger.update({authorized:local<30,docked:local<30,dockProgress:Math.max(0,Math.min(1,local/1.4,(30-local)/1.3))});st.mg.updateMatrixWorld(true);}assert(c.stepDockConcurrent(h,inputs));if(artClearance)for(let id of Object.keys(inputs))assert(artClearance.test(n.actors.get(id),n),'actual frozen island art triangle body collision');c.physical.update(h);}});
  frames++;if(frames%4===0)for(let id of Object.keys(routes)){let w=n.world(n.actors.get(id)),q=W.worldToLocal(n.frames.get('ship'),w);lastWalkCrumbs[id].push([q.x,q.z]);}
 }
 assert([...D.values()].every(q=>q.idx>=q.way.length),'blocked '+phase+' '+JSON.stringify([...D].map(([id,d])=>[id,d.idx,n.actors.get(id).foot])));
 return frames;
}
function cabinPath(id){let i=PIDS.indexOf(id.split(':')[1]),actor=n.actors.get(id);return a[actor.layer==='upper'?'candidatePathUpper':'candidatePathLower'][i].slice(1).map(q=>[q[0],q[2]]);}

// Private audit of ten real windows; never show private answers on play UI.
for(let stop=0;stop<10;stop++){let station=stop%6+1,visit=Math.floor(stop/6)+1;let q=glue.preflight(g,Game,n,station,visit);console.log('WINDOW_BOUNDARY',station,visit,q.canStage,q.blockers.map(b=>b.id+':'+b.from+'→'+b.to));}
function runStage(station,visit,sailStart){
 const pre=glue.preflight(g,Game,n,station,visit);assert(pre.canStage);
 const pairReceiver=pre.required.filter(r=>r.role==='receiver').map(r=>r.id),pairSender=pre.required.filter(r=>r.role==='sender').map(r=>r.id),ids=pairReceiver.concat(pairSender);
 p.advance(sailStart);let paths={};for(let id of pairReceiver)paths[id]=cabinPath(id).concat([[3.75,2.25],[3.75,5.82],[3.85,6.25]]);let f1=routeDriver(paths,'sail');
 let senderPaths={};for(let id of pairSender){let actor=n.actors.get(id),entry=a[actor.layer==='upper'?'upperHandoffEntry':'lowerHandoffEntry'],corr=a[actor.layer==='upper'?'upperCorridor':'lowerCorridor'];senderPaths[id]=cabinPath(id).slice(0,3).concat([[entry[0],corr[2]],[entry[0],entry[2]+.35],[-2.4,3.72],[-2.4,5.23]]);}
 let f2=routeDriver(senderPaths,'sail');const dock=(visit-1)*1080+(station-1)*180;
 assert(g.elapsed<dock);console.log('PRESTAGED',station,visit,g.elapsed,f1,f2);syncRigs('prearrival',ids);
 // Physical scene assembly from the frozen review, not old V15 workstations.
 p.enterAt(dock+4);const st=p.st[station-1];loadActualIsland(station);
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
 const f=fold.provider();W.bindGeometry(n,{id:'station'+station+'FoldProposal',object:st.mg,provider:{getWalkSurfaces:()=>[...surface.map(q=>({...q,active:fold.ready})),...fold.provider().getWalkSurfaces()],getWalkObstacles:()=>[...obstacles,...fold.provider().getWalkObstacles().filter(o=>!(station===4&&o.id.startsWith('actual_fold_guard_B')))]}});fold.bindOrientedGuards(n);n.refreshGeometry();activeFoldContext={fold,station,dock,st};


 const oracleRoute=Game.correctAt(station,visit,'text');
 assert.equal(oracleRoute,'up'); // internal fixture only, no blind play claim.
 assert.equal(c.actor.id,pairSender[0]);assert(c.select(oracleRoute));assert(c.interact());let senderHand=checkHand(c.actor.id);
 const zc=station===3?7.71:7.85,approach=[[3.85,zc],[.2,zc],[-.45,7.45]],receiverApproach=Object.fromEntries(pairReceiver.map(id=>[id,approach]));
 if(station===4){let e=fold.ends.find(e=>e.face==='B'),midRoute=[];for(let [r,poly] of [[e.pivot,e.pp],[e.hinge,e.poly],[e.tipRoot,e.tipPoly]]){let center=new T.Vector3();poly.forEach(v=>center.add(v));center.multiplyScalar(1/poly.length);let q=ship.worldToLocal(r.localToWorld(center));midRoute.push([q.x,q.z]);}
 let cx=3.85+Math.sin(st.m.passenger.lower.theta)*(zc-6.7);receiverApproach[pairReceiver[1]]=[[cx,zc],...midRoute,[.2,zc],[-.45,7.45]];}
 let fr=routeDriver(receiverApproach,'dock');const receiverCrumbs=lastWalkCrumbs;
 assert(c.switchRole('upper'));assert.equal(c.actor.id,pairReceiver[0]);assert(c.interact());let receiverHand=checkHand(c.actor.id);assert(c.switchRole('sender'));assert(c.submit());
 for(let i=0;i<420&&!g.currentState().solved[station-1];i++)Game.stepFormalFrame(g,1/60,{beforeTick:()=>c.physical.update(0),move:(h)=>c.physical.update(h)});
 assert(g.currentState().solved[station-1]);let signed=g.elapsed;console.log('ACTUAL_KEY',station,visit,signed,g.currentState().keysCount,'native hand errs',senderHand,receiverHand);
 const ret=[[.2,zc],[3.85,zc],[3.85,6.25]],returnRoutes=Object.fromEntries(pairReceiver.map(id=>[id,ret]));
 if(station===4){returnRoutes[pairReceiver[1]]=receiverCrumbs[pairReceiver[1]].slice().reverse().concat([[3.85,6.25]]);}
 let fr2=routeDriver(returnRoutes,'dock');
 for(let id of pairReceiver)assert.equal(n.actors.get(id).frame,'ship');let aboard=g.elapsed;assert(glue.foldOccupancy(g,n,station).clear);assert(aboard<dock+26.6);
 let cabinReturn={};
 for(let id of pairReceiver){let actor=n.actors.get(id),i=PIDS.indexOf(id.split(':')[1]),back=a[actor.layer==='upper'?'candidatePathUpper':'candidatePathLower'][i].slice(0,4).reverse().map(q=>[q[0],q[2]]);cabinReturn[id]=[[3.75,5.82],[3.75,2.25],...back];}
 for(let id of pairSender){let actor=n.actors.get(id),i=PIDS.indexOf(id.split(':')[1]),entry=a[actor.layer==='upper'?'upperHandoffEntry':'lowerHandoffEntry'],corr=a[actor.layer==='upper'?'upperCorridor':'lowerCorridor'],back=a[actor.layer==='upper'?'candidatePathUpper':'candidatePathLower'][i].slice(0,4).reverse().map(q=>[q[0],q[2]]);cabinReturn[id]=[[-3.05,5.0],[-3.05,3.72],[entry[0],entry[2]+.35],[entry[0],corr[2]],...back];}
 let cabinFrames=routeDriver(cabinReturn,'dock');for(let id of ids){assert.equal(n.actors.get(id),refs.get(id));assert(glue.assertCabin(n.actors.get(id),shipObj));}
 assert(g.elapsed<dock+30);syncRigs('returned cabin',ids);
 console.log('RETURN_REAL_CABINS',station,visit,g.elapsed,cabinFrames);
 console.log('FROZEN_ISLAND_BODY_CLEARANCE',station,JSON.stringify(artClearance.stats()));artClearance=null;stageRows.push({station,visit,prestageFrames:f1+f2,signed,aboard,cabin:g.elapsed,receiverFrames:fr+fr2,senderHand,receiverHand});
 // Explicitly retire support only after ACTUAL physical clearance. Actual
 // fold animation update at source clock; do not move actors or use score.
 assert(glue.foldOccupancy(g,n,station).clear);
 if(g.elapsed<dock+26.6)p.advance(dock+26.6);fold.update(g.elapsed-dock,false);if(g.elapsed<dock+28.65)p.advance(dock+28.65);fold.update(g.elapsed-dock,false);assert(!fold.ready);activeFoldContext=null;
 n.clearPrefix('station'+station+'FoldProposal:');for(let k of [...n.frames.keys()])if(k.startsWith('actualOrientedFoldGuard:'+station+':')){n.obstacles=n.obstacles.filter(q=>q.frame!==k);n.frames.delete(k);}n.grid=null;
 c.exit();p.advance(dock+30);assert(glue.foldOccupancy(g,n,station).clear);
}
runStage(3,1,300);
runStage(4,2,1560);
assert.equal(g.currentState().keysCount,2);assert(g.currentState().solved[2]&&g.currentState().solved[3]);g.advance(1800-g.elapsed);assert(g.failed);assert(!c.enterTerminal());for(let [id,ref] of refs)assert.equal(n.actors.get(id),ref);
console.log('INTEGRATED_RESULT',JSON.stringify({frozen:'6cfca61dc16550a8b3f1e4b2fd899fc14dac7d45b9f1ca759496113e4d55d3a4',stageRows,sceneRows,keys:g.currentState().keysCount,failed:g.failed,identityCount:refs.size,rigCount:rigIds.size}));
