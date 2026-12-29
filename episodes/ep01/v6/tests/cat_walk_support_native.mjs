/* Offline actual native GLTF gait test, using repository's authorized
 * public CC0 model bytes. Geometry/skin/animation remain original;
 * only unused texture/material JSON references are removed so the
 * actual GLTFLoader runs in Node without DOM image decoding.
 */
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {fileURLToPath,pathToFileURL} from 'node:url';
const require=createRequire(import.meta.url),here=path.dirname(fileURLToPath(import.meta.url)),base=path.resolve(process.env.EP01_ROOT||path.join(here,'..'));
const T=await import(pathToFileURL(process.env.THREE_MODULE||path.join(base,'src/vendor/three.module.min.js')).href);
const {loadCat}=await import(pathToFileURL(process.env.RIG_MODULE||path.join(base,'src/vendor/rigged-cat.js')).href);
const D=require(path.join(base,'src/story.js'));globalThis.EP01PawContact=require(path.join(base,'src/paw-contact.js'));
globalThis.self=globalThis;globalThis.location={search:'?catShape=original'};
const assets=path.join(base,'assets/models'),manifest=JSON.parse(fs.readFileSync(path.join(assets,'cat-rigged-parts.json'),'utf8')),raw=Buffer.concat(manifest.parts.map(x=>fs.readFileSync(path.join(assets,x.file))));
function geometryOnly(b){const chunks=[];let i=12;while(i<b.length){const n=b.readUInt32LE(i),type=b.readUInt32LE(i+4);chunks.push({type,bytes:b.subarray(i+8,i+8+n)});i+=8+n;}
 const j=JSON.parse(chunks[0].bytes.toString('utf8').trim());delete j.materials;delete j.textures;delete j.images;delete j.samplers;for(const m of j.meshes)for(const p of m.primitives)delete p.material;
 let bytes=Buffer.from(JSON.stringify(j));const pad=(4-bytes.length%4)%4;if(pad)bytes=Buffer.concat([bytes,Buffer.alloc(pad,32)]);
 chunks[0].bytes=bytes;const total=12+chunks.reduce((n,c)=>n+8+c.bytes.length,0),out=Buffer.alloc(12);out.writeUInt32LE(0x46546c67,0);out.writeUInt32LE(2,4);out.writeUInt32LE(total,8);
 return Buffer.concat([out,...chunks.flatMap(c=>{const h=Buffer.alloc(8);h.writeUInt32LE(c.bytes.length,0);h.writeUInt32LE(c.type,4);return[h,c.bytes];})]);}
const glb=geometryOnly(raw);
globalThis.fetch=async url=>({ok:true,status:200,json:async()=>({bytes:glb.byteLength,parts:[{file:'geometry.glb',bytes:glb.byteLength}]}),arrayBuffer:async()=>glb.buffer.slice(glb.byteOffset,glb.byteOffset+glb.byteLength)});
const A=(await loadCat()).build(T),B=(await loadCat()).build(T);A.setWalkSupportEnabled(false);
const P=new T.Vector3(),sides=['frontL','frontR','rearL','rearR'];
function make(C){
 let m;C.group.traverse(o=>{if(o.isSkinnedMesh)m=o});const g=m.geometry,ix=g.attributes.skinIndex,w=g.attributes.skinWeight,ixg=g.index;let sets={};
 for(const side of sides){
  const pre=side.slice(0,-1),tag=side.at(-1),names=[pre+'Foot'+tag,pre+'Toe'+tag],ids=new Set(m.skeleton.bones.map((b,i)=>names.includes(b.name)?i:-1).filter(i=>i>=0)),selected=new Uint8Array(ix.count),all=new Set();
  for(let i=0;i<ix.count;i++){let a=[ix.getX(i),ix.getY(i),ix.getZ(i),ix.getW(i)],b=[w.getX(i),w.getY(i),w.getZ(i),w.getW(i)];if(a.reduce((n,k,j)=>n+(ids.has(k)?b[j]:0),0)>.5)selected[i]=1;}
  for(let k=0,n=ixg?ixg.count:ix.count;k+2<n;k+=3){let a=ixg?ixg.getX(k):k,b=ixg?ixg.getX(k+1):k+1,c=ixg?ixg.getX(k+2):k+2;if(selected[a]||selected[b]||selected[c]){all.add(a);all.add(b);all.add(c);}}
  sets[side]={indices:[...all],toe:C.bones[names[1]]};
 }return{C,m,sets};
}
const aa=make(A),bb=make(B);
function run(R,q){R.C.group.position.set(q.cat.p[0],D.floorHeight(q.cat.p),q.cat.p[1]);R.C.group.rotation.y=q.cat.yaw;R.C.update(q,null,D.floorHeight);R.C.group.updateMatrixWorld(true);R.m.skeleton.update();const o={};
 for(const [id,{indices,toe}] of Object.entries(R.sets)){let gap=Infinity,min=Infinity,point=null;for(let i of indices){R.m.getVertexPosition(i,P);P.applyMatrix4(R.m.matrixWorld);let g=P.y-D.floorHeight([P.x,P.z]);if(g<gap){gap=g;point=P.toArray();}min=Math.min(min,P.y);}o[id]={gap,min,point,toe:toe.getWorldPosition(new T.Vector3()).toArray()};}
 return o;
}

