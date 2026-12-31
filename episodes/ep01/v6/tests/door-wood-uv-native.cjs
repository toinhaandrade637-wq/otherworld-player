/* Exact authored native door and timber aliases, actual licensed oak
 * images and Grade2 material pass, native V4/pull geometry and dual-scale
 * route/sweep guard. No WebGL or visual acceptance. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict'),C=require('@napi-rs/canvas');
const ep=path.resolve(process.env.EP01_ROOT||path.join(__dirname,'..')),T=require(path.join(ep,'src/three.min.js')),L=require(path.join(ep,'src/layout.js')),src=fs.readFileSync(path.join(ep,'src/world.js'),'utf8'),main=fs.readFileSync(process.env.EP01_MAIN_JS||path.join(ep,'src/main.js'),'utf8'),moduleFile=path.resolve(process.env.EP01_DOOR_PULL_JS||path.join(ep,'src/door-recessed-pulls.js')),entry=L.ENTRY;
global.window=global;global.location={search:''};global.document={createElement:()=>C.createCanvas(1,1)};
const hash=x=>crypto.createHash('sha256').update(x).digest('hex'),cut=(s,a,b)=>{let i=s.indexOf(a),j=s.indexOf(b,i);assert(i>=0&&j>i,a);return s.slice(i,j);};
const helpers=cut(src,'    function tclone(','    /* ---------- AI 三维模型')+cut(src,'    function roundSlab(','    /* ================= 程序化贴图');
const wood=cut(src,'    const archWood=','    const bronze='),slats=cut(src,'    for(let i=0;i<48;i++){const m=archWood.clone();','    // A physically cut door aperture');
const section=cut(src,'      // Full-size true double door:','      // Segmented bamboo height-marker');
const selector=cut(main,'  const doorUVFlags=','  const finishQuery='),toggle=(query,world)=>new Function('T','world','doorQuery','window',selector+'\nreturn doorWoodUV;')(T,world,new URLSearchParams(query),global);
function arrhash(a){return hash(Buffer.from(a.buffer,a.byteOffset,a.byteLength));}
function mapState(t){return !t?null:{uuid:t.uuid,source:t.source.uuid,repeat:t.repeat.toArray(),offset:t.offset.toArray(),rotation:t.rotation,wrapS:t.wrapS,wrapT:t.wrapT,colorSpace:t.colorSpace,version:t.version,width:t.image.width,height:t.image.height};}
function sampleMaterial(m){return{uuid:m.uuid,name:m.name,color:m.color?.toArray(),roughness:m.roughness,metalness:m.metalness,envMapIntensity:m.envMapIntensity,normalScale:m.normalScale?.toArray(),map:mapState(m.map),normal:mapState(m.normalMap),rough:mapState(m.roughnessMap),shader:m.onBeforeCompile?.toString(),cache:m.customProgramCacheKey?.()};}
function snapshot(root,leafSet){root.updateMatrixWorld(true);const objects=[],leaves=[];
 root.traverse(o=>{if(!o.isMesh)return;const g=o.geometry,attrs=Object.fromEntries(Object.entries(g.attributes).filter(([k])=>k!=='uv'||!leafSet.has(o)).map(([k,a])=>[k,arrhash(a.array)]));objects.push({uuid:o.uuid,name:o.name,matrix:o.matrixWorld.elements.slice(),visible:o.visible,castShadow:o.castShadow,receiveShadow:o.receiveShadow,attrs,index:g.index?arrhash(g.index.array):null,material:(Array.isArray(o.material)?o.material:[o.material]).map(sampleMaterial)});
 if(leafSet.has(o))leaves.push({uuid:o.uuid,uv:arrhash(g.attributes.uv.array)});});
 return {other:hash(JSON.stringify(objects)),leaves,meshCount:objects.length};
}
function textureMatrix(t){return t.matrixAutoUpdate?new T.Matrix3().setUvTransform(t.offset.x,t.offset.y,t.repeat.x,t.repeat.y,t.rotation,t.center.x,t.center.y):t.matrix.clone();}
function tileFor(o){const m=textureMatrix(o.material.map),e=m.elements,g=o.geometry;g.computeBoundingBox();return g.boundingBox.getSize(new T.Vector3()).y*o.getWorldScale(new T.Vector3()).y/Math.hypot(e[3],e[4]);}
function metric(o,tile){
 const tx=textureMatrix(o.material.map);
 const g=o.geometry,p=g.attributes.position,U=g.attributes.uv,N=g.attributes.normal,idx=g.index?.array||Array.from({length:p.count},(_,i)=>i),areas=[],front=[],back=[];
 for(let j=0;j<idx.length;j+=3){const ids=Array.from(idx.slice(j,j+3)),a=ids.map(i=>o.localToWorld(new T.Vector3().fromBufferAttribute(p,i))),uv=ids.map(i=>new T.Vector2().fromBufferAttribute(U,i).applyMatrix3(tx).multiplyScalar(tile)),n=ids.map(i=>new T.Vector3().fromBufferAttribute(N,i))[0],e=a[1].clone().sub(a[0]),f=a[2].clone().sub(a[0]),cross=e.clone().cross(f),area=cross.length()/2;
  if(area<1e-12)continue;const x=e.length(),fx=e.dot(f)/x,fy=cross.length()/x,jx=uv[1].clone().sub(uv[0]).divideScalar(x),jy=uv[2].clone().sub(uv[0]).addScaledVector(jx,-fx).divideScalar(fy),det=jx.cross(jy),trace=jx.lengthSq()+jy.lengthSq(),hi=Math.sqrt(Math.max(0,(trace+Math.sqrt(Math.max(0,trace*trace-4*det*det)))/2)),lo=Math.abs(det)/hi;
  areas.push({n:n.toArray(),lo,hi,ratio:hi/lo,area});
 }
 const pz=g.boundingBox?.max.z??Math.max(...Array.from({length:p.count},(_,i)=>p.getZ(i)));
 for(let i=0;i<p.count;i++){const z=p.getZ(i),nz=N.getZ(i);if(Math.abs(z-pz)<1e-6&&nz>.9)front.push([p.getX(i),p.getY(i),U.getX(i),U.getY(i)]);if(Math.abs(z+pz)<1e-6&&nz<-.9)back.push([p.getX(i),p.getY(i),U.getX(i),U.getY(i)]);}
 const range=(a,i)=>[Math.min(...a.map(x=>x[i])),Math.max(...a.map(x=>x[i]))];
 return {faceTriangles:areas.length,lo:Math.min(...areas.map(r=>r.lo)),hi:Math.max(...areas.map(r=>r.hi)),ratio:Math.max(...areas.map(r=>r.ratio)),frontFace:{u:range(front,2),v:range(front,3),ratio:Math.max(...areas.filter(r=>r.n[2]>.9).map(r=>r.ratio))},backFace:{u:range(back,2),v:range(back,3),ratio:Math.max(...areas.filter(r=>r.n[2]<-.9).map(r=>r.ratio))}};
}
(async()=>{
 const TX=new Proxy({}, {get:(o,k)=>o[k]||(o[k]=new T.DataTexture(new Uint8Array([127,127,127,255]),1,1))}),assets={};
 for(const [prefix,name] of Object.entries({oak:'oak_wood_planks',floor:'board'}))for(const [k,suffix] of Object.entries({Color:'diff',Normal:'nor_gl',Rough:'rough'})){
  const f=path.join(ep,'assets/pbr-v6/'+name+'_'+suffix+'.jpg'),im=await C.loadImage(f),t=new T.Texture(im);t.colorSpace=k==='Color'?T.SRGBColorSpace:T.NoColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;TX['v6'+prefix+k]=t;assets['v6'+prefix+k]={sha:hash(fs.readFileSync(f)),dimensions:[im.width,im.height]};
 }
 const root=new T.Group(),hooks={};new Function('T','L','root','hooks','TX','entry',`const PI=Math.PI; ${helpers}\n${wood}\n${slats}\n${section}`)(T,L,root,hooks,TX,entry);
 const world={root,hooks},hook=hooks.entryDoor;assert(hook);root.updateMatrixWorld(true);
 const leaves=hook.leaves.map(p=>p.getObjectByName('eastDoorLeafWood')),leafSet=new Set(leaves),alias=root.getObjectByName('entryWoodSlat');assert(alias.material.map===leaves[0].material.map&&alias.material.normalMap===leaves[0].material.normalMap&&alias.material.roughnessMap===leaves[0].material.roughnessMap);
 require(path.join(ep,'src/visual-grade.js'));EP01VisualGrade.apply(T,world,new T.Scene(),{capabilities:{getMaxAnisotropy:()=>16}},{textures:TX});
 require(path.join(ep,'src/door-emblem-v4.js'));require(moduleFile);
 const profile=EP01DoorEmblemV4.apply(T,world,{clearancePulls:false});assert(profile.ok);
 const plainDefault=snapshot(root,leafSet),plainUV=leaves.map(o=>o.geometry.attributes.uv.array.slice()),h=leaves[0].geometry.parameters.height,tile=tileFor(leaves[0]),plainBefore=leaves.map(o=>metric(o,tile));
 for(const q of ['?doorWoodUV=legacy','?doorWoodUV=METRIC','?doorWoodUV=metric&doorWoodUV=metric','?doorWoodUV=metric&doorWoodUV=legacy']){assert.equal(toggle(q,world),null);assert.deepEqual(snapshot(root,leafSet),plainDefault);}
 const plainFit=toggle('',world),plainAfter=leaves.map(o=>metric(o,tile));assert(plainFit.ok);assert.equal(snapshot(root,leafSet).other,plainDefault.other);assert(plainAfter.every(r=>r.lo>.9999&&r.hi<1.0001));assert(plainBefore.every(r=>r.frontFace.ratio>2.6));const defaultPlain=snapshot(root,leafSet);assert(toggle('?doorWoodUV=metric',world).ok);assert.deepEqual(snapshot(root,leafSet),defaultPlain);
 // Restore exact old source UV before native default pull builder replaces leaf geometry.
 for(let i=0;i<2;i++){leaves[i].geometry.attributes.uv.array.set(plainUV[i]);leaves[i].geometry.attributes.uv.needsUpdate=true;}
 const pulls=EP01DoorRecessedPull.apply(T,world);assert(profile.ok&&pulls.ok);
 assert.equal(hook.getDegrees(),0);assert.equal(hook.group.userData.entryMetrics.clearWidth,1.50);assert.equal(hook.group.userData.entryMetrics.clearHeight,2.26);assert.equal(profile.motifMeshes.length,2);
 const baseline=snapshot(root,leafSet),before=leaves.map(o=>metric(o,tile)),materialBefore=leaves.map(o=>sampleMaterial(o.material)),aliases=leaves.map(o=>[o.material.map===TX.v6oakColor,o.material.normalMap===TX.v6oakNormal,o.material.roughnessMap===TX.v6oakRough]);
 for(const q of ['?doorWoodUV=legacy','?doorWoodUV=metric&doorWoodUV=other']){assert.equal(toggle(q,world),null);assert.deepEqual(snapshot(root,leafSet),baseline);}
 const fit=toggle('',world),after=leaves.map(o=>metric(o,tile)),candidate=snapshot(root,leafSet);
 assert(fit.ok&&candidate.other===baseline.other&&candidate.meshCount===baseline.meshCount);assert(toggle('?doorWoodUV=metric',world).ok);assert.deepEqual(snapshot(root,leafSet),candidate);assert(candidate.leaves.every((r,i)=>r.uv!==baseline.leaves[i].uv));assert.deepEqual(leaves.map(o=>sampleMaterial(o.material)),materialBefore);assert(leaves.every(o=>o.material.map.source===TX.v6oakColor.source&&o.material.normalMap.source===TX.v6oakNormal.source&&o.material.roughnessMap.source===TX.v6oakRough.source));assert.deepEqual(leaves.map(o=>[o.material.map===TX.v6oakColor,o.material.normalMap===TX.v6oakNormal,o.material.roughnessMap===TX.v6oakRough]),aliases);
 assert(before.every(r=>r.frontFace.ratio>2.6));assert(after.every(r=>r.lo>.9999&&r.hi<1.0001&&Math.abs(r.frontFace.v[0])<1e-6&&Math.abs(r.frontFace.v[1]-1)<1e-6));
 const bounds=leaves.map(o=>{const b=o.geometry.boundingBox;return[pivotX(o)+b.min.x,pivotX(o)+b.max.x];}).sort((a,b)=>a[0]-b[0]);function pivotX(o){return o.parent.position.x+o.position.x;}
 const physicalGap=bounds[1][0]-bounds[0][1];assert(physicalGap>0&&physicalGap<.02);
 const cropCentres=leaves.map(o=>new T.Vector2(.5,.5).applyMatrix3(textureMatrix(o.material.map)).toArray());
 assert.deepEqual(cropCentres,fit.leaves.map(r=>r.authoredCropCentre));assert.notDeepEqual(cropCentres[0],cropCentres[1]);assert.equal(fit.leaves[0].textureRotation,Math.PI/2);assert.equal(fit.leaves[1].textureRotation,Math.PI/2);
 assert(Math.abs(fit.tileMetres-tile)<1e-8);
 for(const [i,o] of leaves.entries()){const g=o.geometry,normal=g.attributes.normal,U=g.attributes.uv;for(let j=0;j<U.count;j++)if(Math.abs(normal.getZ(j))>.9){assert(Math.abs(U.getY(j)-(.5+g.attributes.position.getY(j)/h))<1e-7);}}

 const records={assets,plain:{before:plainBefore,after:plainAfter,report:plainFit},recess:{before,after,report:fit,physicalGap,cropCentres,materialBefore,aliases,meshCount:candidate.meshCount,otherHash:candidate.other,baselineUV:baseline.leaves,candidateUV:candidate.leaves},closedDefault:hook.getDegrees()};
 require(path.join(ep,'src/physical-space.js'));const Occ=EP01PhysicalSpace.SceneOccupancy;
 const {EntryDoor}=require(path.join(ep,'src/entry-door.js'));let rescans=0;const occ=new Occ(T,world),door=new EntryDoor(T,hook,entry,()=>{rescans++;occ.rescan();});
 const witness=[];
 for(const mode of ['human','micro']){
  const r=mode==='human'?.19:.012,height=mode==='human'?1.55:.027;
  for(const [i,pivot] of hook.leaves.entries()){const leaf=pivot.getObjectByName('eastDoorLeafWood'),point=[leaf.position.x,mode==='human'?.6:.021,0];hook.setDegrees(45);const p=pivot.localToWorld(new T.Vector3(...point)).toArray().filter((_,j)=>j!==1);occ.rescan();assert(!occ.test(p,r,mode));for(const a of [0,92]){hook.setDegrees(a);occ.rescan();assert(occ.test(p,r,mode));}
   hook.setDegrees(0);occ.rescan();let obs={active:true,mode,p,radius:r,height};assert(!door.change(true,obs));assert.equal(hook.getDegrees(),0);assert(door.change(true,{active:false}));assert.equal(hook.getDegrees(),92);assert(!door.change(false,obs));assert.equal(hook.getDegrees(),92);assert(door.change(false,{active:false}));assert.equal(hook.getDegrees(),0);witness.push({mode,leaf:i,blockedMidSweep:true,openCloseGuard:true});
  }
  const p=[6.55,3.60],obs={active:true,mode,p,radius:r,height};assert(occ.test(p,r,mode));assert(door.change(true,obs));assert(occ.test(p,r,mode));assert(door.change(false,obs));witness.push({mode,safeOpenClose:true});
 }
 assert.deepEqual(snapshot(root,leafSet),candidate,'door movement returns exact original closed pose and unchanged geometry/UV/material');
 console.log(JSON.stringify({scope:'exact authored native door timber and adjacent actual alias, licensed oak/floor texture images, Grade2, V4 and native recessed pull; UV-only fit and native dual-scale guard, no WebGL or appearance claim',worldSHA:hash(src),moduleSHA:hash(fs.readFileSync(moduleFile)),...records,doorRoute:witness,rescans},null,2));
})().catch(e=>{console.error(e);process.exitCode=1;});
