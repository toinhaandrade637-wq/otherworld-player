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

let clock=require('./preflight-clock')(game);
let engine=require('./transfer-driver')({T,game,Game:G,W,nav,ship,shipObj:s,cell,gates,cast,rigs,shipPose,phaseClock:clock});
const prepRefs=new Map(nav.actors),prepRigIds=new Map([...rigs].map(([id,r])=>[id,r.uuid]));
// Pregame assignment is source private role planning, not a player answer.
// Game reports first dock at t=0 but formal input gate remains closed.
const requirement=glue.assignments(game,G,1,1);
const change=requirement.filter(r=>nav.actors.get(r.id).layer!==r.layer);
const reqs=change.map(r=>{let actor=nav.actors.get(r.id);return{...r,actor,rig:rigs.get(r.id),from:actor.layer,to:r.layer,source:{...actor.foot},scope:'preflight_no_score'};});
assert(!clock.canScore());assert.equal(game.elapsed,0);assert.equal(reqs.length,2);
let turn=engine.transferPair(reqs);console.log('PREFLIGHT_TURN',JSON.stringify(turn));
let goals=requirement.map(r=>({id:r.id,goal:{x:r.role==='receiver'?3.85:-2.4,y:r.layer==='upper'?1.25:-2.45,z:r.role==='receiver'?6.25:5.23}}));
let staged=engine.followMany(goals);
function ready(){const q=glue.preflight(game,G,nav,1,1);if(!q.canStage)return false;for(let p of goals){let a=nav.actors.get(p.id);if(a!==prepRefs.get(p.id)||rigs.get(p.id).uuid!==prepRigIds.get(p.id)||a.frame!=='ship'||Math.hypot(a.foot.x-p.goal.x,a.foot.z-p.goal.z)>.05)return false;}
 for(let a of nav.actors.values())if(!goals.some(p=>p.id===a.id)&&!glue.assertCabin(a,s))return false;return true;}
assert(ready());assert.equal(game.elapsed,0);assert.equal(game.currentState().keysCount,0);
console.log('PREFLIGHT_READY',JSON.stringify({...clock.inspect(),staged,score:game.currentState().keysCount,identity:nav.actors.size}));
assert(clock.beginCountdown(ready));const prepared=new Map([...nav.actors].map(([id,a])=>[id,{...a.foot}]));
for(let i=0;i<600;i++){assert(!clock.canScore());engine.tick();}
assert(clock.canScore());assert.equal(game.elapsed,0);for(let [id,a] of nav.actors)assert.deepEqual(a.foot,prepared.get(id));assert(ready());
console.log('COUNTDOWN_COMPLETE',JSON.stringify(clock.inspect()),'all actual footpoints preserved');
engine.tick();assert.equal(game.elapsed,.016667);assert.equal(game.currentState().dockRemaining,29.983333);assert.equal(game.currentState().keysCount,0);
console.log('FORMAL_ZERO_STARTED',JSON.stringify({...clock.inspect(),stats:engine.stats,markerTransportVerified:false,noSubmit:true}));
