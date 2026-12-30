/* Default EP01 cat geometry must keep the imported V37 face and tail.
 * The older R22 sculpt remains available through explicit query flags. */
import fs from 'node:fs';
import assert from 'node:assert/strict';
import * as T from '../src/vendor/three.module.min.js';
import {loadCat} from '../src/vendor/rigged-cat-short-hair-v37-paper-candidate.js';

globalThis.window=globalThis.self=globalThis;
globalThis.location={search:'?catFace=natural'};
globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}});
const fallback=globalThis.fetch;
globalThis.fetch=async path=>String(path).startsWith('assets/models/')
  ?new Response(fs.readFileSync(new URL('../'+path,import.meta.url))):fallback(path);
await import('../src/tabby-life.js');
await import('../src/tabby-whiskers.js');
await import('../src/tabby-domestic.js');
const rig=(await loadCat()).build(T);
let skin;
rig.group.traverse(o=>{if(o.isSkinnedMesh)skin=o;});
const bodyNames=['spine2','spine_03','spine_08','clavicleL','clavicleR','frontUprL','frontUprR','frontLwrL','frontLwrR'];
const bodyRest=bodyNames.map(name=>({name,bone:rig.bones[name],p:rig.bones[name].position.clone(),q:rig.bones[name].quaternion.clone()}));
const position=skin.geometry.attributes.position;
const before=new Float32Array(position.count*3);
for(let i=0;i<position.count;i++) before.set([position.getX(i),position.getY(i),position.getZ(i)],i*3);
const coat=EP01TabbyDomestic.apply(T,{hooks:{catRig:rig}});
for(let i=0;i<position.count;i++) {
  assert.equal(position.getX(i),before[i*3],`default native vertex ${i} x`);
  assert.equal(position.getY(i),before[i*3+1],`default native vertex ${i} y`);
  assert.equal(position.getZ(i),before[i*3+2],`default native vertex ${i} z`);
}
const source=skin.geometry.getAttribute('furSource');
assert(source,'native face keeps furSource for the coat shader');
for(let i=0;i<position.count;i++) {
  assert.equal(source.getX(i),before[i*3],`native furSource ${i} x`);
  assert.equal(source.getY(i),before[i*3+1],`native furSource ${i} y`);
  assert.equal(source.getZ(i),before[i*3+2],`native furSource ${i} z`);
}
assert.equal(coat.faceProfile,'native');
assert.equal(coat.tailProfile,'native');
assert.equal(coat.materialProfile,'native-original');
assert.equal(coat.guardHairs,0);
rig.update({t:0,cat:{p:[0,0],yaw:0,moving:false,lookDown:0},players:{}},null,()=>0,null,null);
for(const {name,bone,p,q} of bodyRest){
  assert.ok(bone.position.distanceTo(p)<1e-7,`native idle translation ${name}`);
  assert.ok(bone.quaternion.angleTo(q)<1e-3,`native idle rotation ${name}`);
}
console.log(JSON.stringify({scope:'EP01 giant-scene native cat silhouette',vertices:position.count,
  faceProfile:coat.faceProfile,tailProfile:coat.tailProfile}));
