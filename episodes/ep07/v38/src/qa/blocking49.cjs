// V7.4.2 replay, real hull triangles, original cast and real grip surfaces.
// Run from episodes/ep07/v38. Add --scene for both cameras at six islands,
// a real cast in the timeline and six physical shuttle keys. No game access.
'use strict';
const assert=require('node:assert/strict');
if(process.argv.includes('--scene')){checkScene();return;}
global.window=global;
const T=global.THREE=require('../three.min.js'),Game=require('../state.js');
const Nav=require('../walk.js'),IslandNav=require('../island_nav.js');
require('../ship.js');require('../characters.js');require('../actor-route-motion.js');
require('../voyage-white-route-data-v42.js');require('../voyage-white-v42.js');
require('../native-grasp-v41.js');const Contact=require('../key-custody-contact-v40.js');
const Blocking=require('../blocking49.js'),V=(...p)=>new T.Vector3(...p);
const game=new Game({auto:true,variant:'v7.4.2'});
for(const t of [1260,1289.999999,1440,1469.999999]){
 const s=game.seek(t);
 for(const side of ['original','mirror']){
  assert.equal(game.actorState(side).sealed,true);
  assert.equal(game.select('up',s.sender,side).code,'sealed');
  assert.equal(game.record({side}).code,'sealed');
  assert.equal(game.submit({side}).code,'sealed');
 }
 assert.equal(s.keysCount,5);
}
assert.equal(game.seek(200).keysCount,1);
assert.equal(game.actorState('mirror').sealed,false,'no first-visit disclosure');
const test=new Game({auto:false});
test.seek(209.5,{replay:false});
const p=[0,0,0],transfer={station:2,visit:1,route:'up',senderPosition:p,receiverPosition:p,
 senderGrip:p,receiverGrip:p,senderAnchor:p,receiverAnchor:p,senderHeld:true,receiverHeld:true,keyHeld:true,
 pushedFully:true,side:'original',senderId:'orig:zhou',receiverId:'orig:cheng',keyId:'K2'};
assert.equal(test.submit({...transfer,delay:.4999999}).code,'missed_dock');
assert.equal(test.windowAttemptUsed('original',2,1),false);
assert.equal(test.submit({...transfer,delay:.499999}).code,'processing');
assert.equal(test.advance(.499999).keys[1].confirmedAt,209.999999);
assert.equal(game.seek(1643.999999).keysCount,5);
assert.equal(game.seek(1644).whiteShipReady,true);
assert.equal(game.complete,false);
const nav=new Nav.NavWorld(),scene=new T.Group(),blue=buildShip({THREE:T}),white=require('../return-ship-v61.js').build(T);
scene.add(blue.group,white.group);blue.group.position.set(93,0,-17);blue.group.rotation.y=-1.37;
const cast=EP07Characters.create(T),actors=[];
for(const side of ['orig','mirror'])for(const {id} of Game.PLAYERS)actors.push(cast.make(side+':'+id,scene));
const boarding=require('../white-boarding.js').create(T,{blue,white,nav,IslandNav,game});
const tick=(t,v=t)=>boarding.tick(t,{solved:true,sourceSelected:true,visualElapsed:v});
assert.equal(tick(1683.9999).connected,false);
assert.throws(()=>Blocking.create(T,{shipObj:blue,whiteObj:white,actors,castFactory:cast,boarding}));
assert.equal(tick(1684).connected,true);
const clip=Blocking.create(T,{shipObj:blue,whiteObj:white,actors,castFactory:cast,boarding});
const state=JSON.stringify(game.currentState());
const solver=IslandNav.create(T,blue.group,{extraGroups:[white.group],
 bounds:[-15,8,boarding.inspect().dockZ-3,blue.anchors.returnGate[2]+12],
 radius:.25,height:1.83,step:.085,maxSlope:38});
