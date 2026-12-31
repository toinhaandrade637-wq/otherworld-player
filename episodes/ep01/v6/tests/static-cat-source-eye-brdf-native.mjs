import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';import assert from 'node:assert/strict';import {createRequire} from 'node:module';import {pathToFileURL} from 'node:url';
const require=createRequire(import.meta.url),base=path.resolve(process.env.SCENE_ROOT||'episodes/ep01/v6'),T=require(path.join(base,'src/three.min.js')),sharp=require('sharp');
globalThis.THREE=T;globalThis.window=globalThis;globalThis.self=globalThis;globalThis.ProgressEvent=class ProgressEvent{constructor(type,p={}){this.type=type;Object.assign(this,p);}};
const sha=b=>crypto.createHash('sha256').update(b).digest('hex'),hash=f=>sha(fs.readFileSync(f)),images=[],requests=[],closes=[];
globalThis.createImageBitmap=async(blob,opts)=>{
 const b=Buffer.from(await blob.arrayBuffer()),{data,info}=await sharp(b).ensureAlpha().raw().toBuffer({resolveWithObject:true});
 assert(info.width===1024&&info.height===1024&&info.channels===4);
 const row={sha256:sha(b),decodedRGBA:sha(data),bytes:b.length,width:info.width,height:info.height,opts};images.push(row);
 return{width:info.width,height:info.height,__encodedSha256:row.sha256,__decodedRGBA:row.decodedRGBA,close(){closes.push(row.sha256)}};
};
const fetch0=globalThis.fetch;let corrupt=false;
globalThis.fetch=async(input,opts)=>{const u=typeof input==='string'?input:input?.url;if(u?.startsWith('assets/models/')){requests.push(u);let bytes=fs.readFileSync(path.join(base,u));if(corrupt&&u.endsWith('parts.json')){const q=JSON.parse(bytes.toString());q.sha256='0'.repeat(64);bytes=Buffer.from(JSON.stringify(q));}return new Response(bytes,{status:200,headers:{'Content-Length':String(bytes.length)}});}return fetch0(input,opts);};
const mainPath=path.join(base,'src/main.js'),main=fs.readFileSync(mainPath,'utf8');
const line="  const catEyeParams=new URLSearchParams(location.search).getAll('catEye');\n  const catEyeWet140=catGlobalNamespace&&catMaterialParams.length===0&&catNormalParams.length===0&&catEyeParams.length===1&&catEyeParams[0]==='wet140';\n";
const imp='catEyeWet140?"./vendor/shortcoat-cat-eye-brdf-review.js?v=source-eye-wet140-review-r65":';
const metadata=',...(catEyeWet140?{sourceEyeReview:hooks.catRig?.group?.userData?.sourceEyeReview??null}:{})';
for(const x of [line,imp,metadata])assert.equal(main.split(x).length,2);
const baselineMain=main.replace(line,'').replace(imp,'').replace(metadata,'');
assert.equal(sha(Buffer.from(baselineMain)),'6aad02bc6f873686cb3aa4b2b7bcba2690fb2a33990954fa378da2d12cd0a5c4');
const ga=main.indexOf('  const catNamespaceParams='),gb=main.indexOf('  const loadRiggedCat=',ga);
const decide=new Function('location',main.slice(ga,gb)+'return {eye:catEyeWet140,normal:catSourceNormal1k,global:catGlobalNamespace,dielectric:catDielectric0}');
const cases=[['',false,false,true,false],['?catEye=wet140',true,false,true,false],['?catEye=wet140&catNamespace=global160',true,false,true,false],['?catEye=wet140&catNamespace=legacy159',false,false,false,false],['?catEye=wet140&catNamespace=GLOBAL160',false,false,false,false],['?catEye=wet140&catNamespace=global160&catNamespace=global160',false,false,false,false],['?catEye=wet140&catEye=wet140',false,false,true,false],['?catEye=wet140&catEye=source',false,false,true,false],['?catEye=Wet140',false,false,true,false],['?catEye=',false,false,true,false],['?CatEye=wet140',false,false,true,false],['?catEye=wet140&catNormal=source1k',false,true,true,false],['?catEye=wet140&catNormal=unknown',false,false,true,false],['?catEye=wet140&catMaterial=dielectric0',false,false,true,true],['?catEye=wet140&catMaterial=unknown',false,false,true,false],['?catEye=wet140&catBody=front48&catPortrait=front35',true,false,true,false],['?catNormal=source1k',false,true,true,false],['?catMaterial=dielectric0',false,false,true,true]];
for(const [q,eye,normal,global,dielectric] of cases)assert.deepEqual(decide(new URL('https://example.invalid/'+q)),{eye,normal,global,dielectric});
const baselinePath=path.join(base,'src/vendor/shortcoat-cat-global-static.js'),candidatePath=path.join(base,'src/vendor/shortcoat-cat-eye-brdf-review.js');
assert.equal(hash(baselinePath),'115ba879a80e26717eadd8bbef0f0b50d74f26199319b07b7d8b7d0ee7ba7310');
// Execute the actual current main singleton selector and loader expression,
 // instrument only dynamic import resolution to use its real src/main.js base.