const rows=[];let swingVertexDelta=0,swingVerticesCompared=0,rootXYZDelta=0;
function add(q){const before=run(aa,q),after=run(bb,q),proof=B.walkProof?.(),rawMin=Math.min(...Object.values(before).map(p=>p.gap));
 rootXYZDelta=Math.max(rootXYZDelta,B.group.position.distanceTo(new T.Vector3(q.cat.p[0],D.floorHeight(q.cat.p),q.cat.p[1])));
 for(let side of sides)if(before[side].gap>.0007&&before[side].gap-rawMin>.0022){for(let i of aa.sets[side].indices){const a=aa.m.getVertexPosition(i,new T.Vector3()).applyMatrix4(aa.m.matrixWorld),b=bb.m.getVertexPosition(i,new T.Vector3()).applyMatrix4(bb.m.matrixWorld);swingVertexDelta=Math.max(swingVertexDelta,a.distanceTo(b));swingVerticesCompared++;}}
 rows.push({t:q.t,cat:q.cat,before,after,proof});}
for(let i=0;i<=115;i++){let t=i/100;add({t,paw:0,cat:{p:[-3.52,.66],yaw:0,moving:true}});}
for(const range of [[35,88],[403,480],[495,536]])for(let t=range[0];t<range[1];t+=.373){const cat=D.catAt(t);if(cat.moving)add({t,paw:0,cat});}
for(const p of [[3.61,1.55],[3.64,1.55],[-3.52,2.87],[-3.52,2.90],[-3.52,-2.06]]){
 for(let i=0;i<12;i++){let t=i*.05+409;add({t,paw:0,cat:{p,yaw:i%2?0:Math.PI/2,moving:true,reverse:i%3===0}});}
}
const cases=[];for(const q of [{t:409,paw:0,cat:{p:[-3.52,.66],yaw:Math.PI/2,moving:true}},{t:82,paw:0,cat:{p:[-3.55,1.1],yaw:-Math.PI/2,moving:true}},{t:409.2,paw:0,cat:{p:[-3.52,.66],yaw:Math.PI/2,moving:true,reverse:true}},{t:.12,paw:0,cat:{p:[-3.52,.66],yaw:0,moving:true}},{t:.36,paw:0,cat:{p:[-3.52,.66],yaw:0,moving:true}},{t:.94,paw:0,cat:{p:[-3.52,.66],yaw:0,moving:true}}]){
 const before=run(aa,q),after=run(bb,q);let fullMin=Infinity,index=-1,point=null;
 for(let i=0;i<bb.m.geometry.attributes.position.count;i++){bb.m.getVertexPosition(i,P);P.applyMatrix4(bb.m.matrixWorld);const gap=P.y-D.floorHeight([P.x,P.z]);if(gap<fullMin){fullMin=gap;index=i;point=P.toArray();}}
 cases.push({q,before,after,fullModelMinGap:fullMin,index,point,proof:B.walkProof?.()||null});
}
// The actual stage third chip's public geometry dimensions; same true
// shapes (lathe/cylinder/ring/box) and projected shared module. The
// portal proof on real mesh is separate. Test old/new rig transitions.
function chipMesh(){
 const C=new T.Group(),m=new T.MeshBasicMaterial(),add=(g,x,y,z)=>{let o=new T.Mesh(g,m);o.position.set(x,y,z);C.add(o);};
 const profile=[[0,.00005],[.00460,.00005],[.0049,.00029],[.0049,.00158],[.00470,.00195],[.00418,.00195],[.00418,.00235],[0,.00235]].map(a=>new T.Vector2(...a));add(new T.LatheGeometry(profile,56),0,0,0);
 add(new T.CylinderGeometry(.00409,.00409,.0005,32),0,.00230,0);
 const r=.00468,wall=.00023,thick=.00018,ri=r-wall,b=thick*.5,bevel=Math.min(wall,thick)*.2,pr=[[ri,-b],[r-bevel,-b],[r,-b+bevel],[r,b-bevel],[r-bevel,b],[ri+bevel,b],[ri,b-bevel],[ri,-b]].map(a=>new T.Vector2(...a));add(new T.LatheGeometry(pr,48),0,.00220,0);
 add(new T.BoxGeometry(.0027,.0004,.0027),0,.0028,0);C.position.set(1.2,.006,1.68);C.updateMatrixWorld(true);return C;
}
const chipA=chipMesh(),chipB=chipMesh();
function idle(C,m,q,chip){C.group.position.set(q.cat.p[0],D.floorHeight(q.cat.p),q.cat.p[1]);C.group.rotation.y=q.cat.yaw;C.update(q,chip,D.floorHeight);C.group.updateMatrixWorld(true);m.skeleton.update();}
const idleChecks=[];
for(const q of [{t:118,paw:0,cat:{p:[-3.79,.386],yaw:-Math.PI/2,moving:false,pressRise:.0042}},{t:536,paw:0,cat:{p:[1.216,1.690],yaw:0,moving:false,thirdPressY:.0173},props:{chips:[[0,0],[0,0],[1.2,1.68]]}},{t:1405,paw:.12,cat:{p:[1.216,1.690],yaw:0,moving:false,thirdPressY:.0173},props:{chips:[[0,0],[0,0],[1.2,1.68]]},live:{}},{t:1613,paw:1,cat:{p:[1.216,1.690],yaw:0,moving:false,thirdPressY:.0173},props:{chips:[[0,0],[0,0],[1.2,1.68]]}}]){
 idle(A,aa.m,q,chipA);idle(B,bb.m,q,chipB);let max=0,bone=0;for(let i=0;i<aa.m.skeleton.boneMatrices.length;i++)bone=Math.max(bone,Math.abs(aa.m.skeleton.boneMatrices[i]-bb.m.skeleton.boneMatrices[i]));
 for(let side of sides){for(let i of aa.sets[side].indices){const x=aa.m.getVertexPosition(i,new T.Vector3()).applyMatrix4(aa.m.matrixWorld),y=bb.m.getVertexPosition(i,new T.Vector3()).applyMatrix4(bb.m.matrixWorld);max=Math.max(max,x.distanceTo(y));}}
 idleChecks.push({t:q.t,paw:q.paw,maxPawVertexDelta:max,maxBoneMatrixDelta:bone,baseline:A.pressProof(),candidate:B.pressProof(),exactA:q.cat.thirdPressY!=null?A.contactDisc({chip:chipA,chipXZ:[1.2,1.68],paw:q.paw}):null,exactB:q.cat.thirdPressY!=null?B.contactDisc({chip:chipB,chipXZ:[1.2,1.68],paw:q.paw}):null});
}
const all=rows.map(q=>{const raw=Math.min(...Object.values(q.before).map(p=>p.gap)),fixed=Math.min(...Object.values(q.after).map(p=>p.gap));return{t:q.t,raw,fixed,cat:q.cat};});
let maxUnchangedSwingDelta=0,maxHorizontalShift=0,maxRootDelta=0,maxSettle=0,minPlanted=Infinity;
for(const q of rows){const rawMin=Math.min(...Object.values(q.before).map(p=>p.gap));for(const id of sides){let a=q.before[id],b=q.after[id];if(a.gap>.0007&&a.gap-rawMin>.0022)maxUnchangedSwingDelta=Math.max(maxUnchangedSwingDelta,Math.abs(a.gap-b.gap));let c=q.proof?.changes?.[id];if(c){maxHorizontalShift=Math.max(maxHorizontalShift,Math.hypot(a.toe[0]-b.toe[0],a.toe[2]-b.toe[2]));maxSettle=Math.max(maxSettle,Math.abs(c.settle));}}maxRootDelta=Math.max(maxRootDelta,Math.abs((q.proof?.rootY??D.floorHeight(q.cat.p))-D.floorHeight(q.cat.p)));minPlanted=Math.min(minPlanted,q.proof?.planted?.length??0);}
const proof={scope:'actual native GLTF paw skin; fixed cycles plus director route and rug transitions; exact idle comparison; no browser',samples:rows.length,sets:Object.fromEntries(Object.entries(aa.sets).map(([k,v])=>[k,v.indices.length])),rawWorst:Math.min(...all.map(q=>q.raw)),fixedWorst:Math.min(...all.map(q=>q.fixed)),rawAllAir:all.filter(q=>q.raw>.0007).length,fixedAllAir:all.filter(q=>q.fixed>.0007).length,fixedHighestSupport:Math.max(...all.map(q=>q.fixed)),maxUnchangedSwingDelta,maxUnchangedSwingVertexDelta:swingVertexDelta,swingVerticesCompared,maxHorizontalShift,maxRootDelta,maxRootXYZDelta:rootXYZDelta,maxSettle,minPlanted,failed:all.filter(q=>q.fixed<-.00035||q.fixed>.0007),cases,idleChecks};
console.log(JSON.stringify(proof,null,2));
if(process.env.ASSERT_WALK==='1'&&(proof.failed.length||proof.maxRootDelta>1e-9||proof.maxUnchangedSwingDelta>1e-8||proof.maxUnchangedSwingVertexDelta>1e-8||proof.maxRootXYZDelta>1e-9||proof.idleChecks.some(q=>q.maxPawVertexDelta>.00005)))process.exitCode=1;
