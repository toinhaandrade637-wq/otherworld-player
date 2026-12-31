import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';import assert from 'node:assert/strict';import {createRequire} from 'node:module';import {pathToFileURL} from 'node:url';
const require=createRequire(import.meta.url),base=path.resolve(process.env.SCENE_ROOT||'episodes/ep01/v6'),T=require(path.join(base,'src/three.min.js')),Vendor=await import(pathToFileURL(path.join(base,'src/vendor/three.module.min.js')).href);
globalThis.THREE=T;globalThis.window=globalThis;globalThis.self=globalThis;globalThis.ProgressEvent=class ProgressEvent{constructor(type,p={}){this.type=type;Object.assign(this,p);}};
const sha=b=>crypto.createHash('sha256').update(b).digest('hex'),images=[];let closed=0;
function jpegSize(b){for(let i=2;i+9<b.length;){if(b[i]!==255){i++;continue;}let kind=b[i+1];i+=2;if(kind===0xd8||kind===0xd9)continue;if([0xc0,0xc1,0xc2,0xc3].includes(kind))return [b.readUInt16BE(i+5),b.readUInt16BE(i+3)];let n=b.readUInt16BE(i);if(n<2)break;i+=n;}return [0,0];}
globalThis.createImageBitmap=async(blob,opts)=>{let b=Buffer.from(await blob.arrayBuffer()),[width,height]=jpegSize(b);const r={sha256:sha(b),bytes:b.length,width,height,options:opts};images.push(r);return {width,height,__encodedSha256:r.sha256,close(){closed++;}};};
const manifest=JSON.parse(fs.readFileSync(path.join(base,'assets/models/grab3d-cat-light.parts.json'),'utf8')),raw=Buffer.concat(manifest.parts.map(x=>{const b=fs.readFileSync(path.join(base,'assets/models',x.file));assert.equal(sha(b),x.sha256);return b}));assert.equal(sha(raw),manifest.sha256);
const {GLTFLoader}=await import(pathToFileURL(path.join(base,'src/vendor/loaders/GLTFLoader.js')).href),{rewrapStaticR46}=await import(pathToFileURL(path.join(base,'src/vendor/rewrap-static-r46.js')).href);
const parsed=await new GLTFLoader().parseAsync(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength),'assets/models/'),old=parsed.scene.children[0];
let disposed=[];const foreignResources=[old.geometry,old.material,...new Set(Object.values(old.material).filter(x=>x?.isTexture))];for(const r of foreignResources)r.addEventListener('dispose',()=>disposed.push(r.uuid));
const before=foreignResources.map(r=>({id:r.id,version:r.version,sourceVersion:r.source?.version}));
const owned=rewrapStaticR46(T,parsed),now=owned.children[0];
const after=foreignResources.map(r=>({id:r.id,version:r.version,sourceVersion:r.source?.version}));assert.deepEqual(after,before);assert.equal(disposed.length,0);assert.equal(closed,0);assert.equal(parsed.scene.parent,null);assert.equal(owned.parent,null);
const ignored=new Set(['id','uuid','version','_listeners','source','needsUpdate','isTexture','isMaterial','isMeshStandardMaterial','isMeshBasicMaterial']);
function canonical(v){
 if(v===null||v===undefined||typeof v==='string'||typeof v==='boolean'||typeof v==='number')return v;
 if(typeof v==='function')return v.toString();
 if(v?.isTexture)return {texture:props(v),source:{dataReady:v.source.dataReady,imageSha:v.image.__encodedSha256,width:v.image.width,height:v.image.height}};
 if(v?.isColor||v?.isVector2||v?.isVector3||v?.isVector4||v?.isMatrix3||v?.isMatrix4||v?.isQuaternion)return v.toArray();
 if(Array.isArray(v))return v.map(canonical);
 if(ArrayBuffer.isView(v))return {type:v.constructor.name,bytes:sha(Buffer.from(v.buffer,v.byteOffset,v.byteLength))};
 if(Object.getPrototypeOf(v)===Object.prototype)return Object.fromEntries(Object.entries(v).sort(([a],[b])=>a.localeCompare(b)).map(([k,x])=>[k,canonical(x)]));
 throw Error('Uncompared render property object: '+v?.constructor?.name);
}
function props(o){return Object.fromEntries(Object.keys(o).filter(k=>!ignored.has(k)).sort().map(k=>[k,canonical(o[k])]));}
const materialProperties=props(old.material);assert.deepEqual(props(now.material),materialProperties);
assert(old.material.metalnessMap===old.material.roughnessMap&&now.material.metalnessMap===now.material.roughnessMap);
const oldTextures=[...new Set(Object.values(old.material).filter(x=>x?.isTexture))],newTextures=[...new Set(Object.values(now.material).filter(x=>x?.isTexture))];
assert.equal(oldTextures.length,newTextures.length);
for(let i=0;i<oldTextures.length;i++){assert(now.material instanceof T.Material&&newTextures[i] instanceof T.Texture&&newTextures[i].source instanceof T.Source);assert.equal(newTextures[i].source.data,oldTextures[i].source.data);assert.notEqual(newTextures[i].source,oldTextures[i].source);assert.notEqual(newTextures[i],oldTextures[i]);assert.deepEqual(props(newTextures[i]),props(oldTextures[i]));}
const attr=a=>({arrayType:a.array.constructor.name,bytes:sha(Buffer.from(a.array.buffer,a.array.byteOffset,a.array.byteLength)),count:a.count,itemSize:a.itemSize,normalized:a.normalized,name:a.name,usage:a.usage,gpuType:a.gpuType});
const geometry=g=>({attrs:Object.fromEntries(Object.entries(g.attributes).map(([k,v])=>[k,attr(v)])),index:attr(g.index),drawRange:g.drawRange,groups:g.groups,name:g.name,boundingBox:g.boundingBox?{min:g.boundingBox.min.toArray(),max:g.boundingBox.max.toArray()}:null,boundingSphere:g.boundingSphere?{center:g.boundingSphere.center.toArray(),radius:g.boundingSphere.radius}:null});
assert.deepEqual(geometry(old.geometry),geometry(now.geometry));for(const k of Object.keys(old.geometry.attributes)){assert(now.geometry.attributes[k] instanceof T.BufferAttribute);assert.notEqual(now.geometry.attributes[k].array.buffer,old.geometry.attributes[k].array.buffer);}assert(now.geometry.index instanceof T.BufferAttribute);assert.notEqual(now.geometry.index.array.buffer,old.geometry.index.array.buffer);assert(now.geometry instanceof T.BufferGeometry);
function hierarchy(scene){let arr=[];scene.traverse(o=>arr.push({name:o.name,type:o.type,position:o.position.toArray(),quaternion:o.quaternion.toArray(),scale:o.scale.toArray(),matrix:o.matrix.elements.slice(),matrixAutoUpdate:o.matrixAutoUpdate,matrixWorldAutoUpdate:o.matrixWorldAutoUpdate,visible:o.visible,layers:o.layers.mask,castShadow:o.castShadow,receiveShadow:o.receiveShadow,frustumCulled:o.frustumCulled,renderOrder:o.renderOrder,userData:o.userData}));return arr;}
assert.deepEqual(hierarchy(parsed.scene),hierarchy(owned));owned.traverse(o=>assert(o instanceof T.Object3D));
// Exact loader selection gate, from current integrated child source.
const main=fs.readFileSync(path.join(base,'src/main.js'),'utf8'),ga=main.indexOf('  const catNamespaceParams='),gb=main.indexOf('  const loadRiggedCat=',ga);assert(ga>0&&gb>ga);
const decide=new Function('location',main.slice(ga,gb)+'\nreturn catGlobalNamespace;');
const gateCases=[['',true],['?catNamespace=global160',true],['?catNamespace=GLOBAL160',false],['?catNamespace=global160&catNamespace=global160',false],['?catNamespace=global160&catNamespace=legacy159',false],['?catNamespace=legacy159',false],['?catNamespace=',false],['?catnamespace=global160',true],['?catNamespace=global160%20',false],['?catNamespace=global160&renderProbe=1',true],['?catReview=head20e-local',true]];
for(const [q,want] of gateCases)assert.equal(decide(new URL('https://example.invalid/'+q)),want);
assert(main.includes('catGlobalNamespace?"./vendor/shortcoat-cat-global-static.js?v=static-global160-owned-buffer-r56-dielectric-review":"./vendor/shortcoat-cat.js?v=A31-fixed-source-maps"'));
assert(main.includes('loadCat(...(catDielectric0?[{dielectric0:true}]:[]))'));
// Rejection cases: do not mutate the actual source parser graph.
const negative=[];
function reject(name,f){assert.throws(f);negative.push(name);}
reject('foreign renderer namespace',()=>rewrapStaticR46(Vendor,parsed));
reject('unexpected scene hierarchy',()=>{const g=new Vendor.Group();g.add(old.clone());g.add(new Vendor.Group());return rewrapStaticR46(T,{scene:g});});
reject('unexpected attribute/count',()=>{const g=new Vendor.Group(),m=old.clone();m.geometry=new Vendor.BufferGeometry();m.geometry.setAttribute('position',new Vendor.Float32BufferAttribute([0,0,0],3));g.add(m);return rewrapStaticR46(T,{scene:g});});
reject('unexpected material type',()=>{const g=new Vendor.Group(),m=old.clone();m.material=new Vendor.MeshBasicMaterial();g.add(m);return rewrapStaticR46(T,{scene:g});});
assert.equal(parsed.scene.parent,null);assert.deepEqual(foreignResources.map(r=>({id:r.id,version:r.version,sourceVersion:r.source?.version})),before);assert.equal(disposed.length,0);assert.equal(closed,0);
// Actual current loader adapters, not just direct helper. Native source
// geometry and texture parsing with identical encoded-image stub.
const fetch0=globalThis.fetch;let corrupt=false;globalThis.fetch=async(input,opts)=>{const u=typeof input==='string'?input:input?.url;if(u?.startsWith('assets/models/')){let bytes=fs.readFileSync(path.join(base,u));if(corrupt&&u.endsWith('grab3d-cat-light.parts.json')){const v=JSON.parse(bytes.toString());v.sha256='0'.repeat(64);bytes=Buffer.from(JSON.stringify(v));}return new Response(bytes,{status:200,headers:{'Content-Length':String(bytes.length)}});}return fetch0(input,opts);};
const Original=await import(pathToFileURL(path.join(base,'src/vendor/shortcoat-cat.js')).href),Candidate=await import(pathToFileURL(path.join(base,'src/vendor/shortcoat-cat-global-static.js')).href);
// Reconstruct the exact prior global-loader copy path in test-only memory;
// assert its source digest before comparing. No production fallback or alternate
// asset. Instrument only complete equal-size ArrayBuffer copies and actual parser
// input byte identity, not browser allocation, timing, GPU or peak memory.
const candidatePath=path.join(base,'src/vendor/shortcoat-cat-global-static.js'),candidateText=fs.readFileSync(candidatePath,'utf8');
// The dielectric review is a separate material-only addition. Remove only
// the exact reviewed source block/signature to recover the R56 loader;
// preserve the historical prior-copy reconstruction digest below.
const dielectricBlock="  if(dielectric0===true){\n    // Actual authored skin/fur/eye is a dielectric. Preserve both original\n    // decoded image sources, shared metallic-roughness texture and all\n    // roughness/color values. Only zero the metallic scalar on the owned\n    // global material; no texture editing, no procedural normal or gloss.\n    const Three=globalThis.THREE,m=ownedScene.children[0]?.material;\n    if(!(m instanceof Three.MeshStandardMaterial)||m.metalness!==1||m.roughness!==1||m.normalMap||m.bumpMap||!(m.map instanceof Three.Texture)||!(m.map.source instanceof Three.Source)||!(m.roughnessMap instanceof Three.Texture)||!(m.roughnessMap.source instanceof Three.Source)||m.metalnessMap!==m.roughnessMap)throw Error('Unrecognized exact static dielectric review material');\n    m.metalness=0;\n  }\n";
assert.equal(candidateText.split(dielectricBlock).length,2);
const r56BaselineText=candidateText.replace('export async function loadCat({dielectric0=false}={}){','export async function loadCat(){').replace(dielectricBlock,'');
assert.equal(sha(r56BaselineText),'422fb2abb9184ab19174da664338e2b880349892993aab9d43c361c76ad0e78f');
const oldGlobalText=r56BaselineText
 .replace('function asArrayBuffer(bytes, ownedFull=false){','function asArrayBuffer(bytes){')
 .replace('  // Only the exact private assembly can safely go straight to the parser.\n  if(ownedFull&&bytes.byteOffset===0&&bytes.byteLength===bytes.buffer.byteLength)return bytes.buffer;\n','')
 .replace('function validGLB(bytes, ownedFull=false){\n  const buffer=asArrayBuffer(bytes, ownedFull);','function validGLB(bytes){\n  const buffer=asArrayBuffer(bytes);')
 .replace('if(!validGLB(bytes,true))','if(!validGLB(bytes))')
 .replace('const glbBuffer=asArrayBuffer(authored.bytes,true);','const glbBuffer=authored.bytes.buffer.slice(authored.bytes.byteOffset,authored.bytes.byteOffset+authored.bytes.byteLength);');
