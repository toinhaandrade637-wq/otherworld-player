/* Independent probes of the V7.4.2 beats, using native 30 mm actors.
 * No browser, lighting, cat skin or optical occlusion is asserted here.
 * Optical fixtures are injected. Hand errors are measured on the cast. */
const assert=require('node:assert/strict'),D=require('../src/story.js'),S=require('../src/space.js'),Game=require('../src/state.js');
const {FirstLive}=require('../src/first-live.js'),T=require('../src/three.min.js');
global.window=global;global.THREE=T;require('../../../ep07/v38/src/characters.js');
const cast=EP07Characters.create(T),root=new T.Group(),models={};
const gait=require('../src/actor-realism.js'),evidence=require('../src/director-evidence.js');
const distance=(a,b)=>Math.hypot(...a.map((x,k)=>x-b[k]));
const metrics={palm:{},slotClearance:Infinity,stanceClearance:Infinity,travelPerStep:0};
function hand(q,id,label){
 const p=q.players[id],v=p.target,goal=new T.Vector3(...v);
 const a=models[id]??=cast.make(id,root);a.scale.setScalar(.030/cast.profile(id).height);
 const low=p.kind==='floorPress',prone=low&&v[1]-p.y<=.012;
 const pose0={position:new T.Vector3(p.p[0],p.y,p.p[1]),yaw:Math.atan2(v[0]-p.p[0],v[2]-p.p[1]),
   time:q.live?q.t:p.poseTime??q.t,kind:low?(prone?'prone':'kneelPress'):p.kind,
   amount:prone?.95:q.live?1:p.amount??1,charges:p.charges,out:p.out,force:true,hand:p.hand,handTargetWorld:goal};
 cast.native(a).lean=p.kind==='reach'?.16:0;
 const pose=evidence.prepare(T,D,q,id,cast,a,gait.prepare(T,D,q,id,cast,a,pose0));cast.update(a,pose);
 // Mirror the two-pass solver used by stage-view.render on transport hands.
 if(q.live||p.transport){
  const command=goal.clone();
  for(let n=0;n<2;n++){
   const error=goal.clone().sub(cast.handWorld(a,p.hand));
   if(error.length()<=.0012||error.length()>.006)break;
   command.add(error);const delta=command.clone().sub(goal);
   if(delta.length()>.004)command.copy(goal).add(delta.setLength(.004));
   cast.update(a,{...pose,handTargetWorld:command});
  }
 }
 gait.finish(T,D,q,id,cast,a,pose);
 const gap=cast.contactError(a,goal,p.hand);
 metrics.palm[label]=Math.max(gap,metrics.palm[label]||0);
 return gap;
}
const game=new Game();game.startPrep();game.tick(9.99);assert.equal(game.phase,'prep');game.tick(.01);assert.equal(game.phase,'running');assert.equal(game.elapsed,0);
assert.equal(S.robotPose(-1).crossing,false);
for(let i=0;i<20;i++){
 const t=i*90,p=S.robotPose(t+12),q=S.robotPose(t+12.8);
 assert.equal(p.phase,'pivot');assert(distance(p.p,q.p)<1e-8);assert(Math.cos(p.yaw-q.yaw)<-.999);
 assert(S.robotPose(t+14.99).crossing&&!S.robotPose(t+15).crossing);
}
let prev=S.robotPosition(0);
for(let i=1;i<=72000;i++){
 const p=S.robotPosition(i*.025);metrics.travelPerStep=Math.max(metrics.travelPerStep,distance(p,prev));prev=p;
}
assert(metrics.travelPerStep<.008);
for(let id of D.ids)assert.deepEqual(D.at(id,10).p,D.at(id,15).p);
for(let [a,b] of [[0,3],[469,500],[930,1009],[1745,1800]])for(let frame=0;frame<=(b-a)*100;frame++){
 const t=a+frame*.01,p=D.propSpool(t),yaw=D.spoolKinematicsAt(t).yaw,c=Math.cos(yaw),s=Math.sin(yaw);
 // Conservative 42×6 mm oriented footprint against each turned 6.75 mm
 // radius slot and each actor's 12 mm floor circle, sampled every 10 ms.
 function gap(q){const x=q[0]-p[0],z=q[1]-p[1];return Math.hypot(Math.max(0,Math.abs(x*c-z*s)-.003),Math.max(0,Math.abs(x*s+z*c)-.021))}
 for(const q of D.anchors.slot)metrics.slotClearance=Math.min(metrics.slotClearance,gap(q)-.00675);
 for(let id of D.ids)metrics.stanceClearance=Math.min(metrics.stanceClearance,gap(D.at(id,t).p)-.012);
}
for(let t of [-1,480,938,1758])assert(Math.abs(D.directorShaftAt(t).base-.01430)<1e-7);
for(let t of [79.25,80,81,81.79])hand(D.sample(t),'aye','ramp');
for(let t of [82,83,84,84.99]){
 const p=D.sample(t).players.aye;
 assert.equal(p.kind,'kneel');assert(!p.moving);assert.equal(p.y,.00886);
}
for(let t of [74,75,76,77,77.999])hand(D.sample(t),'cheng','plate');
assert(Math.abs(D.ringAt(1146).p[1]-D.floorHeight(D.anchors.catHook)-.0009)<1e-8);
for(let i=0;i<=48;i++)hand(D.sample(1146+i*11.99/48),'ji','ring');
for(let [id,t] of [['cheng',74],['aye',79],['lin',1112]]){assert.equal(D.sample(t-.01).players[id].charges,2);assert.equal(D.sample(t).players[id].charges,1);}
assert.equal(D.sample(1158).players.ji.charges,2);
let C=new FirstLive({visible:()=>true,contact:(id,v)=>hand(C.sample(),id,'live-'+id),
 cupReflection:(id,e)=>({eye:e,hit:[.73,.025,1.345],edge:[1.196,.009,1.676],normal:[1,0,0],cosine:.99999}),
 thirdPaw:()=>({contact:true,clear:false,clearance:0}),loopSeated:(p,seat)=>distance(p,seat)<.001});
function act(id,op){let r=C.request(id,op);if(r.pending)r=C.afterRender();assert(r.ok,op+' '+C.message+' '+JSON.stringify(metrics.palm));}
function tick(n){for(let i=0;i<n;i++){C.tick(.075);C.afterRender();}}
act('aye','lift');act('cheng','reshape');assert(!C.request('cheng','sight').ok);tick(55);
assert(C.formed&&C.charges.cheng===1);
C.reset('local');act('aye','lift');act('cheng','reshape');tick(10);
const partial=C.reshapeDepth;assert(partial>0&&partial<1);
act('cheng','release');tick(6);assert.equal(C.reshapeDepth,partial);assert.equal(C.charges.cheng,1);
C.reset('third');act('cheng','cupSight');act('cheng','skillStop');act('ji','loopAbility');tick(40);
console.log(metrics);
assert(C.third.loop.seated&&C.charges.ji===2&&C.charges.cheng===2);
assert(metrics.slotClearance>0&&metrics.stanceClearance>0);
assert(Object.values(metrics.palm).every(x=>x<=.002));