const ge=main.indexOf('\n',gb),loadSource=main.slice(ga,ge);assert.equal(loadSource.split('import(').length,2);
const loadFromMain=new Function('location','nativeImport',loadSource.replace('import(','nativeImport(')+'\nreturn loadRiggedCat();');
const imported=[],loads=[];
const nativeImport=async spec=>{imported.push(spec);return import(new URL(spec,pathToFileURL(mainPath)).href);};
const selectedLoader=async query=>{const before=imported.length,loader=await loadFromMain(new URL('https://example.invalid/'+query),nativeImport);assert.equal(imported.length,before+1);loads.push({query,spec:imported.at(-1)});return loader;};
const a=(await selectedLoader('')).build(T),baseRequests=requests.slice().sort();
assert.equal(imported[0],'./vendor/shortcoat-cat-global-static.js?v=static-global160-owned-buffer-r56-dielectric-review');assert(!imported.some(x=>x.includes('eye-brdf')));
const cLoader=await selectedLoader('?catEye=wet140'),b=cLoader.build(T);
assert.equal(imported[1],'./vendor/shortcoat-cat-eye-brdf-review.js?v=source-eye-wet140-review-r65');
const Candidate=await import(pathToFileURL(candidatePath).href);
assert.deepEqual(requests.slice(baseRequests.length).sort(),baseRequests);assert.equal(images.length,4);assert.deepEqual(images.slice(0,2).sort((a,b)=>a.sha256.localeCompare(b.sha256)),images.slice(2).sort((a,b)=>a.sha256.localeCompare(b.sha256)));
const mesh=rig=>{let m;rig.group.traverse(o=>{if(o.isMesh)m=o});assert(m);return m;},m0=mesh(a),m1=mesh(b);
const ignore=new Set(['id','uuid','version','_listeners','source','needsUpdate','isTexture','isMaterial','isMeshStandardMaterial','onBeforeCompile','customProgramCacheKey']);
function canonical(v){if(v==null||['string','boolean','number'].includes(typeof v))return v;if(typeof v==='function')return v.toString();if(v?.isTexture)return {texture:props(v),source:{dataReady:v.source.dataReady,imageSha:v.image.__encodedSha256,decodedRGBA:v.image.__decodedRGBA,width:v.image.width,height:v.image.height}};if(v?.isColor||v?.isVector2||v?.isVector3||v?.isVector4||v?.isMatrix3||v?.isMatrix4||v?.isQuaternion)return v.toArray();if(Array.isArray(v))return v.map(canonical);if(ArrayBuffer.isView(v))return {type:v.constructor.name,bytes:sha(Buffer.from(v.buffer,v.byteOffset,v.byteLength))};if(Object.getPrototypeOf(v)===Object.prototype)return Object.fromEntries(Object.entries(v).sort().map(([k,x])=>[k,canonical(x)]));throw Error('Unexpected property '+v?.constructor?.name);}
function props(o){return Object.fromEntries(Object.keys(o).filter(k=>!ignore.has(k)).sort().map(k=>[k,canonical(o[k])]));}
const attr=a=>({arrayType:a.array.constructor.name,bytes:sha(Buffer.from(a.array.buffer,a.array.byteOffset,a.array.byteLength)),count:a.count,itemSize:a.itemSize,normalized:a.normalized,name:a.name,usage:a.usage,gpuType:a.gpuType});
const geom=g=>({attrs:Object.fromEntries(Object.entries(g.attributes).map(([k,v])=>[k,attr(v)])),index:attr(g.index),drawRange:g.drawRange,groups:g.groups,name:g.name});
assert.deepEqual(geom(m0.geometry),geom(m1.geometry));assert.deepEqual(props(m0.material),props(m1.material));assert(m0.material.metalnessMap===m0.material.roughnessMap&&m1.material.metalnessMap===m1.material.roughnessMap);
const hierarchy=rig=>{const a=[];rig.group.traverse(o=>{assert(o instanceof T.Object3D);if(o.isMesh){assert(o.geometry instanceof T.BufferGeometry);assert(o.material instanceof T.Material);for(const v of Object.values(o.material))if(v?.isTexture){assert(v instanceof T.Texture);assert(v.source instanceof T.Source);}}a.push([o.name,o.type,o.position.toArray(),o.quaternion.toArray(),o.scale.toArray(),o.visible,o.castShadow,o.receiveShadow]);});return a;};
assert.deepEqual(hierarchy(a),hierarchy(b));const {_unused,...marker}=b.group.userData;delete marker.sourceEyeReview;assert.deepEqual(a.group.userData,marker);assert.equal(b.firstPressProof(),null);assert.equal(b.contactDisc(),null);assert.deepEqual(a.walkProof(),b.walkProof());
assert.equal(m0.material.onBeforeCompile,T.Material.prototype.onBeforeCompile);assert.notEqual(m0.material.customProgramCacheKey(),m1.material.customProgramCacheKey());
const chunks=['roughnessmap_fragment','metalnessmap_fragment','lights_physical_fragment'],chunkHashes=Object.fromEntries(chunks.map(k=>[k,sha(Buffer.from(T.ShaderChunk[k]))]));
const standard={vertexShader:T.ShaderLib.standard.vertexShader,fragmentShader:T.ShaderLib.standard.fragmentShader},untouched={...standard},patched={...standard};
m0.material.onBeforeCompile(untouched);assert.deepEqual(untouched,standard);m1.material.onBeforeCompile(patched);
assert.equal(patched.vertexShader.split('varying vec3 vCatEyeSourcePosition;').length,2);assert.equal(patched.fragmentShader.split('varying vec3 vCatEyeSourcePosition;').length,2);
assert(patched.vertexShader.includes('vCatEyeSourcePosition = position;'));
assert(patched.fragmentShader.includes(T.ShaderChunk.roughnessmap_fragment));assert(patched.fragmentShader.includes(T.ShaderChunk.metalnessmap_fragment));
assert(patched.fragmentShader.indexOf('float catEyeWeight')<patched.fragmentShader.indexOf('metalnessFactor *= ( 1.0 - catEyeWeight );'));
assert(patched.fragmentShader.includes('mix( 0.04, 0.027777777778, catEyeWeight )'));assert(patched.fragmentShader.includes('roughnessFactor *= mix( 1.0, 0.90, catEyeWeight );'));
assert.deepEqual(Object.fromEntries(chunks.map(k=>[k,sha(Buffer.from(T.ShaderChunk[k]))])),chunkHashes);
assert.equal(T.ShaderLib.standard.vertexShader,standard.vertexShader);assert.equal(T.ShaderLib.standard.fragmentShader,standard.fragmentShader);
const malformed={...standard,fragmentShader:standard.fragmentShader.replace('#include <roughnessmap_fragment>','')},malformedBefore={...malformed};
m1.material.onBeforeCompile(malformed);assert.deepEqual(malformed,malformedBefore);assert.equal(b.group.userData.sourceEyeReview.shaderStatus,'fallback-unmodified-source-shader');
const fresh={...standard};m1.material.onBeforeCompile(fresh);assert.deepEqual(fresh,patched);assert.equal(b.group.userData.sourceEyeReview.shaderStatus,'patched-source-shader');assert(!b.group.userData.sourceEyeReview.fallbackReason);