const W=white.group,B=blue.group;
let minGap=Infinity,maxStep=0,maxYaw=0,nFoot=0,contacts=0,previous=null,maxTurnAt;
for(let i=0;i<=98*60;i++){
 const t=1684+i/60,q=clip.sample(t);
 assert.equal(q.rows.length,12);
 assert.deepEqual(q.aboard.slice().sort(),Object.entries(Game.BOARD_CUES).filter(([,cue])=>t>=cue).map(([id])=>'orig:'+id).sort());
 for(const [j,r] of q.rows.entries()){
  if(r.kind==='walk'){
   const p=B.worldToLocal(r.foot.clone()),answer=solver.legal(p.x,p.y,p.z);
   assert.ok(answer.ok,JSON.stringify([r.id,t,p,answer.code]));
   assert.ok(Math.abs(answer.position[1]-p.y)<.085);
   nFoot++;
  }
  if(previous){
   const old=previous.rows[j];assert.equal(old.rigUUID,r.rigUUID);
   maxStep=Math.max(maxStep,old.foot.distanceTo(r.foot));
   const d=r.yaw-old.yaw,delta=Math.abs(Math.atan2(Math.sin(d),Math.cos(d)))*180/Math.PI;
   if(delta>maxYaw){maxYaw=delta;maxTurnAt=[r.id,t];}
  }
  for(const b of q.rows.slice(j+1))if(r.face===b.face){
   const gap=Math.hypot(b.foot.x-r.foot.x,b.foot.z-r.foot.z);minGap=Math.min(minGap,gap);
   assert.ok(gap>=.5,JSON.stringify([t,r.id,b.id,gap]));
  }
 }
 const held=q.rows.filter(x=>x.braceProgress>=.9999);
 if(held.length===2&&i%10===0){
  clip.apply(q,true);
  for(const row of held){
   const blueEnd=row.brace==='blue',rig=actors.find(x=>x.name===row.id);
   const bar=boarding.grips[blueEnd?1:0].getObjectByName('real_grasp_steel_bar');
   const witness=Contact.create(T,bar).hand(cast.native(rig),blueEnd?'L':'R');
   assert.ok(witness.ok,JSON.stringify([t,row.id,witness]));contacts++;
  }
 }
 previous=q;
}
assert.ok(contacts>=10&&maxStep<.065);
assert.equal(state,JSON.stringify(game.currentState()),'clip must not score');
for(const [id,time] of Object.entries(Game.BOARD_CUES)){
 for(const dt of [-.000001,0]){
  const q=clip.sample(time+dt),r=q.rows.find(r=>r.id==='orig:'+id),
   inside=game.seek(time+dt).boarded.includes(id);
  assert.equal(inside,dt===0);assert.equal(r.frame==='white',inside,id+' '+dt);
  const p=W.worldToLocal(r.foot.clone());assert.ok(Math.abs(p.z-(white.anchors.gangwayBase[2]-.19))<.000003);
 }
}
assert.equal(game.successAt,1782);
const paused=clip.sample(1782);
clip.apply(paused,false);assert.ok(actors.every(r=>!r.visible));
clip.apply(paused,true);assert.ok(actors.every(r=>r.visible));
tick(1782,1795.5);const settled=clip.sample(1782,1795.5);
assert.equal(settled.rows.find(x=>x.id==='orig:aye').braceProgress,0);
tick(1782,1807);const departed=clip.sample(1782,1807);clip.apply(departed,true);
for(const r of departed.rows.filter(x=>x.frame==='white')){
 const local=W.worldToLocal(r.foot.clone());assert.ok(local.distanceTo(V(...settled.rows.find(b=>b.id===r.id).local))<1e-7);
}
console.log(JSON.stringify({frames:98*60+1,walkingSamples:nFoot,minGap,maxStep,maxYaw,maxTurnAt,contacts,successAt:game.successAt,order:game.boarded}));

// Reuse the scene loader, DOM shim and station workers from the full test.
// Stop right before the initial render to test the real objects and cameras
// without adding a developer hook or changing the public player API.
function checkScene(){
 const fs=require('node:fs'),vm=require('node:vm');
 const fixture=fs.readFileSync(require.resolve('./progressive48.cjs'),'utf8').split('let poll=setInterval')[0];
 const pos='vm.runInThisContext(code,{filename:name})';
 const setup=fixture.replace(pos,`
 if(name==='main.js'){
  const entry='try{await presentInitialFrame()}';
  if(!code.includes(entry))throw Error('main initialisation changed');
  code=code.replace(entry,\`
   window.Q={cam,scene,chooseCast49,withCast49,centralTransfer,shipObj,st,target,setCamera,changeMode,prepare48,game,whiteBoarding,actors:ppl,castFactory,
    gate:formalPreflightCertified,
    testLens(lens){lensPreview41=lens},
    toggle:b=>{peopleOn=b},navigate:time=>{game.seek(time);state=game.currentState();selected=state.station;syncWorld(state,time);return state}};
   return;
  \`+entry);
 }
 vm.runInThisContext(code,{filename:name})
 `);
 assert.notEqual(setup,fixture);
 vm.runInThisContext('(function(require){'+setup+'\n})')(require);
 const poll=setInterval(async()=>{
  if(!global.Q){if(global.EP07BootStatus?.error||performance.now()>90000)fail(global.EP07BootStatus);return;}
  clearInterval(poll);
  try{
   await inspectStations(Q);
   await inspectCast(Q);
   inspectShuttle(Q);
   process.exit(0);
  }catch(e){fail(e);}
 },60);
}

