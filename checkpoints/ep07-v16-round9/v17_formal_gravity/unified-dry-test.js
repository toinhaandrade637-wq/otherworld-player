'use strict';
const assert=require('node:assert/strict'),crypto=require('node:crypto'),path=require('path'),base=path.resolve('../v16_station_candidate'),review=path.resolve('../v16_next_review_source'),T=require(base+'/three.min.js');global.window=global;global.THREE=T;
require(base+'/hero.js');require(base+'/darkbox.js');require(base+'/central_transfer.js');require(review+'/characters.js');require('./mechanisms.js');const G=require(review+'/state.js'),W=require('./walk.js'),glue=require('./formal-glue');require('./ship.prototype.js');
const V=(...a)=>new T.Vector3(...a),s=buildShip({THREE:T}),ship=s.group,scene=new T.Group();scene.add(ship);upgradeShipProps({THREE:T},s);
let ds=[];for(let i=0;i<2;i++){let d=buildDarkBox({THREE:T,darkboxBackWall:true});d.group.position.set(-2.4,i?-2.45:1.25,5.9);d.group.rotation.y=Math.PI;if(i)d.group.scale.y=-1;ship.add(d.group);ds.push(d);}EP07CentralTransfer.build({THREE:T},s,ds);
const cell=require('./central_candidate')(T),quat=new T.Quaternion().setFromAxisAngle(V(0,1,0),Math.PI/2),offset=V(-.6,0,.8).sub(V(0,0,cell.cz).applyQuaternion(quat));cell.group.position.copy(offset);cell.group.quaternion.copy(quat);ship.add(cell.group);let gates=require('./gate_board')(T,cell);ship.updateMatrixWorld(true);
const game=new G({auto:false,variant:'text'}),cast=EP07Characters.create(T),rigs=new Map(),st=Array.from({length:6},(_,i)=>{let angle=Math.PI/2-i*Math.PI/3,yaw=Math.atan2(Math.cos(angle),Math.sin(angle)),mg=new T.Group(),m=buildMechanisms({THREE:T},i+1);mg.position.set(410*Math.cos(angle),0,410*Math.sin(angle));mg.rotation.y=yaw;mg.add(m.group);scene.add(mg);mg.updateMatrixWorld(true);return{id:i+1,a:angle,yaw,mg,m};});
const src=st[0].m.anchors.looseRivet,marker=st[0].m.routePhysicalMarkers.original,sourceUUID=src.uuid,markerUUID=marker.uuid;
const preClock=require('./preflight-clock')(game);let calls=0,sampleMetadata=[];
const ctrl=W.mountProject({T,shipObj:s,ship,st,darkboxes:ds,game,getState:()=>game.currentState(),camera:new T.PerspectiveCamera(),persistentRoster:()=>true,allowMirrorSeat:()=>false,allowAction:()=>preClock.canScore(),actorProfile:id=>cast.profile(id),recordSample(cfg){
 // Exact type of procedural placeholder currently used by frozen 6cf main.
 // It is not author-dialogue audio or a proof of bridge cassette return.
 assert.equal(cfg.sender,'orig:chen');assert.equal(cfg.station,1);const a=ctrl.nav.actors.get(cfg.sender),q=src.getWorldPosition(V()),p=ctrl.nav.world(a),d=Math.hypot(q.x-p.x,q.y-p.y,q.z-p.z),gain=Math.min(1,3/Math.max(3,d)),waveform=[];
 for(let k=0;k<384;k++){let t=k/384*1.2,signal=0;for(let tap of [.16,.47]){let z=t-tap-d/343;if(z>=0)signal+=Math.sin(z*2*Math.PI*21)*Math.exp(-z*31)*gain}let u=t-.78-d/343;if(u>=0&&u<.19)signal+=Math.sin(u*2*Math.PI*73+Math.sin(u*39))*Math.sin(u/.19*Math.PI)*gain*.48;waveform.push(Math.round(signal*10000)/10000)}
 calls++;sampleMetadata.push({sourceUUID:src.uuid,source:q.toArray(),actor:a.id,distance:d});return{tag:'机关拟音样本 · 非人物录音',waveform,description:'基于本站物理声源距离的可回放拟音，仅用于记录状态和声音证据机制验证，不代替剧本演员录音。'};},toast:m=>{}});
