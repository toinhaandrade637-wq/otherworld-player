'use strict';
/* Real source-mesh route test. Drives the public walk controller and persistent
 * EP07Game rules. The only time jumps are forward game.advance() between stops;
 * actors walk under the same nav controller as the UI. Clock advances at each actual movement tick. Audio is explicitly synthetic
 * test data, not recorded production sound. A test operator switches people without an added human decision delay
 * This is not proof of multiplayer real-time completion. */
const assert=require('node:assert/strict'),path=require('node:path'),base=path.resolve(process.argv[2]||__dirname),T=require(base+'/three.min.js');
global.window=global;global.THREE=T;
require(base+'/ship.js');require(base+'/mechanisms.js');require(base+'/darkbox.js');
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



const p=makeProject('text'),g=p.game,c=p.controller,a=p.shipObj.anchors;
p.enterAt(2);const rosterBefore=new Map(c.nav.actors),chen=c.actor;const initial={...chen.foot};p.senderToTable({record:true});
const reverse=[[-3.05,5.0],[-3.05,3.72],[a.upperHandoffEntry[0],a.upperHandoffEntry[2]+.35],[a.upperHandoffEntry[0],a.upperCorridor[2]],...a.candidatePathUpper[4].slice(0,4).reverse().map(q=>[q[0],q[2]])];
for(const pt of reverse)p.go(...pt);
assert(Math.hypot(chen.foot.x-initial.x,chen.foot.z-initial.z)<.085);assert(g.elapsed<30);
console.log('REAL_RETURN',g.elapsed,JSON.stringify(chen.foot),'same object',chen===rosterBefore.get(chen.id));c.exit();
// Scoring history is replay fixture, not a claim of six successful prior exchanges.
g.seek(1642,{replay:true});g.setAuto(false);assert.equal(g.currentState().keysCount,6);p.sync();assert(c.enterTerminal());
for(let [id,obj] of rosterBefore)assert.equal(c.nav.actors.get(id),obj);
const order=['cheng','lin','zhou','chen','aye','ji'],L=a.terminalLaneAnchors;
const destinations=new Map();for(let j=0;j<6;j++){let who=order[j],i=PIDS.indexOf(who);destinations.set('orig:'+who,{lane:j,way:a.candidatePathUpper[i].slice(1).map(q=>[q[0],q[2]]).concat([[3.75,2.25],[3.75,5.82],[8,5.82],[9.8,5.5],[10,4.4],[10.8,L[j][2]],[14.72,L[j][2]]]),idx:0});}
const syncShip=next=>{let t=next.elapsed,idx=Math.min(9,Math.floor(t/180)),i=idx%6,frac=t-idx*180,p0=Math.max(0,Math.min(1,(frac-30)/150)),e=p0*p0*(3-2*p0),az=p.st[i].a-e*Math.PI/3;if(t>=1650)az=p.st[3].a-(t-1650)/150*.28;p.ship.position.set(R*Math.cos(az),0,R*Math.sin(az));p.ship.rotation.y=Math.atan2(Math.cos(az),Math.sin(az));p.ship.updateMatrixWorld(true);p.shipObj.animation.setTerminalState?.(next);};
let frames=0,minDistance=Infinity,lastCount=0,tracks={};for(let [id,obj] of rosterBefore)tracks[id]={distance:0,maxStep:0};
while(!g.complete&&!g.failed&&g.elapsed<1800){
 Game.stepFormalFrame(g,1/60,{move:(h,next)=>{
  syncShip(next);let inputs={},previous=new Map();
  for(let [id,d] of destinations){let actor=c.nav.actors.get(id);if(actor.exited)continue;previous.set(id,{...actor.foot});
 // Shared corridor: one opposed cabin opens onto each merge. Yield until
 // partner has physically cleared its door, rather than phase through.
 let mate={'orig:lin':'orig:cheng','orig:chen':'orig:zhou','orig:ji':'orig:aye'}[id];
 if(mate&&d.idx<3){let m=c.nav.actors.get(mate),door=a.candidatePathUpper[PIDS.indexOf(id.slice(5))][3][0];if(!m.exited&&(m.foot.x<door+.70&&Math.abs(m.foot.z-2.25)<1.8))continue;}
 let q=d.way[d.idx];while(q&&Math.hypot(q[0]-actor.foot.x,q[1]-actor.foot.z)<(d.idx===2?.08:.037)){d.idx++;q=d.way[d.idx];}if(!q)continue;const dx=q[0]-actor.foot.x,dz=q[1]-actor.foot.z,dist=Math.hypot(dx,dz);inputs[id]=[dx/Math.max(dist,c.nav.speed*h),dz/Math.max(dist,c.nav.speed*h)];}
  assert(c.stepTerminalConcurrent(h,inputs));
  for(let [id,before] of previous){let obj=c.nav.actors.get(id);assert.equal(obj,rosterBefore.get(id));const dd=Math.hypot(obj.foot.x-before.x,obj.foot.z-before.z);tracks[id].distance+=dd;tracks[id].maxStep=Math.max(dd,tracks[id].maxStep);assert(dd<=c.nav.speed*h+.00001,'teleport '+id);}
  let active=[...c.nav.actors.values()].filter(o=>o.original&&!o.exited);for(let i=0;i<active.length;i++)for(let j=i+1;j<active.length;j++){let q=active[i],r=active[j],d=Math.hypot(q.foot.x-r.foot.x,q.foot.z-r.foot.z);minDistance=Math.min(minDistance,d);assert(d>=q.radius+r.radius-.001,'body overlap '+q.id+'/'+r.id+' '+d);}
 }});
 frames++;if(frames%120===0)p.sync();if(g.crossed.length!==lastCount){lastCount=g.crossed.length;console.log('CROSS',lastCount,g.elapsed,g.crossed.at(-1));}
 if(frames%600===0)console.log('PROGRESS',g.elapsed,Array.from(destinations,([id,d])=>[id,d.idx,Math.round(c.nav.actors.get(id).foot.x*100)/100,Math.round(c.nav.actors.get(id).foot.z*100)/100]));
}
console.log('FINAL',JSON.stringify({keys:g.currentState().keysCount,crossed:g.crossed.length,successAt:g.successAt,failed:g.failed,frames,minDistance,tracks}));
assert(g.complete,'terminal parallel schedule did not complete');
