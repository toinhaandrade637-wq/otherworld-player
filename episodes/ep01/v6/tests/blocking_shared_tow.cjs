/* Offline native stage check. Only the texture canvas is stubbed. The cast,
 * IK, axle, belt geometry and director samples are the production objects. */
'use strict';
const assert = require('node:assert/strict');
const T = require('../src/three.min.js');
const D = require('../src/story.js'), L = require('../src/layout.js');
const space = require('../src/space.js');
// Sweep both passing lanes every 10 ms, including the active 42 x 6 mm
// barrel, 14 mm pocket and the other four people. Positions are in metres.
let axleClearance=Infinity,actorSpacing=Infinity;
for(let k=0;k<=2300;k++){
  const t=1608+k*.01, sp=D.propSpool(t), yaw=D.spoolKinematicsAt(t).yaw;
  const c=Math.cos(yaw),s=Math.sin(yaw),pocket=D.directorCargoAt(t).p;
  for(const id of ['lin','ji']){
    const p=D.at(id,t).p,dx=p[0]-sp[0],dz=p[1]-sp[1];
    const gap=Math.hypot(Math.max(0,Math.abs(dx*c-dz*s)-.003),
                         Math.max(0,Math.abs(dx*s+dz*c)-.021));
    axleClearance=Math.min(axleClearance,gap-.012);
    assert(space.legal(p));
    assert(Math.hypot(p[0]-pocket[0],p[1]-pocket[1])>.012+Math.SQRT2*.007);
    for(const other of D.ids)if(other!==id){
      const q=D.at(other,t).p;
      actorSpacing=Math.min(actorSpacing,Math.hypot(p[0]-q[0],p[1]-q[1]));
    }
  }
}
assert(axleClearance>0 && actorSpacing>=.026);
for(const trip of D.groupAudit)assert(trip.minClearance>=.026);
const context = new Proxy({
  createImageData: (w,h) => ({data:new Uint8ClampedArray(w*h*4)}),
  measureText: () => ({width:10}),
  createLinearGradient: () => ({addColorStop(){}}),
  createRadialGradient: () => ({addColorStop(){}})
}, {get:(obj,key) => obj[key] || (()=>{})});
Object.assign(global, {window:global, THREE:T, EP01Story:D, EP01Layout:L,
  location:{search:''}, document:{createElement:()=>({getContext:()=>context})}});
require('../../../ep07/v38/src/characters.js');
global.EP01ActorRealism=require('../src/actor-realism.js');
global.EP01DirectorEvidence=require('../src/director-evidence.js');
for(const mod of ['director-wrapper','pencil-sketch',
  'shoulder-contact','director-assist-belt','second-view','third-view','stage-view']){
  require('../src/'+mod+'.js');
}
const cast=EP07Characters.create(T),root=new T.Group(),people=new T.Group();
root.add(people);
for(const id of D.ids){
  const actor=cast.make(id,people);
  actor.userData.characterId=id;
  actor.scale.setScalar(.030/cast.profile(id).height);
}
const world={root,hooks:{people,cast}};
const textures=new Proxy({}, {get:(o,k)=>o[k] ||= new T.Texture({width:512,height:512})});
const view=EP01StageView.create(T,L,D,world,textures);
view.thirdView.bind(view,world);
const ends=['firstAxleFoldedTowLoop','directorAxleLiftOppositeEnd'].map(name=>view.stage.getObjectByName(name));
const ids=['aye','chen'],point=(p,i)=>new T.Vector3().fromBufferAttribute(p,i);
let samples=0,maxGap=0;
function frame(t){
  const q=D.sample(t);
  const targets=ids.map(id=>q.players[id].target?.slice());
  view.render(q);
  root.updateMatrixWorld(true);
  assert.deepEqual(ids.map(id=>q.players[id].target?.slice()),targets);
  const hands=ids.map(id=>cast.handWorld(view.actors[id],'R'));
  if(t>=1611.7&&t<=1626){
    for(const [i,end] of ends.entries()){
      assert(end.visible);
      const p=end.geometry.attributes.position;
      assert(p.array.every(Number.isFinite));
      // Centre of the raised face on the last cross-section of the hem.
      const tip=point(p,p.count/2-3);
      const gap=tip.distanceTo(hands[i]);
      assert(gap<1e-6,ids[i]+' lost contact at '+t);
      maxGap=Math.max(maxGap,gap);
      const expected=view.spool.localToWorld(new T.Vector3(0,.0045,i?.0205:-.0205));
      assert(point(p,2).distanceTo(expected)<1e-6,'loose ferrule at '+t);
      for(let j=0;j<p.count;j++)assert(p.getY(j)>=.006,'strap under rug at '+t);
    }
    samples++;
  }
  return hands;
}
const replay=frame(1613);
for(const start of [1611.7,1613.8,1615.9]){
  const ready=frame(start),pull=frame(start+.9),rest=frame(start+1.9);
  for(let i=0;i<2;i++){
    assert(ready[i].x-pull[i].x>.0025);
    assert(rest[i].distanceTo(ready[i])<.0001);
  }
}
for(let t=1612;t<=1626;t+=.25)frame(t);
for(const t of [1626,1631]){
  const a=frame(t-.001),b=frame(t);
  for(let i=0;i<2;i++)assert(a[i].distanceTo(b[i])<.0003,'handoff pop at '+t);
}
assert(!ends[1].visible);
frame(1607.9);
assert(ends.every(end=>!end.visible));
const again=frame(1613);
for(let i=0;i<2;i++)assert(again[i].distanceTo(replay[i])<1e-7);
console.log({samples,maxEndpointGapMm:maxGap*1000,strokes:3,handoffs:[1626,1631],
             axleClearanceMm:axleClearance*1000,actorSpacingMm:actorSpacing*1000});