async function inspectStations(Q){
 const T=THREE;
 const tests=[
  [8,/upper_telescoping_2/,/occluding_dry_board/],
  [1095,/upper_telescoping_2/,/dry_board_support/],
  [188,/conformal wet film/,/lower_telescoping_2/],
  [189,/conformal wet film/,/lower_telescoping_2/],
  [368,/upper_telescoping_2/,/bypass drainage floor/],
  [373,/upper_telescoping_2/,/advancing meltwater/],
  [548,/forged toothed ring/,/forged toothed ring/],
  [1626,/forged toothed ring/,/forged toothed ring/],
  [728,/upper_telescoping_2/,/paint contact tube/],
  [740,/upper_telescoping_2/,/red paint film/],
  [905,/chart paper/,/continuous_wet_flag/],
  [908,/chart paper/,/last_load_bearing_crossbeam/]
 ];
 for(const [time,upper,lower] of tests){
  const i=EP07Game.stationAt(time).station;
  await Q.prepare48(i);const s=Q.st[i-1];Q.navigate(time);
  for(const f of ['upper','lower']){
   Q.changeMode(f,true);Q.navigate(time);Q.setCamera('detail');Q.scene.updateMatrixWorld(true);
   const origin=Q.cam.position,aim=Q.target,ray=new T.Raycaster(origin,aim.clone().sub(origin).normalize(),Q.cam.near,origin.distanceTo(aim)+.4),objs=[];
   const eye=s.mg.worldToLocal(origin.clone()),target=s.mg.worldToLocal(aim.clone());
   assert.ok(f==='upper'?Math.min(eye.y,target.y)>0:Math.max(eye.y,target.y)<-1);
   Q.scene.traverseVisible(o=>{
    if(!o.isMesh||!o.layers.test(Q.cam.layers))return;
    const obj=o.isInstancedMesh?o:o.geometry;
    if(!obj.boundingBox)obj.computeBoundingBox();
    const bounds=obj.boundingBox.clone().applyMatrix4(o.matrixWorld);
    if(ray.ray.intersectsBox(bounds)&&bounds.distanceToPoint(origin)<ray.far)objs.push(o);
   });
   const hit=ray.intersectObjects(objs,false)[0];
   assert.ok(hit&&hit.distance>.3,'clear camera '+[i,f,time]);
   const who=hit.object.name+'!'+hit.object.parent.name;
   console.log('detail',time,i,f,eye.toArray().map(x=>+x.toFixed(3)),who,+hit.distance.toFixed(3));
   assert.match(who,f==='upper'?upper:lower);
  }
 }
}

