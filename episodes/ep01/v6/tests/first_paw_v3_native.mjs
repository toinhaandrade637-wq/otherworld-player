/* Actual native default V3 first paw/cloth support, source GLB and protected
 * morphology from repository. No private assets or browser claim. */
import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';import {createRequire} from 'node:module';import {fileURLToPath,pathToFileURL} from 'node:url';
const require=createRequire(import.meta.url),here=path.dirname(fileURLToPath(import.meta.url)),base=path.resolve(process.env.EP01_ROOT||path.join(here,'..'));
const T=await import(pathToFileURL(path.join(base,'src/vendor/three.module.min.js')).href),{loadCat}=await import(pathToFileURL(path.join(base,'src/vendor/rigged-cat.js')).href),D=require(path.join(base,'src/story.js'));
globalThis.EP01PawContact=require(path.join(base,'src/paw-contact.js'));globalThis.self=globalThis;globalThis.location={search:''};
const assets=path.join(base,'assets/models'),manifest=JSON.parse(fs.readFileSync(path.join(assets,'cat-rigged-parts.json'),'utf8')),raw=Buffer.concat(manifest.parts.map(x=>fs.readFileSync(path.join(assets,x.file))));
function geometryOnly(b){const chunks=[];let i=12;while(i<b.length){const n=b.readUInt32LE(i),type=b.readUInt32LE(i+4);chunks.push({type,bytes:b.subarray(i+8,i+8+n)});i+=8+n;}
 const j=JSON.parse(chunks[0].bytes.toString('utf8').trim());delete j.materials;delete j.textures;delete j.images;delete j.samplers;for(const m of j.meshes)for(const p of m.primitives)delete p.material;
 let bytes=Buffer.from(JSON.stringify(j));const pad=(4-bytes.length%4)%4;if(pad)bytes=Buffer.concat([bytes,Buffer.alloc(pad,32)]);
 chunks[0].bytes=bytes;const total=12+chunks.reduce((n,c)=>n+8+c.bytes.length,0),out=Buffer.alloc(12);out.writeUInt32LE(0x46546c67,0);out.writeUInt32LE(2,4);out.writeUInt32LE(total,8);
 return Buffer.concat([out,...chunks.flatMap(c=>{const h=Buffer.alloc(8);h.writeUInt32LE(c.bytes.length,0);h.writeUInt32LE(c.type,4);return[h,c.bytes];})]);}
const glb=geometryOnly(raw);globalThis.fetch=async p=>{let name=String(p).split('/').at(-1);if(name==='cat-rigged-parts.json')return{ok:true,status:200,json:async()=>({bytes:glb.byteLength,parts:[{file:'geometry.glb',bytes:glb.byteLength}]})};let buf=name==='geometry.glb'?glb:fs.readFileSync(path.join(assets,name));return{ok:true,status:200,json:async()=>JSON.parse(buf.toString()),arrayBuffer:async()=>buf.buffer.slice(buf.byteOffset,buf.byteOffset+buf.byteLength)}};const C=(await loadCat()).build(T);let m;C.group.traverse(o=>{if(o.isSkinnedMesh)m=o});const A={C,m};assert(C.group.userData.shortcoatMorph?.protectedSkinUnchanged,'default V3 morphology not loaded');
const sides=['frontL','frontR','rearL','rearR'],P=new T.Vector3();
function setup(R){const m=R.m,g=m.geometry,ix=g.attributes.skinIndex,w=g.attributes.skinWeight,ixg=g.index;R.sets={};R.core={};
 for(const side of sides){const pre=side.slice(0,-1),tag=side.at(-1),names=[pre+'Foot'+tag,pre+'Toe'+tag],ids=new Set(m.skeleton.bones.map((b,i)=>names.includes(b.name)?i:-1).filter(i=>i>=0)),selected=new Uint8Array(ix.count),all=new Set();
 for(let i=0;i<ix.count;i++){let a=[ix.getX(i),ix.getY(i),ix.getZ(i),ix.getW(i)],b=[w.getX(i),w.getY(i),w.getZ(i),w.getW(i)];if(a.reduce((n,k,j)=>n+(ids.has(k)?b[j]:0),0)>.5)selected[i]=1;}
 for(let k=0;k<ixg.count;k+=3){let a=ixg.getX(k),b=ixg.getX(k+1),c=ixg.getX(k+2);if(selected[a]||selected[b]||selected[c]){all.add(a);all.add(b);all.add(c);}}
 R.sets[side]=[...all];R.core[side]=Array.from(selected.keys()).filter(i=>selected[i]);}}
