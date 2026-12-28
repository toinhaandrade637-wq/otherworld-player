'use strict';
const assert=require('node:assert/strict'),crypto=require('node:crypto'),path=require('path'),base=path.resolve('../v16_station_candidate'),review=path.resolve('../v16_next_review_source'),T=require(base+'/three.min.js');global.window=global;global.THREE=T;
require(base+'/hero.js');require(base+'/darkbox.js');require(base+'/central_transfer.js');require(review+'/characters.js');require('./mechanisms.short+head.candidate.js');const G=require(review+'/state.js'),W=require('./walk.js'),glue=require('./formal-glue');require('./ship.prototype.js');
const V=(...a)=>new T.Vector3(...a),s=buildShip({THREE:T}),ship=s.group,scene=new T.Group();scene.add(ship);upgradeShipProps({THREE:T},s);
let ds=[];for(let i=0;i<2;i++){let d=buildDarkBox({THREE:T,darkboxBackWall:true});d.group.position.set(-2.4,i?-2.45:1.25,5.9);d.group.rotation.y=Math.PI;if(i)d.group.scale.y=-1;ship.add(d.group);ds.push(d);}EP07CentralTransfer.build({THREE:T},s,ds);
const cell=require('./central_candidate')(T),quat=new T.Quaternion().setFromAxisAngle(V(0,1,0),Math.PI/2),offset=V(-.6,0,.8).sub(V(0,0,cell.cz).applyQuaternion(quat));cell.group.position.copy(offset);cell.group.quaternion.copy(quat);ship.add(cell.group);let gates=require('./gate_board')(T,cell);ship.updateMatrixWorld(true);
const game=new G({auto:false,variant:'text'}),cast=EP07Characters.create(T),rigs=new Map(),st=Array.from({length:6},(_,i)=>{let angle=Math.PI/2-i*Math.PI/3,yaw=Math.atan2(Math.cos(angle),Math.sin(angle)),mg=new T.Group(),m=buildMechanisms({THREE:T},i+1);mg.position.set(410*Math.cos(angle),0,410*Math.sin(angle));mg.rotation.y=yaw;mg.add(m.group);scene.add(mg);mg.updateMatrixWorld(true);return{id:i+1,a:angle,yaw,mg,m};});
const src=st[0].m.anchors.looseRivet,marker=st[0].m.routePhysicalMarkers.original,sourceUUID=src.uuid,markerUUID=marker.uuid;
scene.updateMatrixWorld(true);
let C=require('./tongue')(T,st[0].m,ship);require('./ownership')(st[0].m,st.map(q=>q.m));
let cut=st.map((q,i)=>require('./cut_interface')(T,s,q.m,{cutShip:i===0})),support=require('./support')(T,s,st[0].m,C),hatch=require('./hatch')(T,s),carriage=require('./carriage')(T,C,ship),bridge=require('./bridge-runtime')({T,s,st,game,c:C,cut,support,h:hatch,carriage,experimental:true});
const preClock=require('./preflight-clock')(game);let calls=0,sampleMetadata=[];
const ctrl=W.mountProject({T,shipObj:s,ship,st,darkboxes:ds,game,getState:()=>game.currentState(),camera:new T.PerspectiveCamera(),persistentRoster:()=>true,allowMirrorSeat:()=>false,allowAction:()=>preClock.canScore(),actorProfile:id=>cast.profile(id),recordSample(cfg){
 // Exact type of procedural placeholder currently used by frozen 6cf main.
 // It is not author-dialogue audio or a proof of bridge cassette return.
 assert.equal(cfg.sender,'orig:chen');assert.equal(cfg.station,1);const a=ctrl.nav.actors.get(cfg.sender),q=src.getWorldPosition(V()),p=ctrl.nav.world(a),d=Math.hypot(q.x-p.x,q.y-p.y,q.z-p.z),gain=Math.min(1,3/Math.max(3,d)),waveform=[];
 for(let k=0;k<384;k++){let t=k/384*1.2,signal=0;for(let tap of [.16,.47]){let z=t-tap-d/343;if(z>=0)signal+=Math.sin(z*2*Math.PI*21)*Math.exp(-z*31)*gain}let u=t-.78-d/343;if(u>=0&&u<.19)signal+=Math.sin(u*2*Math.PI*73+Math.sin(u*39))*Math.sin(u/.19*Math.PI)*gain*.48;waveform.push(Math.round(signal*10000)/10000)}
 calls++;sampleMetadata.push({sourceUUID:src.uuid,source:q.toArray(),actor:a.id,distance:d});return{tag:'机关拟音样本 · 非人物录音',waveform,description:'基于本站物理声源距离的可回放拟音，仅用于记录状态和声音证据机制验证，不代替剧本演员录音。'};},toast:m=>{}});
