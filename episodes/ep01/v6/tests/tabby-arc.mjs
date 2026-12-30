/* V37 lifted foreleg regression. Report rotations in the cat's frame
 * so a turn of the whole animal never counts as a wrist flip. */
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import * as T from '../src/vendor/three.module.min.js';
import {loadCat} from '../src/vendor/rigged-cat-short-hair-v37-paper-candidate.js';

globalThis.window=globalThis.self=globalThis;
globalThis.location={search:''};
globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}});
const realFetch=globalThis.fetch;
globalThis.fetch=async p=>String(p).startsWith('assets/models/')
  ? new Response(fs.readFileSync(new URL('../'+p,import.meta.url))) : realFetch(p);
const require=createRequire(import.meta.url);
const story=require('../src/story.js');
globalThis.EP01PawContact=require('../src/paw-contact.js');
await import('../src/residence.js');
for(const k of ['whiskers','life','guard','domestic']) await import('../src/tabby-'+k+'.js');
const rig=(await loadCat()).build(T);
let skin;
rig.group.traverse(m=>{if(m.isSkinnedMesh)skin=m});
const description=EP01TabbyDomestic.apply(T,{hooks:{catRig:rig}});
const groom=rig.group.getObjectByName('A29 | skinned guard coat');
assert.equal(groom.geometry.userData.fibreCount,description.guardHairs);
const {skinWeight,skinIndex}=groom.geometry.attributes;
assert.equal(groom.userData.nonSolidDecal,true);
for(let i=0;i<skinWeight.count;i++){
  let sum=0;
  for(let j=0;j<4;j++){
    sum+=skinWeight.array[i*4+j];
    assert.ok(skinIndex.array[i*4+j]<55);
  }
  assert.ok(Math.abs(sum-1)<1e-5);
}
const disc=new T.Mesh(new T.CylinderGeometry(.0049,.0049,.00255,56));
disc.position.set(1.2,.007275,1.68);disc.updateMatrixWorld(true);
const b=rig.bones;
const localPosition=bone=>rig.group.worldToLocal(bone.getWorldPosition(new T.Vector3()));
const localRotation=bone=>rig.group.getWorldQuaternion(new T.Quaternion()).invert()
  .multiply(bone.getWorldQuaternion(new T.Quaternion())).normalize();
const deg=x=>180*x/Math.PI;
let lengths;
function frame(t){
  const q=t< -11?EP01Residence.opening(story,t+21):story.sample(t);
  rig.group.position.set(q.cat.p[0],story.floorHeight(q.cat.p),q.cat.p[1]);
  rig.group.rotation.y=q.cat.yaw;
  rig.update(q,disc,story.floorHeight);
  rig.group.updateMatrixWorld(true);skin.skeleton.update();
  const [shoulder,elbow,wrist]=[b.frontUprL,b.frontLwrL,b.frontHorselinkL].map(localPosition);
  const current=[elbow.distanceTo(shoulder),wrist.distanceTo(elbow)];
  lengths??=current;
  assert.ok(current.every((v,i)=>Math.abs(v-lengths[i])<1e-6),'long bone changed length');
  const pose=[b.frontUprL,b.frontLwrL,b.frontHorselinkL,b.frontFootL].map(localRotation);
  const gaze=skin.material.userData.gaze.value.toArray();
  assert.ok(gaze.every(Number.isFinite));
  return {pose,gaze,foot:localPosition(b.frontToeL)};
}
function trace(label,from,to,steps){
  let wrist=0,step=0,travel=0,prior,first;
  for(let i=0;i<=steps;i++){
    const r=frame(from+(to-from)*i/steps);
    first??=r;
    wrist=Math.max(wrist,deg(r.pose[3].angleTo(first.pose[3])));
    if(prior){
      step=Math.max(step,...r.pose.map((x,n)=>deg(x.angleTo(prior.pose[n]))));
      travel=Math.max(travel,r.foot.distanceTo(prior.foot));
    }
    prior=r;
  }
  const reset=frame(from);
  const drift=reset.foot.distanceTo(first.foot);
  assert.deepEqual(reset.gaze,first.gaze);
  console.log(JSON.stringify({label,samples:steps+1,wrist,step,travel,drift}));
  assert.ok(wrist<85 && step<26,'joint reversal');
  assert.ok(drift<1e-6,'replay drift');
}
trace('opening',-12.9,-11.001,64);
trace('release',1610.85,1613,64);