setup(A);
function chipMesh(){const C=new T.Group(),m=new T.MeshBasicMaterial(),add=(g,x,y,z)=>{let o=new T.Mesh(g,m);o.position.set(x,y,z);C.add(o);};
 const profile=[[0,.00005],[.00460,.00005],[.0049,.00029],[.0049,.00158],[.00470,.00195],[.00418,.00195],[.00418,.00235],[0,.00235]].map(a=>new T.Vector2(...a));add(new T.LatheGeometry(profile,56),0,0,0);
 add(new T.CylinderGeometry(.00409,.00409,.0005,32),0,.00230,0);const r=.00468,wall=.00023,thick=.00018,ri=r-wall,b=thick*.5,bevel=Math.min(wall,thick)*.2,pr=[[ri,-b],[r-bevel,-b],[r,-b+bevel],[r,b-bevel],[r-bevel,b],[ri+bevel,b],[ri,b-bevel],[ri,-b]].map(a=>new T.Vector2(...a));add(new T.LatheGeometry(pr,48),0,.00220,0);add(new T.BoxGeometry(.0027,.0004,.0027),0,.0028,0);C.position.set(1.2,.006,1.68);C.updateMatrixWorld(true);return C;}
const chipA=chipMesh();
function clothMesh(pressed=true,tension=true){const g=new T.BufferGeometry(),P=[],idx=[],nx=24,nz=12,layer=(nx+1)*(nz+1);
for(let side=0;side<2;side++)for(let i=0;i<=nx;i++)for(let j=0;j<=nz;j++){const u=i/nx,v=j/nz,x=-3.865+.080*u,width=.050+.025*u*u,z=.35+(v-.5)*width,edge=Math.pow(Math.abs(v-.5)*2,3),y=D.floorHeight([x,z])+.0013+.0044*u+(.005+(.0002-.005)*pressed)*Math.sin(u*Math.PI/2)*edge+(tension?0:.0025)*Math.sin(Math.PI*u)*(1-edge)-side*.0009;P.push(x+3.825,y,z-.35);if(i&&j){let k=side*layer+i*(nz+1)+j;if(!side)idx.push(k,k-1,k-nz-2,k,k-nz-2,k-nz-1);else idx.push(k,k-nz-2,k-1,k,k-nz-1,k-nz-2);}}
for(let i=0;i<nx;i++)for(let j of [0,nz]){let a=i*(nz+1)+j,b=(i+1)*(nz+1)+j,c=a+layer,e=b+layer;idx.push(a,c,b,b,c,e);}for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){let a=i*(nz+1)+j,b=a+1,c=a+layer,e=b+layer;idx.push(a,b,c,b,e,c);}
g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setIndex(idx);const C=new T.Mesh(g,new T.MeshBasicMaterial());C.position.set(-3.825,0,.35);C.updateMatrixWorld(true);return C;}
let cloth=clothMesh();

