/* Offline EP01 prop audit. Run with Node and @napi-rs/canvas available.
 * Actual Three geometry, cast and event samples. No GPU or cat assertions. */
'use strict';
const assert=require('node:assert/strict'),{createCanvas,Path2D}=require('@napi-rs/canvas');
const T=require('../src/three.min.js'),D=require('../src/story.js'),L=require('../src/layout.js');
Object.assign(global,{window:global,THREE:T,Path2D,location:{search:''},document:{createElement:()=>createCanvas(1,1)}});
require('../../../ep07/v38/src/characters.js');
global.EP01PropConstruction=require('../src/prop-construction.js');
require('../src/prop-finishes.js');
require('../src/second-view.js');
require('../src/stage-view.js');
const people=new T.Group(),cast=EP07Characters.create(T),root=new T.Group();
root.add(people);
for(const id of D.ids){
 const a=cast.make(id,people);a.scale.setScalar(.030/cast.profile(id).height);
 a.userData.characterId=id;
}
const {w,d,h}=L.GREEN_MAT,mat=new T.MeshStandardMaterial();
const greenMat=new T.Mesh(new T.BoxGeometry(w,h,d),Array(6).fill(mat));
const light=new Float32Array(greenMat.geometry.attributes.position.count*3).fill(.72);
greenMat.geometry.setAttribute('ep01LightVis',new T.BufferAttribute(light,3));
const world={root,hooks:{people,cast,greenMat}};
const v=EP01StageView.create(T,L,D,world,{v6hessianNormal:null,v6hessianRough:null,under_sofa_tiger:null});
const info=EP01PropConstruction.apply(T,world,v,D);
assert.equal(info.finish.shutters,6);
const get=name=>v.stage.getObjectByName(name);
const sample=time=>{v.render(D.sample(time));world.root.updateMatrixWorld(true);};
const covers=[];
v.stage.traverse(o=>{if(o.name==='palm_sliding_shield')covers.push(o)});
const stroke=t=>{
 sample(t);const offsets=covers.map((c,i)=>(c.position.x-v.palmRings[i].position.x)*1000);
 return {t,key:v.key.visible,green:v.palmRings.filter(x=>x.material.color.getHexString()==='45c680').length,first:Math.min(...offsets),last:Math.max(...offsets)};
};
const rows=[1754.95,1755.2,1755.6,1771,1799,1800,1754.95].map(stroke);
assert.deepEqual(rows.map(r=>r.green),[0,0,0,0,5,6,0]);
assert.deepEqual(rows.map(r=>r.key),[false,false,true,true,true,true,false]);
for(const row of rows){
 assert.ok(Math.abs(row.first-row.last)<.000001);
 assert.ok(Math.abs(row.first-(row.t<1755?0:row.t===1755.2?4:8))<.001);
}
sample(1780);
const tip=v.key.localToWorld(new T.Vector3(.0095,.001,0)),seat=new T.Vector3(D.anchors.lock[0],h+.003,D.anchors.lock[1]);
assert.ok(tip.distanceTo(seat)<1e-8);
const size=o=>new T.Box3().setFromObject(o,true).getSize(new T.Vector3()).multiplyScalar(1000).toArray();
const chips=v.chipGroups.map(size);
for(const [x,y,z] of chips)assert.ok(Math.abs(x-9.8)<.001&&Math.abs(z-9.8)<.001&&y>2.5&&y<3.2);
const vis=get('rubber_pad_with_recesses').geometry.attributes.ep01LightVis.array;
assert.ok(vis.every(n=>Math.abs(n-.72)<.000001));
let maxRadius=0;
for(const part of v.roll.children){
 part.updateMatrix();
 const p=part.geometry.attributes.position;
 for(let i=0;i<p.count;i++){
  const a=new T.Vector3().fromBufferAttribute(p,i).applyMatrix4(part.matrix);
  maxRadius=Math.max(maxRadius,Math.hypot(a.x,a.y));
  assert.ok(Math.abs(a.z)<=.0210001);
 }
}
assert.ok(maxRadius<=.0030001);
const sheet=get('chengxi_rolled_aluminium_starter');
const profile=[73,76,78,76,73].map(t=>{
 sample(t);const p=sheet.geometry.attributes.position;let lo=Infinity,hi=-Infinity;
 for(let i=0;i<p.count;i++){lo=Math.min(p.getY(i),lo);hi=Math.max(p.getY(i),hi);}
 return (hi-lo)*1000;
});
assert.ok(profile[0]<profile[1]&&profile[1]<profile[2]&&profile[1]===profile[3]&&profile[0]===profile[4]);
for(const g of [v.key,v.roll,...v.chipGroups,sheet]){
 g.traverse(o=>{if(o.geometry)for(const a of Object.values(o.geometry.attributes))assert.ok(a.array.every(Number.isFinite),o.name)});
}
console.log(JSON.stringify({scope:'native geometry, stage transforms and timeline only',finish:info.finish,rows,chipsMm:chips,tipErrorMm:tip.distanceTo(seat)*1000,maxRadiusMm:maxRadius*1000,starterProfileMm:profile},null,2));
