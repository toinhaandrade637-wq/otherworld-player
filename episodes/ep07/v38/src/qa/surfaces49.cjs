// Run from episodes/ep07/v38. Exercises actual materials, authored geometry
// and the transfer assembly in Node. Rendering is checked separately in WebGL.
'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
global.window=global;
for(const file of ['three.min','materials','ship','hero','darkbox','central_transfer'])
 vm.runInThisContext(fs.readFileSync('src/'+file+'.js','utf8'),{filename:file+'.js'});
const T=THREE,P=EP07PBR,ctx={THREE:T,mats:createMats(),helpers:sceneHelpers};
const maps=ctx.mats,stats={};
for(const k of ['steel','brass','iron','paint','wood']){
 const m=maps[k],rm=m.roughnessMap.image.data,n=m.normalMap.image.data;
 assert.equal(m.map.colorSpace,T.SRGBColorSpace);
 assert.equal(m.roughnessMap.colorSpace,T.NoColorSpace);
 assert.equal(m.normalMap.colorSpace,T.NoColorSpace);
 assert.equal(m.map,P.make(k).map);
 assert.notEqual(m.normalMap,m.map);
 assert.equal(m.metalnessMap,k==='wood'?null:m.roughnessMap);
 const sums=[0,0];let conductive=0,oxide=0,roughMetal=0,roughOxide=0;
 for(let i=0;i<n.length;i+=4){
  const l=Math.hypot(n[i]/127.5-1,n[i+1]/127.5-1,n[i+2]/127.5-1);
  assert.ok(Math.abs(l-1)<.015);
  sums[0]+=rm[i+1];sums[1]+=rm[i+2];
  if(rm[i+2]>230){conductive++;roughMetal+=rm[i+1]}
  if(rm[i+2]<50){oxide++;roughOxide+=rm[i+1]}
 }
 const [roughness,metalness]=sums.map(s=>s/(255*rm.length/4));
 stats[k]={roughness,metalness:k==='wood'?0:metalness};
 if(k==='wood'||k==='paint')assert.ok(roughness>.60);
 else{
  assert.ok(metalness>.8&&metalness<1);
  assert.ok(conductive>0&&oxide>0&&roughOxide/oxide>roughMetal/conductive);
 }
}
assert.notEqual(maps.steel.map,maps.brass.map);
assert.ok(stats.paint.metalness<.005);
assert.ok(stats.steel.roughness<stats.iron.roughness);
assert.ok(P.stats().estimatedBytesWithMips<=14*1024*1024);
function geometrySignature(group){
 const h=createHash('sha256');
 group.updateWorldMatrix(true,true);
 group.traverse(o=>{
  h.update(o.uuid+'|'+o.visible+'|'+o.parent?.uuid+'|'+o.matrixWorld.elements.join(','));
  if(!o.isMesh)return;
  for(const a of [o.geometry.attributes.position,o.geometry.attributes.normal,o.geometry.index,o.instanceMatrix])
   if(a)h.update(Buffer.from(a.array.buffer,a.array.byteOffset,a.array.byteLength));
 });
 return h.digest('hex');
}
function materialSet(group){
 const result=new Set();
 group.traverse(o=>{if(o.isMesh)for(const m of [].concat(o.material))result.add(m)});
 return result;
}
const ship=buildShip(ctx);upgradeShipProps(ctx,ship);
const before=geometrySignature(ship.group);
applyMaterialPass(ship.group);
assert.equal(before,geometrySignature(ship.group));
const finishes=materialSet(ship.group);
for(const key of ['EP07Marine49-hull','EP07Marine49-wall','EP07Marine49-deck','EP07MarineFender49']){
 const m=[...finishes].find(q=>q.customProgramCacheKey()===key);
 assert.ok(m,key);const fast=new T.MeshLambertMaterial();
 assert.equal(P.configureFast(fast,m),true);
 assert.equal(fast.onBeforeCompile,m.onBeforeCompile);
}
const rooms=[];
for(const side of [1,-1]){
 const room=buildDarkBox(ctx),g=room.group;
 g.position.set(-2.4,side===1?1.25:-2.45,5.9);
 g.rotation.y=Math.PI;g.scale.y=side;ship.group.add(g);rooms.push(room);
 const signature=geometrySignature(g);applyMaterialPass(g);applyMaterialPass(g);
 assert.equal(signature,geometrySignature(g));
 const {lid,bolt,lamp}=room.parts.interlock61;
 for(const [state,closed,alarm] of [[{docked:true},false,false],[{docked:true,locked:true},true,true],[{docked:false},true,false]]){
  room.update(state);
  assert.equal(lid.userData.closed,closed);
  assert.equal(bolt.userData.engaged,alarm);
  assert.equal(lamp.material.emissiveIntensity>0,alarm);
  assert.equal(lamp.material.map,null);
 }
 room.update({});
 const kinds=[...materialSet(g)].map(m=>m.customProgramCacheKey());
 assert.equal(kinds.filter(k=>k==='EP07TurnedWalnut49').length,2);
 assert.ok(kinds.includes('EP07Keyway49')&&kinds.includes('EP07Worktop49'));
 for(const i of [0,1]){
  const grip=g.getObjectByName('physical_grip_knob_'+i);
  assert.equal(grip.material.metalness,0);
  assert.ok(Math.abs(grip.geometry.attributes.uv.getX(0)-grip.geometry.attributes.uv.getX(grip.geometry.attributes.uv.count-grip.geometry.parameters.points.length))<.00001);
 }
}
const tr=EP07CentralTransfer.build(ctx,ship,rooms);
const initial=geometrySignature(tr.group);
const changes=P.finishTransfer(tr.group);
assert.ok(changes>=6,changes);
assert.equal(P.finishTransfer(tr.group),0);
assert.equal(initial,geometrySignature(tr.group));
assert.equal(tr.outputLeaves.length,4);
assert.equal(new Set(tr.outputLeaves.map(({f})=>f.material)).size,1);
for(const {f} of tr.outputLeaves)assert.ok(!f.material.transparent&&f.material.userData.ep07PBR==='rubber');
const round=new T.Mesh(new T.CylinderGeometry(.02,.02,.4,16),maps.steel.clone());
applyMaterialPass(round);applyMaterialPass(round);
const uv=round.geometry.attributes.uv;
assert.ok(Math.abs(uv.getX(16)-2*Math.PI*.02)<1e-6);
assert.ok(Math.abs(uv.getY(0)-.4)<1e-6);
assert.equal(round.material.customProgramCacheKey(),maps.steel.customProgramCacheKey());
console.log('PASS EP07 material channels, stable geometry and anchors, 2 desks, 4 equivalent privacy flaps.',{stats,changes,cache:P.stats()});