const nav=ctrl.nav;bridge.setSceneNav(nav);for(let layer of ['upper','lower'])for(let z of [-.05,1.65])nav.obstacle('prototype_cell_side_'+layer+'_'+z,'ship',layer,{x0:-1.15,x1:3.4,z0:z-.015,z1:z+.015,y0:layer==='upper'?1.25:-4.60,y1:layer==='upper'?3.4:-2.45});
function shipPose(next){let t=next.elapsed,idx=Math.min(9,Math.floor(t/180)),i=idx%6,frac=t-idx*180,q=Math.max(0,Math.min(1,(frac-30)/150)),e=q*q*(3-2*q),az=Math.PI/2-i*Math.PI/3-e*Math.PI/3;if(t>=1650)az=Math.PI/2-3*Math.PI/3-(t-1650)/150*.28;ship.position.set(410*Math.cos(az),0,410*Math.sin(az));ship.rotation.y=Math.atan2(Math.cos(az),Math.sin(az));ship.updateWorldMatrix(true,false);bridge.update(t);}
function syncStation(){bridge.update(game.elapsed);for(let q of st)q.mg.updateMatrixWorld(true);}
shipPose(game.currentState());syncStation();assert(ctrl.enter('sender'));
for(let [id,a] of nav.actors){let r=cast.make(id);scene.add(r);rigs.set(id,r);}

const eng=require('./transfer-driver')({T,game,Game:G,W,nav,ship,shipObj:s,cell,gates,cast,rigs,shipPose,phaseClock:preClock});
let refs=new Map(nav.actors),rigIds=new Map([...rigs].map(([id,r])=>[id,r.uuid])),schedule=[],savedSha=null;
function advance(t){assert(t>=game.elapsed&&preClock.canScore());while(game.elapsed<t){game.advance(Math.min((game.elapsed%180)<30||game.elapsed>=30&&game.elapsed<50?1/60:1,t-game.elapsed));shipPose(game.currentState());}syncStation();}
function actualStageGoals(rows){return rows.map(r=>({id:r.id,goal:{x:r.role==='receiver'?3.85:-2.4,y:r.layer==='upper'?1.25:-2.45,z:r.role==='receiver'?6.25:5.23}}));}
function stageAll(rows){let goals=actualStageGoals(rows),receiver=goals.filter(q=>rows.find(r=>r.id===q.id).role==='receiver'),sender=goals.filter(q=>rows.find(r=>r.id===q.id).role==='sender');let walkR=eng.followMany(receiver),walkS=eng.followMany(sender);for(let q of goals){let a=eng.same(q.id);assert(a.frame==='ship'&&Math.hypot(a.foot.x-q.goal.x,a.foot.z-q.goal.z)<.05);}return{receiverFrames:walkR.frames,senderFrames:walkS.frames,goals};}
function returns(rows,requests,dock){
 let transferred=new Set(requests.map(q=>q.id)),sameFace=rows.filter(q=>!transferred.has(q.id));
 // Existing same-face roles physically leave table/gate for original cabin
 // first; then each authorised opposite-face pair takes same board back.
 let simple=[];for(let r of sameFace){let a=eng.same(r.id);simple.push({id:r.id,goal:eng.cabinGoal(r.id,a.original?'upper':'lower')});}
 let simplePath=simple.length?eng.followMany(simple):{frames:0},backBatches=[];
 for(let i=0;i<requests.length;i+=2){let pair=requests.slice(i,i+2).map(q=>({actor:eng.same(q.id),rig:rigs.get(q.id),id:q.id,from:q.to,to:q.from,scope:'return_previous_station'}));let tr=eng.transferPair(pair),h=eng.followMany(pair.map(q=>({id:q.id,goal:eng.cabinGoal(q.id,q.to)})));backBatches.push({ids:pair.map(q=>q.id),tr,homeAt:game.elapsed,homeFrames:h.frames});}
 for(let r of rows)assert(glue.assertCabin(eng.same(r.id),s),'not original compartment '+r.id);
 assert(game.elapsed<dock+180);
 return{simpleFrames:simplePath.frames,backBatches,home:game.elapsed};
}
// Before first formal stop only the source four may stage. No recorder,
// route, or submit action can be performed during preparation.
assert(!ctrl.record()&&!ctrl.select('down')&&!ctrl.submit());
let rows=glue.assignments(game,G,1,1),change=rows.filter(r=>eng.same(r.id).layer!==r.layer),reqs=change.map(r=>{let actor=eng.same(r.id);return{...r,actor,rig:rigs.get(r.id),from:actor.layer,to:r.layer,scope:'preflight_no_score'};});
let firstTurn=eng.transferPair(reqs),firstStage=stageAll(rows);
assert(glue.preflight(game,G,nav,1,1).canStage);assert.equal(game.elapsed,0);assert(!ctrl.record()&&!ctrl.select('down')&&!ctrl.submit());
assert(preClock.beginCountdown(()=>glue.preflight(game,G,nav,1,1).canStage));for(let i=0;i<600;i++)eng.tick();
assert(preClock.canScore()&&game.elapsed===0);console.log('UNIFIED_PREGAME',JSON.stringify({...preClock.inspect(),firstTurn,firstStage}));

