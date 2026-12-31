// Run from EP07. Native skeletons, real metre-space shoulder and hand IK.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const T=require('../three.min.js');global.window=global;global.THREE=T;
require('../water-gate.js');require('../opening-route-data.js');
vm.runInThisContext(fs.readFileSync('src/characters.js','utf8'));
const gate=global.EP07OpeningWaterGate,cast=EP07Characters.create(T),frame=new T.Group();
const actors=gate.IDs.flatMap(id=>['orig:','mirror:'].map(pre=>cast.make(pre+id)));
const scene=new T.Scene();scene.add(...actors,frame);frame.position.set(17,0,4);frame.rotation.y=.72;
const run=gate.create(T,frame,actors);assert.ok(run.start());
let last=6,largest=0,smallest=1,count=0,endpoint=0;
const firstDry=new Map(),prev=new Map(),order=[];
for(let i=0;i<=920;i++){
 const t=i/50,q=run.sample(t);
 assert.ok(q.eye.toArray().every(Number.isFinite));assert.ok(q.aim.distanceTo(q.eye)>.75);
 assert.equal(new Set(q.rows.map(r=>r.id)).size,q.count);assert.ok(q.count>=last&&q.count<=12);
 if(t<1.8)assert.equal(q.count,6);
 if(t>1.9&&t<6.7)assert.equal(q.count,7);
 if(t>9.4)assert.equal(q.count,12);
 assert.equal(run.state().count,q.count);last=q.count;
 for(const r of q.rows){
  const previous=prev.get(r.id);
  if(previous)assert.ok(r.foot.distanceTo(previous)<.14,'foot discontinuity '+r.id+' '+t+' '+r.foot.distanceTo(previous));
  prev.set(r.id,r.foot);
  if(r.id.startsWith('orig:')&&r.swimHeadY>0&&!firstDry.has(r.id)){firstDry.set(r.id,t);order.push(r.id);}
  if(t===run.duration){
   const k=gate.IDs.indexOf(r.id.split(':')[1]);
   const p=new T.Vector3(gate.SPAWN_X[k]+(r.id.startsWith('mirror:')?.325:-.325),r.face==='upper'?1.25:-2.45,20.95);
   endpoint=Math.max(endpoint,r.foot.distanceTo(frame.localToWorld(p)));
  }
 }
 if(t>=3.56&&t<=4.48){
  const hands=q.rows.slice(0,2).map((r,k)=>{
   gate.applyActor(T,cast,actors[k],r,t,frame.rotation.y,true);
   return cast.handWorld(actors[k],r.hand);
  });
  const gap=hands[0].distanceTo(hands[1]);smallest=Math.min(smallest,gap);largest=Math.max(largest,gap);count++;
 }
}
assert.equal(order.length,6);assert.equal(order.at(-1),'orig:chen');assert.ok(run.finish());
assert.ok(run.start());assert.equal(run.sample(1).count,12);assert.equal(run.sample(run.duration).count,12);
assert.ok(endpoint<1e-6);console.log({order,count,smallest,largest,endpoint});
assert.ok(smallest>.020&&largest<.044);
