/* Actual keyboard controller + existing actual actor map + Game. Explicit
 * independent known-six-keys fixture only; never claims previous stations. */
const assert=require('node:assert/strict'),B='./',T=require(B+'three.min.js');global.window=global;global.THREE=T;
require(B+'ship.js');require(B+'characters.js');require(B+'hero.js');require(B+'darkbox.js');require(B+'central_transfer.js');
const Game=require(B+'state.js'),W=require('./walk.js'),N=require(B+'island_nav.js'),WB=require('./white-boarding'),Y=require('./return-ship-v61');
const blue=buildShip({THREE:T}),white=Y.build(T),world=new T.Group(),camera=new T.PerspectiveCamera();world.add(blue.group,white.group);upgradeShipProps({THREE:T},blue);let ds=[];for(let sign of [1,-1]){let o=buildDarkBox({THREE:T,darkboxBackWall:true});let g=o.group;g.position.set(-2.4,sign===1?1.25:-2.45,5.9);g.rotation.y=Math.PI;if(sign===-1)g.scale.y=-1;blue.group.add(g);ds.push(o);}EP07CentralTransfer.build({THREE:T},blue,ds);blue.group.position.set(131,0,-172);blue.group.rotation.y=.73;world.updateWorldMatrix(true,true);
let game=new Game({auto:false,variant:'v6.1'}),scope='formal',epoch=1,rigs=new Map(),cast=EP07Characters.create(T),roles=[];
game.seek(1644,{replay:true});game.setAuto(false);assert.equal(game.currentState().keysCount,6);
const C=W.mountProject({T,shipObj:blue,ship:blue.group,st:[],darkboxes:ds,game,camera,getScope:()=>scope,getEpoch:()=>epoch,actorProfile:k=>cast.profile(k),getState:()=>game.currentState(),toast:()=>{},onRoles:r=>roles=r,onActorPose(a,p){
 let r=rigs.get(a.id);if(!r){r=cast.make(a.id,world);rigs.set(a.id,r);}
 cast.updateFromNav(r,C.nav,a,{time:game.elapsed,visible:true});
},allowAction:()=>!game.complete&&!game.failed});
const adapter=WB.create(T,{blue,white,nav:C.nav,IslandNav:N,game});C.attachWhiteBoarding(adapter);
assert.equal(adapter.tick(1644,{solved:true,sourceSelected:true}).connected,false);
assert.equal(C.enterWhiteTerminal(),false);assert.equal(C.prepareWhiteLab(),false);
game.advance(40);adapter.tick(game.elapsed,{solved:true,sourceSelected:true});assert.equal(adapter.connected,true);
assert.equal(C.whiteStatus().ready,false);assert.equal(C.prepareWhiteLab(),false,'formal cannot stage lab actors');
assert.equal(C.nav.actors.size,0);assert.equal(game.boarded.length,0);
// Explicit isolated lab, same engine is reset to independent known-six-key history.
scope='lab';epoch++;C.resetWorldScope();game.reset({auto:false,variant:'v6.1'});game.seek(1684,{replay:true});game.setAuto(false);adapter.tick(game.elapsed,{solved:true,sourceSelected:true});assert.equal(C.prepareWhiteLab(),true);assert.equal(C.whiteStatus().ready,true);
const originals=new Map(C.nav.actors);assert.equal(originals.size,6);assert.equal(C.enterWhiteTerminal('lin'),true);assert.equal(C.isWhiteTerminal(),true);
assert.equal(C.select('up'),false);assert.equal(C.record(),false);assert.equal(C.submit(),false);assert.equal(C.switchTerminalRole('mirror:lin'),false);
let count=0,distance=0,maxSeam=0,transitions=[],order=['lin','cheng','ji','zhou','aye','chen'],pids=['aye','zhou','cheng','ji','chen','lin'];
let park={lin:[-1.35,0],cheng:[-2.70,0],ji:[-3.85,-.80],zhou:[-6.35,0],aye:[-4,1],chen:[-5.35,0]},V=(...x)=>new T.Vector3(...x);
for(let id of order){
 assert.ok(C.switchTerminalRole(id));let a=C.actor,previous=a.frame;assert.equal(a,originals.get('orig:'+id));
 let dock=adapter.inspect(),idx=pids.indexOf(id);
 const points=[...blue.anchors.candidatePathUpper[idx].slice(1).map(p=>[p[0],p[2]]),[0,2.25],[0,-2.1],[0,dock.dockZ+1.5],[0,dock.dockZ],[park[id][0]+dock.dockX,dock.dockZ],[park[id][0]+dock.dockX,dock.dockZ+park[id][1]]];
 for(let [x,z] of points){let target=blue.group.localToWorld(V(x,1.25,z));for(let k=0;k<3000;k++){
  if(game.complete)break;
  const p=C.nav.world(a),dx=target.x-p.x,dz=target.z-p.z,d=Math.hypot(dx,dz);if(d<.001)break;
  const frame=C.nav.frames.get(a.frame),f=typeof frame.pose==='function'?frame.pose():frame.pose;
  a.yaw=Math.atan2(dx,dz)-f.yaw;let dt=Math.min(1/60,d/C.nav.speed);
  C.setInput('KeyW',true);
  const res=Game.stepFormalFrame(game,dt,{move:(h,next)=>{adapter.tick(next.elapsed,{solved:true,sourceSelected:true});C.update(h)}});
  C.setInput('KeyW',false);
  let q=C.nav.world(a);distance+=Math.hypot(q.x-p.x,q.z-p.z);count++;
  if(a.frame!==previous){transitions.push({id,from:previous,to:a.frame});previous=a.frame;}
  const rig=rigs.get(a.id);if(rig)maxSeam=Math.max(maxSeam,rig.getWorldPosition(V()).distanceTo(V(q.x,q.y,q.z)));
  if(!game.complete&&Math.hypot(q.x-p.x,q.z-p.z)<1e-6)throw Error(JSON.stringify({id,x,z,frame:a.frame,position:p,dt,state:game.currentState().elapsed}));
 }}
 assert.equal(a.frame,'white');assert.ok(game.boarded.includes(id));assert.equal(a,originals.get('orig:'+id));
}
assert.ok(game.complete);assert.equal(game.boarded.length,6);assert.deepEqual(game.boarded,order);assert.ok(game.successAt<1800);assert.ok(maxSeam<1e-6);
const at=game.successAt,pre=white.group.position.clone();adapter.tick(at,{solved:true,sourceSelected:true,visualElapsed:1812});assert.equal(game.elapsed,at);assert.ok(white.group.position.distanceTo(pre)>20);assert.equal(adapter.connected,false);
C.resetWorldScope();scope='formal';epoch++;assert.equal(C.nav.actors.size,0);assert.equal(C.prepareWhiteLab(),false);assert.equal(C.whiteStatus().ready,false);
console.log(JSON.stringify({ok:true,keyboardActualController:true,moves:count,distance,maxSeam,transitions,boarded:game.boarded,successAt:at,mainClockFrozen:game.elapsed===at,visualSeparatelyDeparted:true,formalMissingRosterRejected:true,labScopeOnly:true,scopeClean:true},null,2));
