'use strict';
const assert=require('node:assert/strict'),path=require('path'),base=path.resolve('../v16_station_candidate'),review=path.resolve('../v16_next_review_source'),T=require(base+'/three.min.js');global.window=global;global.THREE=T;
require(base+'/hero.js');require(base+'/darkbox.js');require(base+'/central_transfer.js');require(review+'/characters.js');const G=require(review+'/state.js'),W=require('./walk.js'),glue=require('./formal-glue');require('./ship.prototype.js');
const V=(...a)=>new T.Vector3(...a),s=buildShip({THREE:T}),ship=s.group,scene=new T.Group();scene.add(ship);upgradeShipProps({THREE:T},s);
let ds=[];for(let i=0;i<2;i++){let d=buildDarkBox({THREE:T,darkboxBackWall:true});d.group.position.set(-2.4,i?-2.45:1.25,5.9);d.group.rotation.y=Math.PI;if(i)d.group.scale.y=-1;ship.add(d.group);ds.push(d);}EP07CentralTransfer.build({THREE:T},s,ds);
const cell=require('./central_candidate')(T),quat=new T.Quaternion().setFromAxisAngle(V(0,1,0),Math.PI/2),offset=V(-.6,0,.8).sub(V(0,0,cell.cz).applyQuaternion(quat));cell.group.position.copy(offset);cell.group.quaternion.copy(quat);ship.add(cell.group);let gates=require('./gate_board')(T,cell);ship.updateMatrixWorld(true);
const nav=new W.NavWorld();W.bindGeometry(nav,{id:'ship',object:ship,provider:s});
for(let layer of ['upper','lower'])for(let z of [-.05,1.65])nav.obstacle('prototype_cell_side_'+layer+'_'+z,'ship',layer,{x0:-1.15,x1:3.4,z0:z-.015,z1:z+.015,y0:layer==='upper'?1.25:-4.60,y1:layer==='upper'?3.4:-2.45});
const game=new G({auto:false,variant:'text'}),cast=EP07Characters.create(T),rigs=new Map(),pids=['aye','zhou','cheng','ji','chen','lin'];
for(let [side,layer] of [['orig','upper'],['mirror','lower']])for(let i=0;i<6;i++){let id=side+':'+pids[i],pr=cast.profile(id),a=s.anchors[layer==='upper'?'candidateUpper':'candidateLower'][i],obj=nav.actor(id,'ship',layer,W.vec(...a),{original:side==='orig',height:pr.height,eye:pr.eye});obj.yaw=Math.PI/2;let rig=cast.make(id);scene.add(rig);rigs.set(id,rig);}
function shipPose(next){let t=next.elapsed,idx=Math.min(9,Math.floor(t/180)),i=idx%6,frac=t-idx*180,q=Math.max(0,Math.min(1,(frac-30)/150)),e=q*q*(3-2*q),az=Math.PI/2-i*Math.PI/3-e*Math.PI/3;if(t>=1650)az=Math.PI/2-3*Math.PI/3-(t-1650)/150*.28;ship.position.set(410*Math.cos(az),0,410*Math.sin(az));ship.rotation.y=Math.atan2(Math.cos(az),Math.sin(az));ship.updateWorldMatrix(true,false);}
shipPose(game.currentState());nav.refreshGeometry();
let engine=require('./transfer-driver')({T,game,Game:G,W,nav,ship,shipObj:s,cell,gates,cast,rigs,shipPose});
function advanceTo(t){assert(t>=game.elapsed);while(game.elapsed<t){game.advance(Math.min(1,t-game.elapsed));shipPose(game.currentState());}}

const rows=[];advanceTo(30);console.log('INITIAL_DOCK_UNVERIFIED',0,'no pregame transfer staged; no score');
for(let stop=1;stop<10;stop++){
 let station=stop%6+1,visit=Math.floor(stop/6)+1,dock=stop*180;
 let pre=glue.preflight(game,G,nav,station,visit),reqs=pre.blockers.map(b=>glue.transferRequest(game,G,nav,station,visit,b.id,rigs.get(b.id)));
 assert(reqs.every(Boolean));assert(reqs.length%2===0);
 const prepStart=game.elapsed,batches=[];
 for(let i=0;i<reqs.length;i+=2){let pair=reqs.slice(i,i+2);assert(pair[0].id.replace('orig:','')===pair[1].id.replace('mirror:',''));let tr=engine.transferPair(pair);let stage=engine.followMany(pair.map(q=>({id:q.id,goal:engine.cabinGoal(q.id,q.to)})));batches.push({pair:pair.map(q=>q.id),tr,stagedAt:game.elapsed,stageFrames:stage.frames});}
 let prepEnd=game.elapsed;assert(prepEnd<dock,'prep misses next dock');
 advanceTo(dock);assert(glue.preflight(game,G,nav,station,visit).canStage);
 console.log('DOCK_READY',station,visit,'prep',prepStart,prepEnd,'required',reqs.map(q=>q.id),'no score',game.currentState().keysCount);
 advanceTo(dock+30);let returnStart=game.elapsed,backBatches=[];
 for(let i=0;i<reqs.length;i+=2){let pair=reqs.slice(i,i+2).map(q=>({actor:engine.same(q.id),rig:rigs.get(q.id),id:q.id,from:q.to,to:q.from,source:{...engine.same(q.id).foot},elapsedStart:game.elapsed,deadline:dock+180,scope:'return_previous_station'}));let tr=engine.transferPair(pair);let b=engine.followMany(pair.map(q=>({id:q.id,goal:engine.cabinGoal(q.id,q.to)})));backBatches.push({pair:pair.map(q=>q.id),tr,homeAt:game.elapsed,homeFrames:b.frames});}
 for(let q of reqs)assert(glue.assertCabin(engine.same(q.id),s));assert(game.elapsed<dock+180,'return overruns next dock');
 rows.push({station,visit,dock,prepStart,prepEnd,returnStart,returnEnd:game.elapsed,transferPairs:reqs.length/2,batches,backBatches});
 console.log('DOCK_RETURN',station,visit,game.elapsed);
}
advanceTo(1800);assert.equal(game.currentState().keysCount,0);assert(game.currentState().failed);assert.equal(engine.stats.supportMiss,0);assert.equal(engine.stats.gateHits,0);
console.log('ALL_DRY_PASS',JSON.stringify({rows,stats:engine.stats,score:game.currentState().keysCount,failed:game.currentState().failed,identity:nav.actors.size}));
