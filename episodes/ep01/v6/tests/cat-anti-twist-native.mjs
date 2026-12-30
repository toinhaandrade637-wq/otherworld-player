/* Regression guard for the giant-scene cat. Static frames must keep the
 * authored idle pose. Contact and locomotion are the only branches allowed
 * to alter limb bones. This is a native rig check, without a browser. */
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import * as T from '../src/vendor/three.module.min.js';
import {loadCat} from '../src/vendor/rigged-cat-short-hair-v37-paper-candidate.js';
const require=createRequire(import.meta.url);
const base=new URL('../',import.meta.url);
globalThis.window=globalThis.self=globalThis;
globalThis.location={search:''};
globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}});
const fallback=globalThis.fetch;
globalThis.fetch=async path=>String(path).startsWith('assets/models/')
  ?new Response(fs.readFileSync(new URL(String(path),base))):fallback(path);
const story=require('../src/story.js');
globalThis.EP01PawContact=require('../src/paw-contact.js');
const rig=(await loadCat()).build(T);
rig.previewNativeClip('idle',0);
const native=Object.fromEntries(Object.entries(rig.bones).map(([name,bone])=>[name,bone.quaternion.clone()]));
const angle=(a,b)=>2*Math.acos(Math.min(1,Math.abs(a.dot(b))));
const sample=t=>{
  const q=story.sample(t);
  rig.group.position.set(q.cat.p[0],story.floorHeight(q.cat.p),q.cat.p[1]);
  rig.group.rotation.y=q.cat.yaw;
  rig.update(q,null,story.floorHeight,null,null);
  rig.group.updateMatrixWorld(true);
  const drift=Object.fromEntries(Object.entries(rig.bones).map(([name,bone])=>[name,angle(native[name],bone.quaternion)]));
  return {q,max:Math.max(...Object.values(drift)),drift};
};
const idle=sample(0);
assert.ok(idle.max<.01,`static idle pose drifted ${(idle.max*180/Math.PI).toFixed(2)} degrees`);
const still=sample(480.12);
assert.ok(still.max<.01,`still paper frame drifted ${(still.max*180/Math.PI).toFixed(2)} degrees`);
console.log(JSON.stringify({scope:'EP01 giant-scene anti-twist native regression',idleMaxDegrees:idle.max*180/Math.PI,stillMaxDegrees:still.max*180/Math.PI,checkedBones:Object.keys(native).length}));