// Focused first visit + first return. Other visits idle; no full campaign claim.
eng.followMany([{id:'orig:chen',goal:{x:-3.17,y:1.25,z:5.15}}]);assert(ctrl.record());
const rec=game.actorState('original').recordings[0].sample, sha=crypto.createHash('sha256').update(JSON.stringify(rec.waveform)).digest('hex');
ctrl.exit();advance(30);returns(rows,reqs,0);
advance(1000);
let p=glue.preflight(game,G,nav,1,2);rows=p.required;reqs=p.blockers.map(b=>glue.transferRequest(game,G,nav,1,2,b.id,rigs.get(b.id)));assert(reqs.every(Boolean));
for(let i=0;i<reqs.length;i+=2){let pair=reqs.slice(i,i+2);eng.transferPair(pair);eng.followMany(actualStageGoals(pair));}
stageAll(rows);assert(game.elapsed<1080);advance(1084.01);assert(ctrl.enter('sender'));
assert.equal(game.actorState('original').recordings[0].sample.visit,1);assert.equal(crypto.createHash('sha256').update(JSON.stringify(game.actorState('original').recordings[0].sample.waveform)).digest('hex'),sha);
console.log('RETURN_EARLY_FLIP_TEST_ONLY',JSON.stringify({elapsed:game.elapsed,serviceEnded:bridge.state.ended,board:C.tongues.A.uuid,rivet:src.uuid,marker:marker.uuid,sha}));
st[0].m.passenger.setAuthorized(true);st[0].m.passenger.update({authorized:true,docked:true,dockProgress:1});s.animation.setPassengerGate(true);ship.updateWorldMatrix(true,true);nav.refreshGeometry();
// Register actual existing long passenger lane in its own transformed frame;
// previous 24 local head traces did not bind full vessel access.
// The lane's own surfaces/rails come directly from source mesh dimensions.
const fold=require('./fold-connector')(T,st[0]);fold.update(4.01);st[0].mg.updateMatrixWorld(true,true);
const f=fold.provider(),foldRows=[],foldObs=[];
for(let [face,layer] of [['A','upper'],['B','lower']]){
 let host=st[0].m.passenger[layer].pieces[2],d=host.children.find(o=>o.name==='actual_passenger_antiskid_deck_section');
 d.geometry.computeBoundingBox();let b=d.geometry.boundingBox,top=b.max.y,points=[[b.min.x,b.min.z],[b.max.x,b.min.z],[b.max.x,b.max.z],[b.min.x,b.max.z]].map(q=>st[0].mg.worldToLocal(d.localToWorld(new T.Vector3(q[0],top,q[1]))));
 foldRows.push({id:'actual_passenger_open_deck_'+face,face,xMin:Math.min(...points.map(v=>v.x)),xMax:Math.max(...points.map(v=>v.x)),zMin:Math.min(...points.map(v=>v.z)),zMax:Math.max(...points.map(v=>v.z)),polygon:points.map(v=>[v.x,v.z]),y:points[0].y,active:true});
 for(let o of host.children){if(!o.isMesh||!o.geometry||o===d)continue;o.geometry.computeBoundingBox();let bb=o.geometry.boundingBox.clone().applyMatrix4(new T.Matrix4().multiplyMatrices(st[0].mg.matrixWorld.clone().invert(),o.matrixWorld)),base=st[0].m.passenger[layer].base,sign=face==='A'?1:-1;if(sign===1?bb.max.y<base+.22:bb.min.y>base-.22)continue;foldObs.push({id:'actual_old_remaining_rail_'+face+foldObs.length,face,xMin:bb.min.x,xMax:bb.max.x,zMin:bb.min.z,zMax:bb.max.z,yMin:bb.min.y,yMax:bb.max.y,active:true});}
}
W.bindGeometry(nav,{id:'station1FoldProposal',object:st[0].mg,provider:{getWalkSurfaces:()=>[...foldRows,...fold.provider().getWalkSurfaces()],getWalkObstacles:()=>[...foldObs,...fold.provider().getWalkObstacles()]}});fold.bindOrientedGuards(nav);
nav.refreshGeometry();
/* no legacy full-lane rail registered across actual cut gate */
for(let layer of []){const P=st[0].m.passenger[layer],frame='actual_passenger_'+layer;nav.frame(frame,P.worldFrame);
for(let d of P.localWalkSurfaces())nav.surface(frame+':'+d.id,frame,layer,{x0:d.xMin,x1:d.xMax,z0:d.zMin,z1:d.zMax,y:d.y},{enabled:()=>P.localWalkSurfaces().find(x=>x.id===d.id)?.active!==false,y:d.y});
for(let d of P.localWalkObstacles())nav.obstacle(frame+':'+d.id,frame,layer,{x0:d.xMin,x1:d.xMax,z0:d.zMin,z1:d.zMax,y0:d.yMin,y1:d.yMax},{enabled:()=>P.localWalkObstacles().some(x=>x.id===d.id&&x.active!==false)});}
nav.refreshGeometry();

