'use strict';
const assert=require('node:assert/strict'),crypto=require('node:crypto'),path=require('path'),base=path.resolve('../v16_station_candidate'),review=path.resolve('../v16_next_review_source'),T=require(base+'/three.min.js');global.window=global;global.THREE=T;
require(base+'/hero.js');require(base+'/darkbox.js');require(base+'/central_transfer.js');require(review+'/characters.js');require('./mechanisms.formal-film-candidate.js');const G=require(review+'/state.js'),W=require('./walk.head-contact-candidate.js'),glue=require('./formal-glue');require('./ship.prototype.js');
const V=(...a)=>new T.Vector3(...a),s=buildShip({THREE:T}),ship=s.group,scene=new T.Group();scene.add(ship);upgradeShipProps({THREE:T},s);
let ds=[];for(let i=0;i<2;i++){let d=buildDarkBox({THREE:T,darkboxBackWall:true});d.group.position.set(-2.4,i?-2.45:1.25,5.9);d.group.rotation.y=Math.PI;if(i)d.group.scale.y=-1;ship.add(d.group);ds.push(d);}const central=EP07CentralTransfer.build({THREE:T},s,ds);
const cell=require('./central_candidate')(T),quat=new T.Quaternion().setFromAxisAngle(V(0,1,0),Math.PI/2),offset=V(-.6,0,.8).sub(V(0,0,cell.cz).applyQuaternion(quat));cell.group.position.copy(offset);cell.group.quaternion.copy(quat);ship.add(cell.group);let gates=require('./gate_board')(T,cell);ship.updateMatrixWorld(true);
const game=new G({auto:false,variant:'text'}),cast=EP07Characters.create(T),rigs=new Map(),st=Array.from({length:6},(_,i)=>{let angle=Math.PI/2-i*Math.PI/3,yaw=Math.atan2(Math.cos(angle),Math.sin(angle)),mg=new T.Group(),m=buildMechanisms({THREE:T},i+1);mg.position.set(410*Math.cos(angle),0,410*Math.sin(angle));mg.rotation.y=yaw;mg.add(m.group);scene.add(mg);mg.updateMatrixWorld(true);return{id:i+1,a:angle,yaw,mg,m};});
const src=st[0].m.anchors.looseRivet,marker=st[0].m.routePhysicalMarkers.original,sourceUUID=src.uuid,markerUUID=marker.uuid;
scene.updateMatrixWorld(true);
let C=require('./tongue')(T,st[0].m,ship);require('./ownership')(st[0].m,st.map(q=>q.m));
let cut=st.map((q,i)=>require('./cut_interface')(T,s,q.m,{cutShip:i===0})),support=require('./support')(T,s,st[0].m,C),hatch=require('./hatch')(T,s),carriage=require('./carriage')(T,C,ship),bridge=require('./bridge-runtime')({T,s,st,game,c:C,cut,support,h:hatch,carriage,experimental:false});
const preClock=require('./preflight-clock')(game);let calls=0,sampleMetadata=[],permit=null,keyBinding=null;
const ctrl=W.mountProject({T,shipObj:s,ship,st,darkboxes:ds,game,getState:()=>game.currentState(),camera:new T.PerspectiveCamera(),persistentRoster:()=>true,allowMirrorSeat:()=>false,receiverHeadPermit:(a,n,g)=>permit?.(a,n,g)===true,keyHeld:(a,c)=>keyBinding?.held(a,c)===true,onCapture:(p,status,circuit)=>keyBinding?.capture(p,status,circuit),allowAction:()=>preClock.canScore(),actorProfile:id=>cast.profile(id),recordSample(cfg){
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


const key=ship.getObjectByName('ship.key_5');assert(key&&key.userData.keyIndex===5);const keyUUID=key.uuid,keyHome=key.parent.uuid,K5owner=rigs.get('orig:cheng'),kr=cast.native(K5owner),keyGrip=key.getObjectByName('key.grip');assert(keyGrip);
let meshKey=key.children.filter(o=>o.isMesh&&o.name.startsWith('Key.'));assert(meshKey.length);for(let x of key.children)if(x!==keyGrip&&!meshKey.includes(x))x.visible=false;
const hip=K5owner.getObjectByName('hips');hip.add(key);key.position.set(.18,.06,-.195);key.quaternion.identity();key.visible=true;let keyState='owner-pouch',keyFrames=[],lastKeyWorld=null;
keyBinding={
 held(a,c){if(a.id!=='orig:cheng'||a.keyId!=='K5'||key.uuid!==keyUUID||game.currentState().keys.find(k=>k.id==='K5')?.holder!=='cheng')return false;
  if(keyState==='in-carrier')return key.parent===ship;
  return keyState==='right-hand'&&key.parent===kr.handR&&keyGrip.getWorldPosition(V()).distanceTo(kr.handR.getWorldPosition(V()))<.025;
 },
 capture(progress,status,circuit){if(circuit!=='original'||!['right-hand','in-carrier'].includes(keyState)||status!=='travelling')return;
   const selectedRoute=game.currentState().selectedRoute,c=game.physicalWindowCircuit('original'),route=central.routes[c+':'+selectedRoute];assert(route&&key.uuid===keyUUID);
   if(keyState==='right-hand'){ship.attach(key);keyState='in-carrier';let path=new T.CurvePath();path.add(new T.LineCurve3(key.position.clone(),route.curve.getPointAt(0)));for(let seg of route.curve.curves)path.add(seg);this.transitPath=path;}
   let p=this.transitPath.getPointAt(progress),dir=this.transitPath.getTangentAt(progress).normalize();key.position.copy(p);key.quaternion.setFromUnitVectors(V(0,1,0),dir);key.updateWorldMatrix(true,true);let w=key.getWorldPosition(V());keyFrames.push({t:game.elapsed,p:progress,step:lastKeyWorld?w.distanceTo(lastKeyWorld):null,world:w.toArray(),uuid:key.uuid});lastKeyWorld=w;
 }
};
const reflector=require('./palm-reflector-mount')(T,ship);reflector.setActive(false);
permit=require('./receiver-head-permit')({T,game,nav,ship,bridge,C,rigs});
let concurrentHook=null;const eng=require('./transfer-driver')({T,game,Game:G,W,nav,ship,shipObj:s,cell,gates,cast,rigs,shipPose,phaseClock:preClock,onTick:()=>concurrentHook?.()});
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

advance(30);ctrl.exit();returns(rows,reqs,0);

advance(600);let q=glue.preflight(game,G,nav,5,1);rows=q.required;reqs=q.blockers.map(b=>glue.transferRequest(game,G,nav,5,1,b.id,rigs.get(b.id)));assert(reqs.every(Boolean));for(let i=0;i<reqs.length;i+=2){let pair=reqs.slice(i,i+2);eng.transferPair(pair);eng.followMany(actualStageGoals(pair));}const staged=stageAll(rows);assert(game.elapsed<720);
console.log('S5_PRESTAGE',game.elapsed,JSON.stringify(rows));

// Real two-role preparation before 720, independent ship-side actor paths.
const ch=eng.same('orig:cheng'),chRig=rigs.get(ch.id),chNative=cast.native(chRig);const filmWalk=eng.followMany([{id:ch.id,goal:{x:-4.5,y:1.25,z:6.05}}]);console.log('S5_SHARED_FILM_PREP',game.elapsed,JSON.stringify(filmWalk));assert(game.elapsed<720);
const dock=st[4],pier=require('./near-red-pier')(T,dock),port=require('./red-optical-port')(T,pier,{cx:-3.55,cz:9,w:.90,d:.68}),service=require('./red-service-gangway')(T,{shipObj:s,station:dock,pier});W.bindGeometry(nav,{id:'ship',object:ship,provider:s});nav.refreshGeometry();
advance(720.10);reflector.setActive(true);assert(ctrl.enter('sender'));assert.equal(ctrl.actor.id,'orig:cheng');
const cw=nav.world(ch),filmTarget=ship.localToWorld(V(-4.2,2.72,6.55));cast.update(chRig,{position:V(cw.x,cw.y,cw.z),layer:'upper',yaw:ship.rotation.y,kind:'hold',hand:'R',handTargetWorld:filmTarget,faceTarget:true,force:true,time:game.elapsed});
const film=pier.sign.createFilm(chNative.handR);assert(film&&film.parent===chNative.handR);const filmProof=require('./film-layered-proof')(T,{port,stationRoot:dock.m.group,ship,sign:pier.sign},film);

console.log('S5_SHARED_ACTUAL_FILM',JSON.stringify({t:game.elapsed,actualHand:cast.contactError(chRig,filmTarget,'R'),actor:ch.id,rig:chRig.uuid,optics:filmProof,formalDisplayGate:pier.sign.state.opticalBeat}));assert(filmProof.ok);
const ctx={game,nav,actor:ch,rig:chRig,hand:chNative.handR,layeredProbe:film=>require('./film-layered-proof')(T,{port,stationRoot:dock.m.group,ship,sign:pier.sign},film)};
let opts=pier.sign.showFormalFilmProjection(film,[ship,dock.m.group],ctx);assert(opts.ok&&opts.actualUse&&opts.visible);let visibleFrames=1;
for(let i=0;i<36;i++)eng.tick(()=>{let p=Math.min(1,(game.elapsed-720)/4);pier.update(p);service.update(p);let r=pier.sign.showFormalFilmProjection(film,[ship,dock.m.group],ctx);if(r.ok&&r.visible)visibleFrames++;});
assert.equal(visibleFrames,37);pier.sign.endFormalFilm();const used=pier.sign.showFormalFilmProjection(film,[ship,dock.m.group],ctx);assert(!used.ok);
console.log('S5_ACTUAL_FORMAL_PROJECTION',JSON.stringify({t0:720.1,until:game.elapsed,visibleFrames,oneUse:opts.remaining===0,actualVisible:opts.visible,repeatRefused:used,source:film.uuid}));film.visible=false;

const returnGoal={x:-2.4,y:1.25,z:5.23},chPlan=eng.buildRoute(ch,returnGoal),chStats={steps:0,miss:0,max:0,index:0,end:null},beforeFilm=game.elapsed;
const shipFrame=nav.frames.get('ship');
function returnCheng(){
 if(chStats.end!==null)return;
 let goal=chPlan[chStats.index];while(goal&&Math.hypot(goal.x-ch.foot.x,goal.z-ch.foot.z)<.022){chStats.index++;goal=chPlan[chStats.index];}if(!goal){chStats.end=game.elapsed;cast.updateFromNav(chRig,nav,ch,{kind:'idle',time:game.elapsed,force:true});console.log('S5_SHARED_CHENG_BACK',JSON.stringify({t:game.elapsed,stats:chStats,foot:ch.foot,grip:nav.inReach(ch.id,'dark:upper:senderGrip')}));return;}
 let w=nav.world(ch),p=W.localToWorld(shipFrame,goal),dx=p.x-w.x,dz=p.z-w.z,d=Math.hypot(dx,dz),den=Math.max(d,1.65/60);if(!nav.move(ch.id,dx/den,dz/den,1/60,{peerCollision:true}))chStats.miss++;let q=nav.world(ch);chStats.max=Math.max(chStats.max,Math.hypot(q.x-w.x,q.z-w.z));ch.yaw=Math.atan2(dx,dz)-ship.rotation.y;cast.updateFromNav(chRig,nav,ch,{kind:'walk',time:game.elapsed,force:true});chStats.steps++;
}
let deployment=0;concurrentHook=()=>{if(game.elapsed<724.01){let p=Math.min(1,(game.elapsed-720)/4);pier.update(p);service.update(p);deployment++;}nav.refreshGeometry();returnCheng();};
while(game.elapsed<724.01)eng.tick();pier.update(1);service.update(1);nav.refreshGeometry();
console.log('S5_REAL_4S_DEPLOY',game.elapsed,deployment,service.ready(),pier.ready());
dock.m.passenger.setAuthorized(true);dock.m.passenger.update({authorized:true,docked:true,dockProgress:1});s.animation.setPassengerGate(true);ship.updateWorldMatrix(true,true);
const fold=require('./fold-connector')(T,dock);fold.update(4.01);dock.mg.updateMatrixWorld(true,true);console.log('S5_ACTUAL_SERVICE_ASSET',JSON.stringify({cuts:service.cuts,bounds:service.bounds}));
const fr=[],obs=[];
for(let [face,layer] of [['A','upper'],['B','lower']]){let host=dock.m.passenger[layer].pieces[2],d=host.children.find(o=>o.name==='actual_passenger_antiskid_deck_section');d.geometry.computeBoundingBox();let b=d.geometry.boundingBox,points=[[b.min.x,b.min.z],[b.max.x,b.min.z],[b.max.x,b.max.z],[b.min.x,b.max.z]].map(q=>dock.mg.worldToLocal(d.localToWorld(V(q[0],b.max.y,q[1]))));
 fr.push({id:'actual_passenger_open_deck_'+face,face,xMin:Math.min(...points.map(v=>v.x)),xMax:Math.max(...points.map(v=>v.x)),zMin:Math.min(...points.map(v=>v.z)),zMax:Math.max(...points.map(v=>v.z)),polygon:points.map(v=>[v.x,v.z]),y:points[0].y,active:true});for(let o of host.children){if(!o.isMesh||!o.geometry||o===d)continue;o.geometry.computeBoundingBox();let bb=o.geometry.boundingBox.clone().applyMatrix4(new T.Matrix4().multiplyMatrices(dock.mg.matrixWorld.clone().invert(),o.matrixWorld)),base=dock.m.passenger[layer].base,sign=face==='A'?1:-1;if(sign===1?bb.max.y<base+.22:bb.min.y>base-.22)continue;obs.push({id:'actual_old_remaining_rail_'+face+obs.length,face,xMin:bb.min.x,xMax:bb.max.x,zMin:bb.min.z,zMax:bb.max.z,yMin:bb.min.y,yMax:bb.max.y,active:true});}}
W.bindGeometry(nav,{id:'station5FoldProposal',object:dock.mg,provider:{getWalkSurfaces:()=>[...fr,...fold.provider().getWalkSurfaces()].map(q=>({...q,active:q.active!==false&&game.elapsed<744})),getWalkObstacles:()=>[...obs,...fold.provider().getWalkObstacles()]}});fold.bindOrientedGuards(nav);
W.bindGeometry(nav,{id:'station5NearPier',object:dock.mg,provider:{getWalkSurfaces:()=>pier.faces(),getWalkObstacles:()=>pier.obstacles()}});nav.refreshGeometry();
console.log('S5_NEW_ASSET_SAME_SIGN',JSON.stringify({same:pier.sign.group.uuid===pier.original.uuid&&pier.sign.group.parent.uuid===pier.original.parent,old:pier.original,new:pier.sign.group.position.toArray(),cuts:pier.cuts.length,surfaces:pier.faces()}));
const actor=eng.same('orig:ji'),r=rigs.get(actor.id),native=cast.native(r),frame=nav.frames.get('ship'),start=game.elapsed,stats={steps:0,miss:0,max:0};
const mirrorJi=eng.same('mirror:ji'),mirrorRig=rigs.get(mirrorJi.id),mirrorWay=[[3.85,7.71],[.94,7.71],[.94,7.95],[.2,7.95],[-.45,7.95],[-.45,7.4]],mirrorStats={index:0,steps:0,miss:0,end:null},oldHook=concurrentHook;concurrentHook=()=>{oldHook?.();if(mirrorStats.end!==null)return;let p=mirrorWay[mirrorStats.index];if(!p){mirrorStats.end=game.elapsed;return;}let w=nav.world(mirrorJi),q=W.localToWorld(frame,{x:p[0],y:1.25,z:p[1]}),dx=q.x-w.x,dz=q.z-w.z,d=Math.hypot(dx,dz);if(d<.025){mirrorStats.index++;return;}let den=Math.max(d,1.65/60);if(!nav.move(mirrorJi.id,dx/den,dz/den,1/60,{peerCollision:true}))mirrorStats.miss++;mirrorJi.yaw=Math.atan2(dx,dz)-ship.rotation.y;cast.updateFromNav(mirrorRig,nav,mirrorJi,{kind:'walk',time:game.elapsed,force:true});mirrorStats.steps++;};

let currentGoal=null;
function travel(goal,deadline=740){let a=actor,step=.05,w=W.worldToLocal(frame,nav.world(a)),key=(x,z)=>x+','+z,start=[Math.round(w.x/step),Math.round(w.z/step)],end=[Math.round(goal.x/step),Math.round(goal.z/step)],seen=new Map([[key(...start),null]]),queue=[start];
 function free(x,z){if(x*step>5.6||x*step< -6.2||z*step<5.8||z*step>21.7)return false;let p=W.localToWorld(frame,{x:x*step,y:-2.45,z:z*step});return !!nav.support(p,'lower',a.frame)&&!nav.obstructed(p,'lower',a.radius,a.height);}
 for(let i=0;i<queue.length&&i<60000;i++){let x=queue[i];if(key(...x)===key(...end))break;for(let d of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){let p=[x[0]+d[0],x[1]+d[1]],k=key(...p);if(seen.has(k)||!free(...p)||d[0]&&d[1]&&(!free(x[0]+d[0],x[1])||!free(x[0],x[1]+d[1])))continue;seen.set(k,x);queue.push(p);}}
 let path=[];if(seen.has(key(...end)))for(let p=end;p;p=seen.get(key(...p)))path.push({x:p[0]*step,z:p[1]*step});path.reverse();console.log('S5_PATH',JSON.stringify({from:w,to:goal,n:path.length,search:queue.length,distance:path.length?path.slice(1).reduce((a,p,i)=>a+Math.hypot(p.x-path[i].x,p.z-path[i].z),0):null}));if(!path.length)return false;
 let simple=path.filter((p,i)=>i===0||i===path.length-1||Math.abs((p.x-path[i-1].x)*(path[i+1].z-p.z)-(p.z-path[i-1].z)*(path[i+1].x-p.x))>1e-8);for(let v of simple){while(game.elapsed<deadline){let p=W.localToWorld(frame,{x:v.x,y:-2.45,z:v.z}),q=nav.world(a),dx=p.x-q.x,dz=p.z-q.z,d=Math.hypot(dx,dz);if(d<.022)break;let before={...q},den=Math.max(d,1.65/60);eng.tick(()=>{nav.refreshGeometry();if(!nav.move(a.id,dx/den,dz/den,1/60,{peerCollision:true}))stats.miss++;let w=nav.world(a);stats.max=Math.max(stats.max,Math.hypot(w.x-before.x,w.z-before.z));a.yaw=Math.atan2(dx,dz)-ship.rotation.y;cast.updateFromNav(r,nav,a,{kind:'walk',time:game.elapsed,force:true});stats.steps++;});if(stats.miss>10)return false;}if(game.elapsed>=deadline)return false;}
 return true;
}
const sign=pier.sign,redWorld=sign.redGrip.getWorldPosition(V()),redLoc=dock.mg.worldToLocal(redWorld.clone()),paintFoot={x:redLoc.x,z:redLoc.z+.55};
const routeOK=travel(paintFoot,736);let paintOK=false,turnOK=false,handError=null;
if(routeOK){let w=nav.world(actor);cast.update(r,{position:V(w.x,w.y,w.z),layer:'lower',yaw:ship.rotation.y,kind:'hold',hand:'R',handTargetWorld:redWorld,faceTarget:true,force:true,time:game.elapsed});handError=cast.contactError(r,redWorld,'R');paintOK=sign.touchPaintedPalm(native.handR);}
console.log('S5_ACTUAL_NATIVE_RED_CONTACT',JSON.stringify({t:game.elapsed,routeOK,paintOK,handError,actor:actor.id,rig:r.uuid,sameSign:sign.group.uuid===pier.original.uuid,stats,foot:actor.foot,frame:actor.frame,redLoc:redLoc.toArray()}));

let turnReport={};if(paintOK){
 const pose0=sign.safeTurnPose(0),loc0=W.worldToLocal(frame,{x:pose0.foot.x,y:pose0.foot.y,z:pose0.foot.z});let arrived=travel({x:loc0.x,z:loc0.z},736);
 if(arrived){let num=Math.ceil(Math.PI*1.90/1.65*60),failure=null,begin=game.elapsed,turnSteps=0,maxHand=0,maxFoot=0;for(let i=0;i<=num;i++){if(game.elapsed>=738.5){failure='time';break;}let p=i/num,next=sign.safeTurnPose(p),w=nav.world(actor),dx=next.foot.x-w.x,dz=next.foot.z-w.z,d=Math.hypot(dx,dz);eng.tick(()=>{
    if(d>.001){let den=Math.max(d,1.65/60);if(!nav.move(actor.id,dx/den,dz/den,1/60,{peerCollision:true}))failure='actual turn path blocked';}
    let w=nav.world(actor),ft=V(w.x,w.y,w.z);cast.update(r,{position:ft,layer:'lower',yaw:ship.rotation.y,kind:'hold',hand:'R',handTargetWorld:next.hand,faceTarget:true,force:true,time:game.elapsed});
    maxHand=Math.max(maxHand,cast.contactError(r,next.hand,'R'));maxFoot=Math.max(maxFoot,ft.distanceTo(next.foot));
    if(!sign.tryTurn(p,native.handR,ft))failure='actual turn contact denied';
    nav.refreshGeometry();
   });turnSteps++;if(failure)break;}
  turnOK=!failure&&sign.state.flip>=.999;turnReport={begin,end:game.elapsed,turnSteps,maxHand,maxFoot,failure,flip:sign.state.flip,turnOK};
 }else turnReport={arrived:false,end:game.elapsed};}
console.log('S5_ACTUAL_SIGN_TURN',JSON.stringify(turnReport));
const grip=turnOK&&travel({x:-.45,z:7.40},740.0),canGrip=nav.inReach(actor.id,'station5:lowerOriginalGrip');console.log('S5_REAL_RED_TO_GRIP',JSON.stringify({t:game.elapsed,chStats,originalSenderGrip:nav.inReach(ch.id,'dark:upper:senderGrip'),grip,canGrip,score:game.currentState().keysCount,stats,foot:actor.foot,frame:actor.frame,paintSame:sign.state.paintedHand===native.handR,timeBefore740:740-game.elapsed,remainingCaptureBudget:740-game.elapsed-1.48}));

// Dry-run only: preserve the complete 12:20 handoff clock, not inject K5.

assert(chStats.end!==null&&chStats.miss===0&&nav.inReach(ch.id,'dark:upper:senderGrip'));
console.log('S5_MIRROR_UPPER_ACTUAL',JSON.stringify({mirrorStats,foot:mirrorJi.foot,frame:mirrorJi.frame,grip:nav.inReach(mirrorJi.id,'station5:upperOriginalGrip')}));
const cleanSight=require('./native-clean-palm-visibility')(T,{nav,cast,sender:ch,receiver:mirrorJi,receiverRig:mirrorRig,ship,stationRoot:dock.m.group,sign});console.log('S5_UPPER_ACTUAL_CLEAN_PALM',JSON.stringify(cleanSight));
let actualSight=require('./native-reflected-red-palm')(T,{nav,cast,sender:ch,receiver:actor,receiverRig:r,baselineRig:mirrorRig,ship,stationRoot:dock.m.group,sign,mirror:reflector},'highfive');console.log('S5_ACTUAL_REAL_MIRROR_PALM',JSON.stringify(actualSight));
let anyScore=false,mirrorReturning=false;
if(actualSight.ok&&mirrorStats.end!==null&&mirrorStats.miss===0&&nav.inReach(mirrorJi.id,'station5:upperOriginalGrip')&&grip&&canGrip){
 // Original sender observed actual pigmented native palm via finite real
 // optical route. Candidate upper actor's native palm stays untreated.
 const upperPalm=cast.native(mirrorRig).handR.parent.children.find(o=>o.isMesh&&/ palm$/.test(o.name)&&o.geometry?.attributes?.color);
 assert(upperPalm&&sign.state.paintedHand===native.handR);
 const selectedRoute=actor.layer==='lower'?'down':'up'; // geometry-observed target, no correctAt.
 assert(ctrl.switchRole('sender')&&ctrl.actor.id==='orig:cheng'&&ctrl.select(selectedRoute)&&ctrl.interact());
 mirrorReturning=true;mirrorStats.end=null;mirrorStats.index=0;mirrorWay.splice(0,mirrorWay.length,[-.45,7.95],[.2,7.95],[.94,7.95],[.94,7.71],[3.85,7.71],[3.85,6.25]);console.log('S5_OTHER_WITNESS_RETREAT_AFTER_OBSERVED_CHOICE',game.elapsed);
 const senderAnchor='dark:upper:senderGrip',receiverAnchor='station5:lowerOriginalGrip';
 assert(nav.hasHold(ch.id,senderAnchor)&&ctrl.switchRole('lower')&&ctrl.actor.id==='orig:ji'&&ctrl.interact()&&nav.hasHold(actor.id,receiverAnchor));assert(ctrl.switchRole('sender'));
 const actualSlot=cast.navAnchorWorld(nav,'dark:upper:keySlot'),senderGrip=cast.navAnchorWorld(nav,senderAnchor),receiverGrip=cast.navAnchorWorld(nav,receiverAnchor);
 const probe=cast.make('orig:cheng');let best=null,trials=0;
 for(let x of [-2.40,-2.36,-2.32,-2.28,-2.24,-2.20])for(let z of [5.23,5.26,5.29,5.32,5.35]){let goal={x,y:1.25,z},w=W.localToWorld(frame,goal);if(!nav.support(w,'upper','ship')||nav.obstructed(w,'upper',ch.radius,ch.height))continue;
 for(let yaw of [-.3,-.15,0,.15,.3])for(let h of [.085,.105,.12]){let slot=actualSlot.clone().add(V(0,h,0));cast.update(probe,{position:V(w.x,w.y,w.z),layer:'upper',yaw:ship.rotation.y+yaw,kind:'hold',handTargetsWorld:{R:slot,L:senderGrip},force:true,time:game.elapsed+.6});let e1=cast.contactError(probe,slot,'R'),e2=cast.contactError(probe,senderGrip,'L'),val=Math.max(e1,e2);trials++;if(!best||val<best.val)best={goal,yaw,h,val};}}
 console.log('S5_NATIVE_KEY_POSE_PLAN',JSON.stringify({trials,best}));assert(best&&best.val<.035);
 eng.followMany([{id:ch.id,goal:best.goal}]);for(let i=0;i<10;i++){let w=nav.world(ch),p=W.localToWorld(frame,best.goal),dx=p.x-w.x,dz=p.z-w.z,d=Math.hypot(dx,dz);if(d<.0002)break;eng.tick(()=>{let den=Math.max(d,1.65/60);assert(nav.move(ch.id,dx/den,dz/den,1/60,{peerCollision:true}));});}
 let exactW=nav.world(ch),best2=null;for(let yaw=-.4;yaw<=.4;yaw+=.025)for(let h=.085;h<=.145;h+=.005){let slot=actualSlot.clone().add(V(0,h,0));cast.update(probe,{position:V(exactW.x,exactW.y,exactW.z),layer:'upper',yaw:ship.rotation.y+yaw,kind:'hold',handTargetsWorld:{R:slot,L:senderGrip},force:true,time:game.elapsed+.50001});let e1=cast.contactError(probe,slot,'R'),e2=cast.contactError(probe,senderGrip,'L'),val=Math.max(e1,e2);if(!best2||val<best2.val)best2={yaw,h,val};}assert(best2.val<.035);let previous=ch.yaw;for(let i=1;i<=30;i++)eng.tick(()=>{ch.yaw=previous+(best2.yaw-previous)*i/30;cast.updateFromNav(chRig,nav,ch,{kind:'idle',time:game.elapsed,force:true});});
 const slot=actualSlot.clone().add(V(0,best2.h,0)),w=nav.world(ch);cast.update(chRig,{position:V(w.x,w.y,w.z),layer:'upper',yaw:ship.rotation.y+ch.yaw,kind:'hold',handTargetsWorld:{R:slot,L:senderGrip},force:true,time:game.elapsed});cast.updateFromNav(r,nav,actor,{force:true,time:game.elapsed,visible:true});let errs={slot:cast.contactError(chRig,slot,'R'),sender:cast.contactError(chRig,senderGrip,'L'),receiver:cast.contactError(r,receiverGrip,'R')};
 console.log('S5_REAL_NATIVE_KEY_GRIPS',JSON.stringify({t:game.elapsed,errs}));assert(errs.slot<.04&&errs.sender<.04&&errs.receiver<.04&&game.elapsed<738.51);
 kr.handR.add(key);let wq=new T.Quaternion().setFromUnitVectors(V(0,1,0),slot.clone().sub(actualSlot).normalize());kr.handR.updateWorldMatrix(true,false);key.quaternion.copy(kr.handR.getWorldQuaternion(new T.Quaternion()).invert().multiply(wq));key.position.copy(keyGrip.position.clone().applyQuaternion(key.quaternion).negate());key.updateWorldMatrix(true,true);keyState='right-hand';assert(keyBinding.held(ch,{keyId:'K5'}));
 const originalKeyBefore=keyGrip.getWorldPosition(V());while(game.elapsed+1/60<738.51)eng.tick();advance(738.51);assert(ctrl.submit());
 let count=0;while(!game.currentState().solved[4]&&game.elapsed<740.2&&count++<120){G.stepFormalFrame(game,1/60,{beforeTick:()=>ctrl.physical.update(0),move:h=>{shipPose(game.currentState());concurrentHook?.();ctrl.physical.update(h);}});}
 let st5=game.currentState();assert(st5.solved[4]&&st5.keysCount===1&&key.uuid===keyUUID);assert(Math.abs(game.elapsed-740)<.04);anyScore=true;console.log('S5_ACTUAL_K5',JSON.stringify({elapsed:game.elapsed,score:st5.keysCount,key:st5.keys[4],keyUUID,keyHome,frames:keyFrames,initialKey:originalKeyBefore.toArray(),errs}));assert(ctrl.interact());assert(ctrl.switchRole('lower'));assert(ctrl.interact());
}else{console.log('S5_FAIL_CLOSED_NO_K5',JSON.stringify({sight:actualSight.ok,cleanSight:cleanSight.ok,mirrorReady:mirrorStats.end!==null&&mirrorStats.miss===0,grip,canGrip}));}
advance(740);
if(!mirrorReturning){mirrorStats.end=null;mirrorStats.index=0;mirrorWay.splice(0,mirrorWay.length,[-.45,7.95],[.2,7.95],[.94,7.95],[.94,7.71],[3.85,7.71],[3.85,6.25]);}
let stamp=false,stampError=null,stampRoute=false,atStamp=null;
if(grip){const q=sign.imprintPoint.getWorldPosition(V()),loc=dock.mg.worldToLocal(q.clone());stampRoute=travel({x:loc.x,z:loc.z+.55},747);
 if(stampRoute){let w=nav.world(actor);cast.update(r,{position:V(w.x,w.y,w.z),layer:'lower',yaw:ship.rotation.y,kind:'hold',hand:'R',handTargetWorld:q,faceTarget:true,force:true,time:game.elapsed});stampError=cast.contactError(r,q,'R');stamp=sign.stampPaintedPalm(native.handR);atStamp=game.elapsed;}}
console.log('S5_ACTUAL_SAME_NATIVE_BACK_STAMP',JSON.stringify({t:atStamp,stamp,actor:actor.id,rig:r.uuid,stampRoute,stampError,paintSame:sign.state.paintedHand===native.handR,sourceSignUUID:sign.group.uuid,ontoActual:sign.imprintPoint.uuid,foot:actor.foot,frame:actor.frame}));
let returnOK=false;if(stamp)returnOK=travel({x:-5.03,z:6.05},748);console.log('S5_POSTSTAMP_RETURN',JSON.stringify({t:game.elapsed,returnOK,foot:actor.foot,frame:actor.frame,score:game.currentState().keysCount,safeClosure:returnOK}));
if(returnOK){const startClose=game.elapsed;for(let i=1;i<=120;i++)eng.tick(()=>{let w=nav.world(actor),p=W.worldToLocal(frame,w),b=service.bounds;assert(!(!service.update(1-i/120,Math.abs(p.x+5.03)<.6&&p.z>b.z0&&p.z<b.z1)));});console.log('S5_ACTUAL_SERVICE_STOW',JSON.stringify({startClose,end:game.elapsed,ready:service.ready(),actorFrame:actor.frame,mirrorStats,mirrorFoot:mirrorJi.foot,mirrorFrame:mirrorJi.frame,score:game.currentState().keysCount}));}
assert.equal(game.currentState().keysCount,Number(anyScore));

assert(anyScore&&game.currentState().keysCount===1&&stamp&&returnOK);
assert(mirrorStats.end!==null&&mirrorStats.miss===0&&mirrorJi.frame==='ship');
assert(game.elapsed<750&&actor.frame==='ship');ctrl.exit();concurrentHook=null;reflector.setActive(false);
advance(750);s.animation.setPassengerGate(false);fold.update(30);nav.refreshGeometry();
const home=returns(rows,reqs,720);for(let r of rows){let a=eng.same(r.id);assert(a===refs.get(r.id)&&rigs.get(r.id).uuid===rigIds.get(r.id)&&glue.assertCabin(a,s));}
console.log('S5_ALL_FOUR_ORIGINAL_CABINS',JSON.stringify({gameElapsed:game.elapsed,home,score:game.currentState().keysCount,sourceKey:key.uuid,allRoles:rows.map(r=>({id:r.id,rig:rigs.get(r.id).uuid,foot:eng.same(r.id).foot,frame:eng.same(r.id).frame}))}));
