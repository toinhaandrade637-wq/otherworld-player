'use strict';
/* Real source-mesh route test. Drives the public walk controller and persistent
 * EP07Game rules. The only time jumps are forward game.advance() between stops;
 * actors walk under the same nav controller as the UI. Audio is explicitly synthetic
 * test data, not recorded production sound. A test operator pauses the rule clock
 * while switching people; this is not proof of multiplayer real-time completion. */
const assert=require('node:assert/strict'),path=require('node:path'),base=path.resolve(process.argv[2]||__dirname),T=require(base+'/three.min.js');
global.window=global;global.THREE=T;
require(base+'/ship.js');require(base+'/mechanisms.js');require(base+'/darkbox.js');
const W=require(base+'/walk.js'),Game=require(base+'/state.js');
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
 let lastToast='',captureEvent='',samples=0,contacts=[];
 const controller=W.mountProject({T,shipObj,ship,st,darkboxes,game,getState:()=>game.currentState(),camera:new T.PerspectiveCamera(),
  toast:m=>{lastToast=typeof m==='string'?m:JSON.stringify(m);},
  onCapture:(p,e)=>{captureEvent=e;},recordSample:cfg=>({tag:'QA_SYNTHETIC_STATION_'+cfg.station+'_'+(++samples),waveform:[0,.2,0,.7,.15,0],description:'模拟测试样本，不是播报或实录。'})
 });
 function sync(){
  const s=game.currentState(),q=st[s.station-1],elapsed=s.elapsed,localTime=elapsed-(s.stopNumber-1)*180,p=s.docked?Math.max(0,Math.min(1,localTime/1.4,(30-localTime)/1.3)):0;
  // Same coast-pose transform as main.js at actual dock; no origin-only fixture.
  ship.position.copy(q.mg.position);ship.rotation.y=q.yaw;shipObj.animation.setReturnGate(s.variant==='text'&&s.gateOpen);ship.updateMatrixWorld(true);
  for(let station of st){
   const active=station.id===s.station&&s.docked;
   station.m.update({...s,station:s.station,activeStation:s.station,active,dockProgress:active?p:0,route:s.correctRoute==='up'?'upper':'lower',selected:s.selectedRoute==='up'?'upper':s.selectedRoute==='down'?'lower':null,locked:active&&s.lockRemaining>0,evidence:active&&!(station.id===1&&s.visit<2)?Math.min(1,Math.max(0,(localTime-5)/8)):0},elapsed);
   station.mg.updateMatrixWorld(true);
  }
  for(let d of darkboxes)d.update?.({...s,recordActive:s.docked&&localTime<4},elapsed);
  ship.updateMatrixWorld(true);controller.nav.refreshGeometry();return s;
 }
 function advance(t){let prev=game.currentState().elapsed;assert(t>=prev,'time cannot go back');game.advance(t-prev);return sync();}
 function go(x,z,{max=2800,tolerance=.085}={}){
  let a=controller.actor,n=controller.nav,frame=n.frames.get(a.frame),steps=0,stuck=0;
  const goal=W.localToWorld(frame,W.vec(x,a.foot.y,z)); // fixed world goal from physical frame, not camera.
  for(;steps<max;steps++){
   let p=n.world(a),d=goal.clone?goal.clone().sub(p):W.vec(goal.x-p.x,0,goal.z-p.z),dd=Math.hypot(d.x,d.z);
   if(dd<.018)break;
   let prev=p;
   a.yaw=Math.atan2(d.x,d.z) - (a.frame==='ship'?ship.rotation.y:st[game.currentState().station-1].yaw);
   controller.setInput('KeyW',true);controller.update(1/60);controller.setInput('KeyW',false);
   let next=n.world(a);let moved=Math.hypot(next.x-prev.x,next.z-prev.z);
   if(moved<1e-5)stuck++;else stuck=0;
   if(stuck>45)break;
  }
  let p=n.world(a),error=Math.hypot(goal.x-p.x,goal.z-p.z);
  assert(error<tolerance,`physical route blocked: station ${game.currentState().station} visit ${game.currentState().visit} actor ${a.id} local goal ${x},${z}, reached ${a.foot.x.toFixed(3)},${a.foot.z.toFixed(3)} error ${error.toFixed(3)}, collision ${n.obstructed(p,a.layer)}`);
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
  for(let i=0;i<36;i++)controller.update(1/60);
  if(early){
   assert.equal(game.currentState().pending.length,0,'pre-27:08 must not start confirmation');assert.equal(captureEvent,'route_reconfiguring','early refusal reason '+captureEvent);
   assert(!game.currentState().solved[id-1]);return {id,visit,senderFrames:steps,receiverFrames:total,route,early:true};
  }
  assert.equal(game.currentState().pending.length,1,'strict submit did not start real confirmation: '+captureEvent+' '+lastToast);
  advance(game.currentState().elapsed+1);
  s=game.currentState();
  if(wrong){assert(!s.solved[id-1]);assert.equal(s.lastResult?.code,'wrong');assert.equal(s.keys[id-1].status,'held');assert.equal(s.keys[id-1].holder,s.keys[id-1].owner);assert(Math.abs(s.locks[id-1]-s.elapsed-90)<1e-6);assert.equal(s.recordings[id-1].original,null);assert(s.recordings[0].original,'earlier recording lost');}
  else assert(s.solved[id-1],'correct geometry contact did not score');
  return {id,visit,senderFrames:steps,receiverFrames:total,route,wrong};
 }
 return {game,controller,st,ship,advance,sync,enterAt,playCurrent,senderToTable,contacts,readToast:()=>lastToast,readCapture:()=>captureEvent};
}
function runVariant(variant){
 console.log('\n=== '+variant+' actual persistent multi-station walk ===');
 let p=makeProject(variant),g=p.game,pass=0;
 function station(name,fn){try{let result=fn();RESULTS.push({variant,name,ok:true,...result});pass++;console.log('PASS',name,JSON.stringify(result));return true;}catch(e){RESULTS.push({variant,name,ok:false,error:e.message});console.error('FAIL',name,e.stack);return false;}}
 function playAt(time,cfg){p.enterAt(time);try{return p.playCurrent(cfg);}finally{p.controller.exit();}}
 let s1=station('1 first dock: physical recording and abstain',()=>playAt(8,{record:true,abstain:true}));
 const firstTag=g.currentState().recordings[0].original?.tag;
 for(let n of [2,3]){
  station(n+' original physical delivery',()=>{let s=p.enterAt((n-1)*180+8);try{return p.playCurrent({route:s.correctRoute});}finally{p.controller.exit();}});
 }
 station('4 first dock: actual wrong window, returned key and local 90s lock',()=>{
  let s=p.enterAt(560);assert(Math.abs(p.st[3].m.anchors.routeTongue.position.y+2.06)<1e-6);try{let result=p.playCurrent({route:'up',record:true,wrong:true});assert.equal(g.currentState().recordings[0].original?.tag,firstTag);return result;}finally{p.controller.exit();}
 });
 station('4 lock boundary and no docking at expiry',()=>{let l=g.currentState().locks[3];assert(l>g.currentState().elapsed);p.advance(l-.001);assert(g.currentState().locks[3]>g.currentState().elapsed);p.advance(l);assert(!g.currentState().docked);assert.equal(g.currentState().lockRemaining,0);return {lockExpires:l};});
 for(let n of [5,6]){
  station(n+' original physical delivery',()=>{let s=p.enterAt((n-1)*180+8);try{return p.playCurrent({route:s.correctRoute});}finally{p.controller.exit();}});
 }
 station('1 second dock: retained first recording, actual remaining key',()=>{let s=p.enterAt(1088);assert.equal(s.recordings[0].original?.tag,firstTag);try{return p.playCurrent({route:s.correctRoute});}finally{p.controller.exit();}});
 station('2,3 second dock: actual sealed selector rejects duplicate',()=>{
  let before=g.currentState().keysCount,frames=0;
  for(let n of [2,3]){const a=p.enterAt(1080+(n-1)*180+8);assert(a.solved[n-1]);try{frames+=p.senderToTable();assert(!p.controller.select(a.correctRoute),'sealed physical selector accepted duplicate');assert.equal(g.currentState().keysCount,before);}finally{p.controller.exit();}}
  return {count:g.currentState().keysCount,physicalFrames:frames};
 });
 station('4 second dock: actual moving rack pin changes from lower to upper socket',()=>{
  const m=p.st[3].m,a=m.anchors.routeTongue,pin=m.anchors.routePin;
  p.advance(1624);let y0=a.position.y,x0=pin.position.x;assert(Math.abs(y0+2.06)<1e-6);
  p.advance(1626);let y1=a.position.y,x1=pin.position.x;assert(y1>y0&&y1<.86);assert(x1>x0,'pin must withdraw while sliding');
  // The physical tongue is used by both variants. Keep the clock at 27:06
  // until the following physical pre-boundary test; a mismatch must be reported.
  return {rackY:[y0,y1],pin:[x0,x1]};
 });
  station('4 second dock before 27:08: actual contact refusal (route change)',()=>playAt(1627,{route:'up',early:true}));
 station('4 second dock 27:08: actual changed upper socket and 6th key',()=>{let s=p.enterAt(1628);try{assert(Math.abs(p.st[3].m.anchors.routeTongue.position.y-.86)<1e-6);assert(Math.abs(p.st[3].m.anchors.routePin.position.x+.22)<1e-6);return p.playCurrent({route:'up'});}finally{p.controller.exit();}});
 station('persistent state final: all six keys, not yet ended',()=>{
  let s=g.currentState();assert.equal(s.keysCount,6);assert(!s.complete);assert.equal(s.recordings[0].original?.tag,firstTag);return {keys:s.keysCount,elapsed:s.elapsed,phase:s.phase,worldContactCount:p.contacts.length};
 });
 console.log('SUMMARY',variant,pass,'/',RESULTS.filter(x=>x.variant===variant).length);
}
for(let v of modes){try{runVariant(v);}catch(e){RESULTS.push({variant:v,name:'setup',ok:false,error:e.stack});console.error('FATAL',v,e.stack);}}
console.log(JSON.stringify({results:RESULTS,passed:RESULTS.filter(x=>x.ok).length,total:RESULTS.length},null,2));
process.exitCode=RESULTS.some(x=>!x.ok)?1:0;