// Diagnostic BFS from actual preflight foot, through all actual supports.
// It is not a scoring route, no oracle, and deck/station transition uses NavWorld.move.
function route(a,goal){
 const g=.05,w=W.localToWorld(nav.frames.get('ship'),a.foot),sl=W.worldToLocal(nav.frames.get('ship'),w),y=a.foot.y,k=(x,z)=>x+','+z,ss=[Math.round(sl.x/g),Math.round(sl.z/g)],gg=[Math.round(goal.x/g),Math.round(goal.z/g)],q=[ss],seen=new Map([[k(...ss),null]]),counts={supportMiss:0,obstacle:0,peer:0};
 function free(x,z){let v=W.localToWorld(nav.frames.get('ship'),{x:x*g,y,z:z*g}),sup=nav.support(v,a.layer,'ship');if(!sup){counts.supportMiss++;return false;}if(nav.obstructed(v,a.layer,a.radius,a.height)){counts.obstacle++;return false;}if([...nav.actors.values()].some(b=>b!==a&&b.layer===a.layer&&Math.hypot(nav.world(b).x-v.x,nav.world(b).z-v.z)<a.radius+b.radius+.015)){counts.peer++;return false;}return true;}
 for(let i=0;i<q.length&&i<100000;i++){let p=q[i];if(k(...p)===k(...gg))break;for(let d of [[1,0],[-1,0],[0,1],[0,-1]]){let b=[p[0]+d[0],p[1]+d[1]],key=k(...b);if(seen.has(key)||!free(...b))continue;seen.set(key,p);q.push(b);}}let path=[];if(seen.has(k(...gg)))for(let p=gg;p;p=seen.get(k(...p)))path.push({x:p[0]*g,y,z:p[1]*g});path.reverse();
 return {path,search:q.length,counts,distance:path.length>0?(path.length-1)*g:null,from:sl,goal};
}