async function inspectCast(Q){
 assert.equal(Q.gate(),false,'No unverified native entry');
 const ids=Q.actors.map(a=>a.uuid);
 assert.equal(new Set(ids).size,12);
 for(let slot=0;slot<10;slot++){
  const t=slot*180+8,i=EP07Game.stationAt(t).station;
  await Q.prepare48(i);Q.navigate(t);
  assert.deepEqual(Q.actors.map(a=>a.uuid),ids,'director has replaced the cast at '+i);
  assert.ok(Q.actors.every(a=>a.position.toArray().every(Number.isFinite)));
 }
 // Compare ordinary timeline poses with the narrative voyage at the
 // actual seams, including the calls at two already sealed stations.
 const local=()=>Q.actors.map(actor=>Q.shipObj.group.worldToLocal(actor.getWorldPosition(new THREE.Vector3())));
 const faces={...EP07VoyageSeriesV42.START};
 let jump=0,checks=0;
 for(let i=0;i<9;i++){
  const swaps=EP07VoyageSeriesV42.PLAN[i][3];
  const at=dt=>{Q.navigate(i*180+dt);return local()};
  const a=at(64.999),b=at(65),c=at(106),d=at(145.999),e=at(146);
  for(let j=0;j<12;j++){
   const id=Q.actors[j].name,[side,role]=id.split(':');
   const negative=(faces[role]==='lower')!==(side==='mirror');
   assert.equal(a[j].y<0,negative,'early '+id+' '+i);
   assert.equal(e[j].y<0,negative!==swaps.includes(role),'late '+id+' '+i);
   assert.ok(c[j].toArray().every(Number.isFinite));
   jump=Math.max(jump,a[j].distanceTo(b[j]),d[j].distanceTo(e[j]));checks+=2;
  }
  for(const role of swaps)faces[role]=faces[role]==='upper'?'lower':'upper';
 }
 console.log('Voyage joins',checks,jump);assert.ok(jump<.015);
 let cached=true;
 Q.testLens({get lastRender(){return cached},invalidateDynamicFrame(){cached=false}});
 Q.chooseCast49(false);assert.equal(cached,false);
 Q.testLens(null);Q.chooseCast49(true);
 console.log('PASS ten director stops, same twelve rigs, optical invalidation, formal gate closed');
 await Q.prepare48(4);
 for(const t of [1644,1684,1702.735133,1777.82,1782,1778,1722,1777.85]){
  const s=Q.navigate(t);
  assert.equal(s.boardedCount,Object.values(EP07Game.BOARD_CUES).filter(elapsed=>elapsed<=t).length);
  assert.ok(Q.actors.some(a=>a.visible));
  if(t!==1777.82)continue;
  for(const blue of [true,false]){
   const id=blue?'orig:chen':'orig:aye',g=Q.actors.find(r=>r.name===id);
   const bar=Q.whiteBoarding.grips[blue?1:0].getObjectByName('real_grasp_steel_bar');
   const w=EP07KeyContactV40.create(THREE,bar).hand(Q.castFactory.native(g),blue?'L':'R');
   assert.ok(w.ok,JSON.stringify([id,w]));
  }
  // The public pure-scene control masks only the draw. It must not
  // advance time or discard the pose needed for a same-frame restore.
  const now=JSON.stringify(Q.game.currentState()),before=Q.actors.map(a=>a.visible);
  assert.equal(Q.chooseCast49(false),true);
  let leaks=[];
  Q.withCast49(()=>Q.scene.traverseVisible(o=>{
   if(o.userData?.characterId||/^(orig|mirror):/.test(o.name))leaks.push(o.name);
  }));
  assert.deepEqual(leaks,[]);
  assert.deepEqual(Q.actors.map(a=>a.visible),before);
  assert.equal(Q.chooseCast49(true),true);
  assert.equal(JSON.stringify(Q.game.currentState()),now);
  Q.toggle(false);Q.navigate(t);assert.ok(Q.actors.every(a=>!a.visible));Q.toggle(true);
 }
 console.log('PASS scene sync + brace + seek + hide');
}

function inspectShuttle(Q){
 const T=THREE,blue=Q.shipObj;const transfer=Q.centralTransfer;const shuttle=EP07V61PhysicalShuttle.create(T,{ship:blue,transfer});
 for(let i=1;i<=6;i++){
  const key=blue.group.getObjectByName('ship.key_'+i),owner=key.parent;
  assert.equal(key.userData.recipient,EP07Game.PLAYERS.find(p=>p.id===EP07Game.PAIRS[i-1][1]).name);
  const route=i%2?'down':'up';
  assert.ok(shuttle.start({director:true,face:'original',route,keyId:i,now:0}));
  const pads=[],rollers=[];shuttle.group.traverseVisible(o=>{if(o.name==='native alloy jaw contact pad')pads.push(o);
  if(o.name==='physical shuttle guide roller')rollers.push(o)});
  assert.equal(pads.length,2);assert.equal(rollers.length,4);
  let worstAngle=0,worstGap=0,prev;
  for(let j=0;j<=1500;j++){
   const pose=shuttle.sample(j/1500);assert.equal(pose.keyUUID,key.uuid);
   if(prev)worstAngle=Math.max(worstAngle,prev.angleTo(shuttle.group.quaternion));
   prev=shuttle.group.quaternion.clone();
   if(j%75===0)for(const pad of shuttle.jawContact()){assert.ok(pad.gap!=null&&pad.gap<.0015);worstGap=Math.max(worstGap,pad.gap);}
  }
  assert.ok(worstAngle<Math.PI/12,'roller frame discontinuity');
  console.log('shuttle',i,route,worstAngle*180/Math.PI,worstGap);
  assert.ok(shuttle.restoreSource());assert.equal(owner,key.parent);
 }
 assert.ok(shuttle.start({director:true,face:'original',route:'down',configuredRoute:'up',keyId:4,now:100}));
 shuttle.sample(1);assert.ok(shuttle.reject(101));
 for(let j=0;j<=120;j++)shuttle.sampleReturn(j/120,101+j/60);
 assert.ok(shuttle.restoreSource());assert.equal(shuttle.lockedUntil,193);assert.ok(shuttle.dispose());
}
