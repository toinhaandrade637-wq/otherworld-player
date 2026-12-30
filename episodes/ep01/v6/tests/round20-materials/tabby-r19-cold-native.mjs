/* Node 22+. Actual V37 skin and solver against the same representative
 * contact fixtures as first_paw_v3_native.mjs. A geometry regression only.
 * Use tabby_domestic_browser.py for shader and actual stage integration. */
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import crypto from 'node:crypto';
const ep=path.resolve(process.env.EP01_NATIVE_ROOT||'episodes/ep01/v6');
const T=await import(pathToFileURL(path.join(ep,'src/vendor/three.module.min.js')));
const {loadCat}=await import(pathToFileURL(path.join(ep,'src/vendor/rigged-cat-short-hair-v37-paper-candidate.js')));

const require=createRequire(import.meta.url);
const story=require(path.join(ep,'src/story.js'));
globalThis.EP01PawContact=require(path.join(ep,'src/paw-contact.js'));
globalThis.window=globalThis;
globalThis.self=globalThis;
globalThis.location={search:process.env.EP01_NATIVE_QUERY||''};
// Node has no image decoder. Preserve material handles without rendering.
globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}});
const fallback=globalThis.fetch;
globalThis.fetch=async path=>String(path).startsWith('assets/models/')
  ? new Response(fs.readFileSync(ep+'/'+path)) : fallback(path);
const rig=(await loadCat()).build(T);
await import(pathToFileURL(path.join(ep,'src/residence.js')));
await import(pathToFileURL(path.join(ep,'src/tabby-life.js')));
await import(pathToFileURL(path.join(ep,'src/tabby-whiskers.js')));
await import(pathToFileURL(path.resolve(process.argv[2]||path.join(ep,'src'),'tabby-guard.js')));
await import(pathToFileURL(path.resolve(process.argv[2]||path.join(ep,'src'),'tabby-domestic.js')));
let skin;
rig.group.traverse(o=>{if(o.isSkinnedMesh)skin=o;});

function chipFixture() {
  const group=new T.Group(), material=new T.MeshBasicMaterial();
  function add(geo,y=0){
    const part=new T.Mesh(geo,material);part.position.y=y;group.add(part);
  }
  const body=[[0,.00005],[.00460,.00005],[.0049,.00029],[.0049,.00158],[.00470,.00195],
    [.00418,.00195],[.00418,.00235],[0,.00235]].map(a=>new T.Vector2(...a));
  add(new T.LatheGeometry(body,56));
  add(new T.CylinderGeometry(.00409,.00409,.0005,32),.00230);
  const r=.00468,ri=r-.00023,b=.00009,s=.000036;
  const rim=[[ri,-b],[r-s,-b],[r,-b+s],[r,b-s],[r-s,b],[ri+s,b],[ri,b-s],[ri,-b]]
    .map(a=>new T.Vector2(...a));
  add(new T.LatheGeometry(rim,48),.00220);
  add(new T.BoxGeometry(.0027,.0004,.0027),.0028);
  group.position.set(1.2,.006,1.68);
  group.updateMatrixWorld(true);
  return group;
}

function clothFixture(){
  const g=new T.BufferGeometry(), p=[], idx=[];
  // Upper skin of the compressed, tensioned ramp in metres.
  for(let i=0;i<=24;i++) for(let j=0;j<=12;j++){
    const u=i/24,v=j/12,x=-3.865+.080*u,z=.35+(v-.5)*(.050+.025*u*u);
    const edge=Math.abs(v-.5)**3*8;
    const y=story.floorHeight([x,z])+.0013+.0044*u+.0002*Math.sin(u*Math.PI/2)*edge;
    p.push(x+3.825,y,z-.35);
    if(i&&j){const k=i*13+j;idx.push(k,k-1,k-14,k,k-14,k-13);}
  }
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(idx);
  const mesh=new T.Mesh(g,new T.MeshBasicMaterial());
  mesh.position.set(-3.825,0,.35);mesh.updateMatrixWorld(true);
  return mesh;
}