function run(R,q,chip){R.C.group.position.set(q.cat.p[0],D.floorHeight(q.cat.p),q.cat.p[1]);R.C.group.rotation.y=q.cat.yaw;R.C.update(q,chip,D.floorHeight,cloth);R.C.group.updateMatrixWorld(true);R.m.skeleton.update();const o={};
for(const [id,indices] of Object.entries(R.sets)){let gap=Infinity,point=null;for(let i of indices){R.m.getVertexPosition(i,P).applyMatrix4(R.m.matrixWorld);let g=P.y-D.floorHeight([P.x,P.z]);if(g<gap){gap=g;point=P.toArray();}}o[id]={gap,point,count:indices.length};}
let full=Infinity,fullPoint=null;for(let i=0;i<R.m.geometry.attributes.position.count;i++){R.m.getVertexPosition(i,P).applyMatrix4(R.m.matrixWorld);let g=P.y-D.floorHeight([P.x,P.z]);if(g<full){full=g;fullPoint=P.toArray();}}
const ramp=q.cat.pressRise?globalThis.EP01PawContact.create(T,{group:R.C.group,toe:R.C.toe},cloth).measure([-3.825,.35],0):null;
let obstruction=null,patch=new T.Box3(),patchPoint=R.C.toe.getWorldPosition(new T.Vector3());if(q.cat.pressRise){for(let i of R.core.frontL){R.m.getVertexPosition(i,P).applyMatrix4(R.m.matrixWorld);if(P.distanceTo(patchPoint)<.07&&P.y<D.floorHeight([-3.79,.386])+.033)patch.expandByPoint(P)}for(let id of D.ids){let z=id==='lin'?[-3.825,.438]:id==='cheng'?[-3.547,.35]:D.at(id,71).p;let dx=Math.max(patch.min.x-z[0],0,z[0]-patch.max.x),dz=Math.max(patch.min.z-z[1],0,z[1]-patch.max.z);if(Math.hypot(dx,dz)<.012){obstruction=id;break;}}}
return{obstruction,patchBounds:q.cat.pressRise?[patch.min.toArray(),patch.max.toArray()]:null,paws:o,fullMinGap:full,fullPoint,ramp,walk:R.C.walkProof?.(),press:R.C.pressProof?.(),firstPress:R.C.firstPressProof?.(),disc:q.cat.thirdPressY!=null?R.C.contactDisc({chip,chipXZ:[1.2,1.68],paw:q.paw}):null};}
const cases=[]; const qFor=(amount,t)=>({t,paw:0,cat:{p:[-3.79,.386],yaw:-Math.PI/2,moving:false,pressRise:.0042},pressed:amount,tension:true,live:{pawPressAmount:amount}});
const thirdQ=(paw,t)=>({t,paw,cat:{p:[1.216,1.690],yaw:-Math.PI/2,moving:false,thirdPressY:.0173},live:{}});
const baseline=[0,.04,.66].map((p,i)=>run(A,thirdQ(p,1300+i),chipA));
let t=120;const Q=[];for(let k=0;k<=20;k++)Q.push(qFor(k/20,t+=.0175));for(let k=20;k>=0;k--)Q.push(qFor(k/20,t+=.0175));for(let k of [0,.75,.1,1,.45,.25,.9,0])Q.push(qFor(k,t+=.0175));
for(const q of Q){cloth=clothMesh(q.pressed,q.tension);let a=run(A,q,chipA);cases.push({q,actualCalibratedV3:a});console.error('pose',q.pressed,'contact',a.ramp?.contact,a.ramp?.discGap,'root',a.firstPress?.rootShift);}
const walking=[];for(let i=0;i<10;i++){const q={t:130+i*.075,paw:0,cat:{p:[-3.59+i*.010,.63],yaw:Math.PI/2,moving:true},live:{}};walking.push(run(A,q,chipA));}
const reentry=[];for(let amount of [0,.5,1]){let q=qFor(amount,135);cloth=clothMesh(amount,true);reentry.push(run(A,q,chipA));}
const after=[0,.04,.66].map((p,i)=>run(A,thirdQ(p,1400+i),chipA));
console.log(JSON.stringify({scope:'V3 current native actual reverse compression and random seeks, after first ordinary walk plus exact third contrast',morph:A.C.group.userData.shortcoatMorph,baseline,after,walking,reentry,cases},null,2));

assert(cases.every(({actualCalibratedV3:a})=>a.firstPress?.contact&&a.firstPress.penetrationArea<=1e-12&&a.firstPress.rootShift===0&&a.obstruction===null),'a rendered V3 compression contact failed');assert(reentry.every(a=>a.firstPress?.contact&&a.obstruction===null&&a.firstPress.rootShift===0));assert.deepEqual(baseline.map(a=>[a.disc.discGap,a.disc.clear,a.disc.contact]),after.map(a=>[a.disc.discGap,a.disc.clear,a.disc.contact]));assert(walking.every(a=>a.firstPress===null&&a.fullMinGap>=-.00035));console.error('PASS exact V3 forward/reverse/random compression, walk reentry and third unchanged');