const Story=require(path.join(base,'src/story.js')),p=new T.Vector3(),q=new T.Vector3(),poses=[];let maxWorldDelta=0;
for(const t of [0,35,50,87,88,120,403,480.8,495,536,1390,1613,1700]){const cat=Story.catAt(t);for(const rig of [a,b]){rig.group.position.set(cat.p[0],Story.floorHeight(cat.p),cat.p[1]);rig.group.rotation.y=cat.yaw;rig.group.updateMatrixWorld(true);}assert.deepEqual(m0.matrixWorld.elements,m1.matrixWorld.elements);let max=0;for(let i=0;i<m0.geometry.attributes.position.count;i++){p.fromBufferAttribute(m0.geometry.attributes.position,i).applyMatrix4(m0.matrixWorld);q.fromBufferAttribute(m1.geometry.attributes.position,i).applyMatrix4(m1.matrixWorld);max=Math.max(max,p.distanceTo(q));}maxWorldDelta=Math.max(maxWorldDelta,max);poses.push({t,vertices:m0.geometry.attributes.position.count,maxWorldDelta:max});}
assert.equal(maxWorldDelta,0);const negative=[];
for(const [name,fn] of [['double build',()=>cLoader.build(T)],['shader missing roughness include',()=>Candidate.patchSourceEyeShader(T,{...standard,fragmentShader:standard.fragmentShader.replace('#include <roughnessmap_fragment>','')})],['shader duplicate roughness include',()=>Candidate.patchSourceEyeShader(T,{...standard,fragmentShader:standard.fragmentShader+'\n#include <roughnessmap_fragment>'})],['foreign shader version',()=>Candidate.patchSourceEyeShader({...T,REVISION:'159'},{...standard})]]){assert.throws(fn);negative.push(name);}
corrupt=true;await assert.rejects(()=>Candidate.loadCat(),/hash mismatch|exact R46/);negative.push('corrupt actual source manifest');
assert.equal(closes.length,0);
const out={scope:'exact merged optional eye BRDF native source decoder/geometry/shader source verification; not actual GL compile or appearance; no new optical geometry',baselineMainSHA:sha(Buffer.from(baselineMain)),candidateMainSHA:hash(mainPath),baselineLoaderSHA:hash(baselinePath),candidateLoaderSHA:hash(candidatePath),sourceSHA:'8ea4b332421972870000da7374e54c0d3f3b47c588e0b7a656ea37a3a3114a09',gateCases:cases.length,actualSelectorImports:loads,defaultEyeVendorNotImported:true,negative,images,requestCount:baseRequests.length,additionalRequests:0,geometryUnchanged:true,materialRenderPropertiesUnchanged:true,textureSourcesUnchanged:true,additionalTextureCount:0,additionalGeometryCount:0,materialPropertyCount:Object.keys(props(m0.material)).length,sourceShaderChunkSHA:chunkHashes,patchedVertexSHA:sha(Buffer.from(patched.vertexShader)),patchedFragmentSHA:sha(Buffer.from(patched.fragmentShader)),onlyShaderHookAndKey:true,unrecognizedShaderFallbackByteIdentical:true,poses,maxWorldDelta,eyeReview:b.group.userData.sourceEyeReview};
fs.writeFileSync(process.env.OUT||'static-cat-source-eye-brdf-native.json',JSON.stringify(out,null,2));console.log({gate:cases.length,negative:negative.length,poses:poses.length,maxWorldDelta,additionalRequests:0,materialProperties:out.materialPropertyCount,eye:out.eyeReview});