const chip=chipFixture(), cloth=clothFixture();
function frame(time,paw){
  const q=story.sample(time);
  if(paw!==undefined){q.cat={p:q.cat.p,yaw:0,moving:false,lookDown:1};q.paw=paw;}
  rig.group.position.set(q.cat.p[0],story.floorHeight(q.cat.p),q.cat.p[1]);
  rig.group.rotation.y=q.cat.yaw;
  rig.update(q,chip,story.floorHeight,cloth);
  rig.group.updateMatrixWorld(true);skin.skeleton.update();
  const local=b=>rig.group.worldToLocal(b.getWorldPosition(new T.Vector3())).toArray();
  const m=q.cat.thirdPressY==null?null:rig.contactDisc({chip,paw:q.paw,chipXZ:q.props.chips[2]});
  return {time,paw:q.paw,toe:local(rig.toe),head:local(rig.bones.head),
    first:rig.firstPressProof()?.contact,firstGap:rig.firstPressProof()?.actualGap,
    third:m?.contact,thirdGap:m?.discGap};
}

const before=[frame(118),frame(1400)];
frame(0);
const original=skin.material,g=skin.geometry;
const coat=EP01TabbyDomestic.apply(T,{hooks:{catRig:rig}});
const hash=a=>crypto.createHash('sha256').update(a).digest('hex'),arr=a=>hash(Buffer.from(a.buffer,a.byteOffset,a.byteLength));
const shader=m=>{const q={vertexShader:T.ShaderLib.physical.vertexShader,fragmentShader:T.ShaderLib.physical.fragmentShader,uniforms:{}};m.onBeforeCompile(q);return {vertex:hash(q.vertexShader),fragment:hash(q.fragmentShader),key:m.customProgramCacheKey(),darkCall:q.fragmentShader.includes('diffuseColor.rgb=tabbyDark('),uniforms:Object.keys(q.uniforms)}};
const children=[];rig.group.traverse(o=>{if(o.isMesh&&o!==skin&&o.name.startsWith('A29 '))children.push({name:o.name,attrs:Object.fromEntries(Object.entries(o.geometry.attributes).map(([k,a])=>[k,arr(a.array)])),index:o.geometry.index&&arr(o.geometry.index.array),shader:o.name.includes('guard coat')||o.name.includes('closed UV')?shader(o.material):null});});
const proof={mapSame:skin.material.map===original.map,normalSame:skin.material.normalMap===original.normalMap,geometrySame:skin.geometry===g,skinAttrs:Object.fromEntries(Object.entries(g.attributes).map(([k,a])=>[k,arr(a.array)])),index:arr(g.index.array),materialScalars:[skin.material.roughness,skin.material.envMapIntensity,skin.material.sheen,skin.material.specularIntensity],shader:shader(skin.material),children};
assert(proof.mapSame&&proof.normalSame&&proof.geometrySame);
assert(coat.originalNormals&&coat.originalUV&&coat.whiskers===32&&coat.seamTriangles>0);
frame(0);
const baseline=Array.from(skin.skeleton.boneMatrices);
const cold=[0,.3,.7,1,.7,0].map(p=>frame(0,p));
frame(0);
const maxDrift=Math.max(...baseline.map((x,i)=>Math.abs(x-skin.skeleton.boneMatrices[i])));
const after=[118,1400,1406,1612,1613,1400,118].map(t=>frame(t));
const liveCold=[];
for(const t of [0,2.5,8.12,9.26,9.93,9.26,0]){const q=EP01Residence.opening(story,t);rig.group.position.set(q.cat.p[0],story.floorHeight(q.cat.p),q.cat.p[1]);rig.group.rotation.y=q.cat.yaw;rig.update(q,chip,story.floorHeight,cloth);rig.group.updateMatrixWorld(true);skin.skeleton.update();liveCold.push({t,matrices:Array.from(skin.skeleton.boneMatrices),toe:rig.toe.getWorldPosition(new T.Vector3()).toArray(),head:rig.bones.head.getWorldPosition(new T.Vector3()).toArray()});}
console.log(JSON.stringify({coat,proof,maxDrift,cold,before,after,liveCold},null,2));
assert(maxDrift<1e-5);
assert(cold[2].toe[1]>.08&&cold[2].toe[0]<-.12);
assert.deepEqual(cold[2],cold[4]);
assert(before[0].first&&before[1].third);
for(const row of after) {
  if(row.time===118)assert(row.first&&Math.abs(row.firstGap-before[0].firstGap)<1e-6);
  if(row.time===1400)assert(row.third&&Math.abs(row.thirdGap-before[1].thirdGap)<1e-6);
  if(row.time===1612)assert(!row.third&&row.thirdGap>.002);
}
