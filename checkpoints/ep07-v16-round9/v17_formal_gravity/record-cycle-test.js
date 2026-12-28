'use strict';
const assert=require('node:assert/strict'),crypto=require('node:crypto'),path=require('path'),base=path.resolve('../v16_station_candidate'),review=path.resolve('../v16_next_review_source'),T=require(base+'/three.min.js');global.window=global;global.THREE=T;
require(base+'/hero.js');require(base+'/darkbox.js');require(base+'/central_transfer.js');require(review+'/characters.js');require('./mechanisms.js');const G=require(review+'/state.js'),W=require('./walk.js'),glue=require('./formal-glue');require('./ship.prototype.js');
const V=(...a)=>new T.Vector3(...a),s=buildShip({THREE:T}),ship=s.group,scene=new T.Group();scene.add(ship);upgradeShipProps({THREE:T},s);
let ds=[];for(let i=0;i<2;i++){let d=buildDarkBox({THREE:T,darkboxBackWall:true});d.group.position.set(-2.4,i?-2.45:1.25,5.9);d.group.rotation.y=Math.PI;if(i)d.group.scale.y=-1;ship.add(d.group);ds.push(d);}EP07CentralTransfer.build({THREE:T},s,ds);
const cell=require('./central_candidate')(T),quat=new T.Quaternion().setFromAxisAngle(V(0,1,0),Math.PI/2),offset=V(-.6,0,.8).sub(V(0,0,cell.cz).applyQuaternion(quat));cell.group.position.copy(offset);cell.group.quaternion.copy(quat);ship.add(cell.group);let gates=require('./gate_board')(T,cell);ship.updateMatrixWorld(true);
const game=new G({auto:false,variant:'text'}),cast=EP07Characters.create(T),rigs=new Map(),st=Array.from({length:6},(_,i)=>{let angle=Math.PI/2-i*Math.PI/3,yaw=Math.atan2(Math.cos(angle),Math.sin(angle)),mg=new T.Group(),m=buildMechanisms({THREE:T},i+1);mg.position.set(410*Math.cos(angle),0,410*Math.sin(angle));mg.rotation.y=yaw;mg.add(m.group);scene.add(mg);mg.updateMatrixWorld(true);return{id:i+1,a:angle,yaw,mg,m};});
const src=st[0].m.anchors.looseRivet,marker=st[0].m.routePhysicalMarkers.original,sourceUUID=src.uuid,markerUUID=marker.uuid;
let calls=0,sampleMetadata=[];
const ctrl=W.mountProject({T,shipObj:s,ship,st,darkboxes:ds,game,getState:()=>game.currentState(),camera:new T.PerspectiveCamera(),persistentRoster:()=>true,allowMirrorSeat:()=>false,actorProfile:id=>cast.profile(id),recordSample(cfg){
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
const eng=require('./transfer-driver')({T,game,Game:G,W,nav,ship,shipObj:s,cell,gates,cast,rigs,shipPose});
let chen=eng.same('orig:chen'),chRig=rigs.get(chen.id);assert.equal(ctrl.actor,chen);
let recordPath=eng.followMany([{id:chen.id,goal:{x:-3.17,y:1.25,z:5.15}}]);syncStation();
assert(game.elapsed<30);assert(nav.inReach(chen.id,'dark:upper:recorder'));
let recTarget=cast.navAnchorWorld(nav,'dark:upper:recorder'),chFoot=nav.world(chen);cast.update(chRig,{position:chFoot,yaw:ship.rotation.y+chen.yaw,layer:'upper',handTargetWorld:recTarget,faceTarget:true,kind:'hold',force:true,time:game.elapsed});let handErr=cast.contactError(chRig,recTarget,'R');
assert(ctrl.record());let sample=game.actorState('original').recordings[0].sample,tag=sample.tag,sha=crypto.createHash('sha256').update(JSON.stringify(sample.waveform)).digest('hex');assert.equal(calls,1);console.log('FIRST_REAL_RECORDER',JSON.stringify({elapsed:game.elapsed,frames:recordPath.frames,handError:handErr,tag,sha,...sampleMetadata[0]}));
let home=eng.followMany([{id:chen.id,goal:eng.cabinGoal(chen.id,'upper')}]);assert(glue.assertCabin(chen,s));assert(game.elapsed<30);ctrl.exit();console.log('FIRST_HOME',game.elapsed,home.frames);
function advance(t){assert(t>=game.elapsed);while(game.elapsed<t){game.advance(Math.min(1,t-game.elapsed));shipPose(game.currentState());}syncStation();}
advance(960);
const ids=['orig:aye','mirror:aye'],requests=ids.map(id=>glue.transferRequest(game,G,nav,1,2,id,rigs.get(id)));assert(requests.every(Boolean));let f=eng.transferPair(requests);eng.followMany(requests.map(q=>({id:q.id,goal:eng.cabinGoal(q.id,q.to)})));
advance(1080);assert(glue.preflight(game,G,nav,1,2).canStage);assert(ctrl.enter('sender'));assert.equal(ctrl.actor,chen);
eng.followMany([{id:chen.id,goal:{x:-3.17,y:1.25,z:5.15}}]);syncStation();
const read=game.actorState('original').recordings[0].sample;assert.equal(crypto.createHash('sha256').update(JSON.stringify(read.waveform)).digest('hex'),sha);assert.equal(read.visit,1);assert.equal(calls,1);assert.equal(src.uuid,sourceUUID);assert.equal(marker.uuid,markerUUID);
console.log('SECOND_REAL_RECORDER_READ',JSON.stringify({elapsed:game.elapsed,originalVisit:read.visit,sha,sourceUUID,markerUUID,score:game.currentState().keysCount,recordingUnchanged:true,bridgeTransportVerified:false,authorAudioVerified:false}));
eng.followMany([{id:chen.id,goal:eng.cabinGoal(chen.id,'upper')}]);assert(glue.assertCabin(chen,s));ctrl.exit();assert(game.elapsed<1110);advance(1110);
let back=requests.map(q=>({actor:eng.same(q.id),rig:rigs.get(q.id),id:q.id,from:q.to,to:q.from}));eng.transferPair(back);eng.followMany(back.map(q=>({id:q.id,goal:eng.cabinGoal(q.id,q.to)})));for(let id of ids)assert(glue.assertCabin(eng.same(id),s));
assert.equal(game.currentState().keysCount,0);console.log('EVIDENCE_DRY_STOP',game.elapsed,'original actor recording state persisted, no key submitted: actual author audio and same bridge marker carrier route not proved');