const a=eng.same('orig:aye'),rig=rigs.get(a.id),native=cast.native(rig);assert.equal(a.layer,'lower');let probes={rays:0,touches:0,samples:[],max:0,miss:0,steps:0,min:Infinity};const normal=V(0,-1,0),side=V(1,0,0),fwd=V(0,0,1),first=game.elapsed;
function contact(){rig.updateWorldMatrix(true,true);src.updateWorldMatrix(true,false);const p=src.getWorldPosition(V()),shoes=[...native.footL.children,...native.footR.children].filter(o=>o.isMesh&&o.visible);
 for(let sh of shoes){let at=sh.geometry?.attributes?.position;if(!at)continue;for(let i=0;i<at.count;i++){let v=sh.localToWorld(V().fromBufferAttribute(at,i)),q=src.worldToLocal(v);let radial=Math.hypot(q.x,q.z)-.028,axial=Math.abs(q.y)-.03,min=Math.max(radial,axial);if(min<probes.min){probes.min=min;probes.closest={radial,axial,shoe:sh.name,t:game.elapsed,foot:{...a.foot},point:q.toArray(),world:v.toArray()};}}}
 for(let k=0;k<24;k++){let t=k*Math.PI*2/24,rad=side.clone().multiplyScalar(.023*Math.cos(t)).addScaledVector(fwd,.023*Math.sin(t)),o=p.clone().addScaledVector(normal,-.025).add(rad),r=new T.Raycaster(o,normal,0,.055).intersectObjects(shoes,false)[0];probes.rays++;if(r){probes.touches++;if(probes.samples.length<8)probes.samples.push({t:game.elapsed,foot:{...a.foot},point:r.point.toArray(),frame:a.frame});}}
}
function travel(goal){const path=route(a,goal);console.log('PROBE_PATH',JSON.stringify({...path,path:path.path.length}));if(!path.path.length)return false;for(let v of path.path){while(game.elapsed<1101.9){let w=W.localToWorld(nav.frames.get('ship'),v),f=nav.world(a),dx=w.x-f.x,dz=w.z-f.z,d=Math.hypot(dx,dz);if(d<.022)break;eng.tick(()=>{nav.refreshGeometry();let prev=nav.world(a),den=Math.max(d,1.65/60);if(!nav.move(a.id,dx/den,dz/den,1/60,{peerCollision:true}))probes.miss++;let next=nav.world(a);probes.max=Math.max(probes.max,Math.hypot(next.x-prev.x,next.z-prev.z));a.yaw=Math.atan2(dx,dz)-ship.rotation.y;cast.updateFromNav(rig,nav,a,{kind:'walk',time:game.elapsed,force:true});contact();});probes.steps++;if(probes.miss>15)return false;}if(game.elapsed>=1101.9)return false;}return true;}
const go=travel({x:-.45,z:7.82}),scratch=go&&travel({x:-.45,z:7.40});let moves=[];for(let x of [-.32,-.50,-.30,-.52]){if(probes.touches||game.elapsed>1097)break;let a=travel({x,z:7.81}),b=a&&travel({x,z:7.40});moves.push([x,a,b]);}const grip=nav.inReach(a.id,'station1:lowerOriginalGrip'),at=game.elapsed;
const back=scratch&&travel({x:3.85,z:6.25});
console.log('SAME_REAL_ACTOR_RIVET_TEST',JSON.stringify({first,at,backAt:game.elapsed,go,scratch,grip,back,moves,probes,actor:a.id,rig:rig.uuid,keyId:a.keyId,markerUUID:marker.uuid,srcUUID:src.uuid,sourceBoardUUID:C.tongues.A.uuid,sha,physicalEarlyFlip:true,formalPressureVerified:false,actualAuthorAudio:false,score:game.currentState().keysCount}));
