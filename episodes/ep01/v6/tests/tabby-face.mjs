/* Check the actual V37 face in skull coordinates. Unit of the survey is mm before the rig scale. */
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import * as T from '../src/vendor/three.module.min.js';
import {loadCat} from '../src/vendor/rigged-cat-short-hair-v37-paper-candidate.js';

globalThis.window=globalThis.self=globalThis;
globalThis.location={search:'?catFace=sculpt&catTail=sculpt&catPose=director'};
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
EP01TabbyDomestic.apply(T,{hooks:{catRig:rig}});
const {position:p,furSource:source,normal:n}=skin.geometry.attributes;
assert.equal(p.count,source.count);
const warp=EP01TabbyLife.skull,eps=.01;
const rawGaze=EP01TabbyLife.gazeMidpoint('natural');
const sculptGaze=EP01TabbyLife.gazeMidpoint('sculpt');
assert.ok(Math.abs(rawGaze[0]+.0193)<1e-8,'natural gaze midpoint drifted');
assert.ok(Math.abs(sculptGaze[0]+.007)<.0015,'sculpt gaze did not follow the mapped face');
assert.ok(Math.abs(sculptGaze[1]-.5062)<.0015,'sculpt gaze y does not follow the mapped face');
let samples=0,lowest=Infinity,widest=-Infinity;
const v=new T.Vector3(),m=new T.Matrix3();
for(let i=0;i<p.count;i++){
 const x=source.getX(i)*1000,y=source.getY(i)*1000,z=source.getZ(i)*1000;
 if(y<=300||z<=230){
   assert.deepEqual([p.getX(i),p.getY(i),p.getZ(i)],[source.getX(i),source.getY(i),source.getZ(i)]);
   continue;
 }
 const q=warp(x,y,z);
 assert.ok(v.fromBufferAttribute(p,i).multiplyScalar(1000).distanceTo(new T.Vector3(...q))<.0001);
 assert.ok(Math.abs(v.fromBufferAttribute(n,i).length()-1)<.001);
 const [dx,dy,dz]=[warp(x+eps,y,z),warp(x,y+eps,z),warp(x,y,z+eps)]
   .map(f=>f.map((a,k)=>(a-q[k])/eps));
 const det=m.set(...dx,...dy,...dz).determinant();
 assert.ok(det>.12&&det<2.0,'local fold or excessive stretch at vertex '+i);
 lowest=Math.min(lowest,det);widest=Math.max(widest,det);samples++;
}
assert.ok(samples>5000);
const landmarks=[[-49.2,509.5,473],[10.6,509.25,473],[-8,466,514],[0,433,522]];
const [left,right,nose,chin]=landmarks.map(a=>warp(...a));
const offset=a=>Math.abs(a[0]-(left[0]+right[0])/2)*rig.scale;
assert.ok(offset(nose)<.75&&offset(chin)<.75);
assert.ok(nose[2]-chin[2]>6&&nose[1]>chin[1]);
assert.ok(Math.abs(left[1]-right[1])<.7);
const rimL=warp(-100,450,470),rimR=warp(100,450,470);
assert.ok(Math.abs((rimL[0]+rimR[0])-2*(-7))<6,'outer cheek rim remains visibly off-center');
assert.ok(Math.abs(rimL[2]-rimR[2])<3.2,'outer cheek depth remains visibly sunken on one side');
const disc=new T.Mesh(new T.CylinderGeometry(.0049,.0049,.00255,56));
disc.position.set(1.2,.007275,1.68);disc.updateMatrixWorld(true);
const bone=rig.bones.head;
const bind=skin.skeleton.boneInverses[skin.skeleton.bones.indexOf(bone)].clone().multiply(skin.bindMatrix);
const points=[];
for(let i=0;i<p.count;i++)if(source.getY(i)>.424&&source.getY(i)<.541&&source.getZ(i)>.462)points.push(i);
assert.ok(points.length>100);
let residual=0;
const actual=new T.Vector3(),expected=new T.Vector3();
const times=[...Array.from({length:41},(_,i)=>-21+9.99*i/40),0,3.37,480,480.7,481,1400,1610,1613,-17];
for(const t of times){
 const q=t< -11?EP01Residence.opening(story,t+21):story.sample(t);
 rig.group.position.set(q.cat.p[0],story.floorHeight(q.cat.p),q.cat.p[1]);
 rig.group.rotation.y=q.cat.yaw;
 rig.update(q,disc,story.floorHeight);
 rig.group.updateMatrixWorld(true);skin.skeleton.update();
 const transform=bone.matrixWorld.clone().multiply(bind);
 for(const i of points){
   skin.getVertexPosition(i,actual).applyMatrix4(skin.matrixWorld);
   expected.fromBufferAttribute(p,i).applyMatrix4(transform);
   residual=Math.max(residual,actual.distanceTo(expected)*1000);
 }
}
assert.ok(residual<.10,'face slipped relative to skull in mm: '+residual);
console.log(JSON.stringify({samples,lowest,widest,noseOffsetMm:offset(nose),chinOffsetMm:offset(chin),
  skullVertices:points.length,poseCount:times.length,maxDriftMm:residual}));