assert.equal(sha(oldGlobalText),'7855be5a993eba1e0a371e5b90289dd2aaa918cc5efdca26dfc903791bcccb98');
const inMemoryText=(text,extra='')=>'data:text/javascript;base64,'+Buffer.from(text.replace(/from '(\.\/[^']+)'/g,(_,p)=>"from '"+pathToFileURL(path.resolve(path.dirname(candidatePath),p)).href+"'")+extra).toString('base64');
const OldGlobal=await import(inMemoryText(oldGlobalText)),helpers=await import(inMemoryText(candidateText,'\nexport {asArrayBuffer,validGLB};'));
const sample=new Uint8Array(24);assert.equal(helpers.asArrayBuffer(sample,true),sample.buffer);assert.notEqual(helpers.asArrayBuffer(sample),sample.buffer);assert.equal(helpers.asArrayBuffer(sample.buffer),sample.buffer);
const sub=sample.subarray(3,19);sub.set([1,2,3]);for(const owned of [true,false]){const converted=helpers.asArrayBuffer(sub,owned);assert.notEqual(converted,sub.buffer);assert.deepEqual([...new Uint8Array(converted)],[...sub]);}
assert(!helpers.validGLB(sample,true));const header=new DataView(sample.buffer);header.setUint32(0,0x46546c67,true);header.setUint32(4,2,true);header.setUint32(8,24,true);assert(helpers.validGLB(sample,true));header.setUint32(8,23,true);assert(!helpers.validGLB(sample,true));assert(!helpers.validGLB(new Uint8Array(19),true));
const slice0=ArrayBuffer.prototype.slice,parse0=GLTFLoader.prototype.parseAsync,parseChecks=[],copyCounts={},adapters={legacy159:Original,globalPrior:OldGlobal,globalOwned:Candidate},loaders={};let fullCopies=0,label='';
ArrayBuffer.prototype.slice=function(...args){const result=slice0.apply(this,args);if(this.byteLength===manifest.bytes&&result.byteLength===manifest.bytes)fullCopies++;return result;};
GLTFLoader.prototype.parseAsync=async function(buffer,...args){const before=sha(Buffer.from(buffer)),size=buffer.byteLength;assert.equal(before,manifest.sha256);const result=await parse0.call(this,buffer,...args);assert.equal(buffer.byteLength,size);const after=sha(Buffer.from(buffer));assert.equal(after,before);parseChecks.push({label,before,after,size});return result;};
try{for(const [k,adapter] of Object.entries(adapters)){label=k;fullCopies=0;loaders[k]=await adapter.loadCat();copyCounts[k]=fullCopies;}}finally{ArrayBuffer.prototype.slice=slice0;GLTFLoader.prototype.parseAsync=parse0;}
assert.deepEqual(copyCounts,{legacy159:2,globalPrior:2,globalOwned:0});assert.equal(parseChecks.length,3);
const originalLoader=loaders.legacy159,candidateLoader=loaders.globalOwned,originalRig=originalLoader.build(T),candidateRig=candidateLoader.build(T),priorRig=loaders.globalPrior.build(T);
let priorMesh;priorRig.group.traverse(o=>{if(o.isMesh)priorMesh=o;});
let originalMesh,candidateMesh;originalRig.group.traverse(o=>{if(o.isMesh)originalMesh=o});candidateRig.group.traverse(o=>{if(o.isMesh)candidateMesh=o});
assert.deepEqual(geometry(originalMesh.geometry),geometry(candidateMesh.geometry));assert.deepEqual(geometry(priorMesh.geometry),geometry(candidateMesh.geometry));assert.deepEqual(props(priorMesh.material),props(candidateMesh.material));assert.deepEqual(hierarchy(priorRig.group),hierarchy(candidateRig.group));assert.deepEqual(props(originalMesh.material),props(candidateMesh.material));assert.deepEqual(originalRig.group.userData,candidateRig.group.userData);assert.deepEqual(originalRig.walkProof(),candidateRig.walkProof());assert.equal(originalRig.firstPressProof(),null);assert.equal(candidateRig.firstPressProof(),null);assert.equal(candidateRig.contactDisc(),null);
candidateRig.group.traverse(o=>{assert(o instanceof T.Object3D);if(o.isMesh){assert(o.geometry instanceof T.BufferGeometry);assert(o.material instanceof T.Material);for(const v of Object.values(o.material))if(v?.isTexture){assert(v instanceof T.Texture);assert(v.source instanceof T.Source);}}});
const Story=require(path.join(base,'src/story.js')),v1=new T.Vector3(),v2=new T.Vector3(),poses=[];let maxWorldDelta=0;
for(const t of [0,35,50,87,88,120,403,480.8,495,536,1390,1613,1700]){
 const cat=Story.catAt(t);for(const rig of [originalRig,priorRig,candidateRig]){rig.group.position.set(cat.p[0],Story.floorHeight(cat.p),cat.p[1]);rig.group.rotation.y=cat.yaw;rig.update({t,cat});rig.group.updateMatrixWorld(true);}
 assert.deepEqual(originalMesh.matrixWorld.elements,candidateMesh.matrixWorld.elements);assert.deepEqual(priorMesh.matrixWorld.elements,candidateMesh.matrixWorld.elements);
 let max=0;for(let i=0;i<originalMesh.geometry.attributes.position.count;i++){v1.fromBufferAttribute(originalMesh.geometry.attributes.position,i).applyMatrix4(originalMesh.matrixWorld);v2.fromBufferAttribute(candidateMesh.geometry.attributes.position,i).applyMatrix4(candidateMesh.matrixWorld);max=Math.max(max,v1.distanceTo(v2));}maxWorldDelta=Math.max(maxWorldDelta,max);poses.push({t,vertices:originalMesh.geometry.attributes.position.count,maxWorldDelta:max});
}
assert.equal(maxWorldDelta,0);corrupt=true;await assert.rejects(()=>Candidate.loadCat(),/hash mismatch|exact R46/);negative.push('corrupt source manifest rejected, no fallback');
const report={scope:'Current integrated static child gate + exact R46 GLTF original parser source/global ownership rewrap, all 75 material and 54 texture render properties, same image data refs and encoded bytes, typed geometry arrays/hierarchy/lifecycle, every actual source vertex at13 static world poses; native image decode stub, no GPU image or blackout-cause claim.',sourceSha:manifest.sha256,runtime:T.REVISION,vendor:Vendor.REVISION,materialPropertyCount:Object.keys(materialProperties).length,texturePropertyCounts:oldTextures.map(t=>Object.keys(props(t)).length),images:images.slice(0,2),foreignResourceStateUnchanged:true,foreignDisposeEvents:disposed.length,imageCloseCalls:closed,foreignSceneDetached:true,allGlobal:true,allComparisonsEqual:true,geometry:geometry(now.geometry),material:materialProperties,gateCases:gateCases.map(([q,enabled])=>({q,enabled})),negative,poses,maxWorldDelta,staticAdapterIdentical:true,ownedBufferCopyEvidence:{r56BaselineSHA256:sha(r56BaselineText),priorGlobalReconstructionSHA256:sha(oldGlobalText),sourceBytes:manifest.bytes,fullCopies:copyCounts,avoidedBytes:(copyCounts.globalPrior-copyCounts.globalOwned)*manifest.bytes,parseChecks,scope:"Actual exact full source ArrayBuffer.slice calls only; no GPU, timing or peak memory inference."}};
const output=process.env.OUT||'static-global160-native-evidence.json';fs.writeFileSync(output,JSON.stringify(report,null,2));console.log({gateCases:gateCases.length,negative:negative.length,poses:poses.length,maxWorldDelta,materialPropertyCount:report.materialPropertyCount,texturePropertyCounts:report.texturePropertyCounts,foreignStateUnchanged:true,foreignDisposeEvents:disposed.length,imageCloseCalls:closed,allGlobal:true,ownedBufferCopyEvidence:report.ownedBufferCopyEvidence});