const nav=ctrl.nav;for(let layer of ['upper','lower'])for(let z of [-.05,1.65])nav.obstacle('prototype_cell_side_'+layer+'_'+z,'ship',layer,{x0:-1.15,x1:3.4,z0:z-.015,z1:z+.015,y0:layer==='upper'?1.25:-4.60,y1:layer==='upper'?3.4:-2.45});
function shipPose(next){let t=next.elapsed,idx=Math.min(9,Math.floor(t/180)),i=idx%6,frac=t-idx*180,q=Math.max(0,Math.min(1,(frac-30)/150)),e=q*q*(3-2*q),az=Math.PI/2-i*Math.PI/3-e*Math.PI/3;if(t>=1650)az=Math.PI/2-3*Math.PI/3-(t-1650)/150*.28;ship.position.set(410*Math.cos(az),0,410*Math.sin(az));ship.rotation.y=Math.atan2(Math.cos(az),Math.sin(az));ship.updateWorldMatrix(true,false);}
function syncStation(){let state=game.currentState(),local=state.elapsed-state.dockStart;for(let q of st){let active=q.id===state.station&&state.docked; q.m.update({...state,active,activeStation:state.station,station:state.station,dockProgress:active?Math.max(0,Math.min(1,local/1.4,(30-local)/1.3)):0,route:state.correctRoute==='up'?'upper':'lower',selected:null,evidence:active&&state.visit>1?1:0},state.elapsed);q.mg.updateMatrixWorld(true);}}
shipPose(game.currentState());syncStation();assert(ctrl.enter('sender'));
for(let [id,a] of nav.actors){let r=cast.make(id);scene.add(r);rigs.set(id,r);}

const eng=require('./transfer-driver')({T,game,Game:G,W,nav,ship,shipObj:s,cell,gates,cast,rigs,shipPose,phaseClock:preClock});
let refs=new Map(nav.actors),rigIds=new Map([...rigs].map(([id,r])=>[id,r.uuid])),schedule=[],savedSha=null;
function advance(t){assert(t>=game.elapsed&&preClock.canScore());while(game.elapsed<t){game.advance(Math.min(1,t-game.elapsed));shipPose(game.currentState());}syncStation();}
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
for(let stop=0;stop<10;stop++){
 let station=stop%6+1,visit=Math.floor(stop/6)+1,dock=stop*180,prepStart=game.elapsed,batches=[],stage=null;
 if(stop>0){let pre=glue.preflight(game,G,nav,station,visit);rows=pre.required;reqs=pre.blockers.map(b=>glue.transferRequest(game,G,nav,station,visit,b.id,rigs.get(b.id)));assert(reqs.every(Boolean)&&reqs.length%2===0);
  for(let i=0;i<reqs.length;i+=2){let pair=reqs.slice(i,i+2);assert.equal(pair[0].id.replace('orig:',''),pair[1].id.replace('mirror:',''));let tr=eng.transferPair(pair);let approach=eng.followMany(actualStageGoals(pair));batches.push({...tr,clearExitFrames:approach.frames});}
  stage=stageAll(rows);assert(game.elapsed<dock);advance(dock);
 }else stage=firstStage;
 assert(glue.preflight(game,G,nav,station,visit).canStage);console.log('UNIFIED_DOCK_READY',station,visit,game.elapsed);
 if(station===1){
  if(!ctrl.active)assert(ctrl.enter('sender'));assert.equal(ctrl.actor.id,'orig:chen');let a=eng.same('orig:chen');
  eng.followMany([{id:a.id,goal:{x:-3.17,y:1.25,z:5.15}}]);syncStation();assert(nav.inReach(a.id,'dark:upper:recorder'));
  if(visit===1){assert(ctrl.record());let rec=game.actorState('original').recordings[0].sample;savedSha=crypto.createHash('sha256').update(JSON.stringify(rec.waveform)).digest('hex');console.log('UNIFIED_FIRST_RECORD',game.elapsed,savedSha);}
  else{let rec=game.actorState('original').recordings[0].sample;assert.equal(crypto.createHash('sha256').update(JSON.stringify(rec.waveform)).digest('hex'),savedSha);assert.equal(rec.visit,1);console.log('UNIFIED_RETURN_RECORD',game.elapsed,savedSha,'authorAudioVerified=false bridgeTransportVerified=false');}
  ctrl.exit();
 }
 assert(game.elapsed<dock+30);advance(dock+30);
 let back=returns(rows,reqs,dock);
 schedule.push({station,visit,dock,prepStart,prepEnd:stop>0?dock:0,returnStart:dock+30,returnEnd:back.home,required:rows.map(r=>r.id),transferPairs:reqs.length/2,stage,batches,back});
 console.log('UNIFIED_DOCK_RETURN',station,visit,back.home);
}
advance(1800);assert(game.currentState().failed&&game.currentState().keysCount===0);assert.equal(calls,1);
 for(let [id,a] of refs){assert.equal(nav.actors.get(id),a);assert.equal(rigs.get(id).uuid,rigIds.get(id));assert(glue.assertCabin(a,s));}
console.log('UNIFIED_DRY_PASS',JSON.stringify({preflight:preClock.inspect(),schedule,stats:eng.stats,score:game.currentState().keysCount,failed:game.currentState().failed,identities:refs.size,recordingSha:savedSha,markerTransportVerified:false}));
