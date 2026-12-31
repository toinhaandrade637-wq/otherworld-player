// EP01 decorative glass marble: actual native R57 complete room build and
// paused t70 stage render, source geometry and grade/material descriptors.
// Canvas/image/PMREM decode stubs; not GPU imagery, actual refraction or game acceptance.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const ep=process.env.EP01_NATIVE_ROOT||path.resolve(__dirname,'..');
const source=path.join(ep,'src/residence.js'),sourceText=fs.readFileSync(source,'utf8'),digest=v=>crypto.createHash('sha256').update(v).digest('hex');
const baselineText=sourceText.replace('   // Opt-in test: an uncoated glass marble is a dielectric, not a\n   // conductor. Keep legacy alpha, clearcoat and all geometry pending\n   // actual close-up validation (this does not claim true refraction).\n   const marbleDielectric=new URLSearchParams(root.location?.search||\'\').getAll(\'marbleDielectric\');\n','').replace("metalness:marbleDielectric.length===1&&marbleDielectric[0]==='1'?0:.26","metalness:.26");
assert.equal(digest(baselineText),'6afa4108026c10c854c04cec344c52f8fb72282e838c37306db7adc0e2e3a670','exact R57 original residence source reconstructed');
const mode=process.env.EP01_MARBLE_NATIVE_CHILD;
if(!mode){
 const {spawnSync}=require('node:child_process');
 function build(mode,query){const r=spawnSync(process.execPath,[__filename],{env:{...process.env,EP01_MARBLE_NATIVE_CHILD:mode,EP01_NATIVE_QUERY:query},encoding:'utf8',maxBuffer:8*1024*1024});assert.equal(r.status,0,r.stderr||String(r.error));return JSON.parse(r.stdout);}
 const old=build('legacy',''),A=build('current',''),B=build('current','?marbleDielectric=1');
 for(const k of ['sourceHashes','geometryHash','materialHashExceptTargetMetalness','textureHash','meshCount','materialCount','textureCount','missingUV','mismatch','stageStateHash']){assert.deepEqual(old[k],A[k],k+' prior/default');assert.deepEqual(A[k],B[k],k+' A/B');}
 assert.deepEqual(old.target,A.target);assert.equal(A.target.metalness,.26);assert.equal(B.target.metalness,0);for(const k in A.target)if(!['metalness','baseF0'].includes(k))assert.deepEqual(A.target[k],B.target[k],k);
 const T=require(path.join(ep,'src/three.min.js')),a=sourceText.indexOf('   const marbleDielectric='),b=sourceText.indexOf('\n   const mx=',a);assert(a>=0&&b>a);const make=new Function('root','T',sourceText.slice(a,b)+'\nreturn glass;');
 const selectors=['','?marbleDielectric=1','?marbleDielectric=0','?marbleDielectric=','?marbleDielectric=1&marbleDielectric=1','?marbleDielectric=1&marbleDielectric=0','?marbleDielectric=01','?some=1&marbleDielectric=1'].map(q=>{const m=make({location:{search:q}},T),x=new URLSearchParams(q).getAll('marbleDielectric'),want=x.length===1&&x[0]==='1'?0:.26;assert.equal(m.metalness,want);assert(m.transparent&&m.opacity===.34&&m.transmission===0);return {query:q,metalness:m.metalness};});
 const report={scope:A.scope,priorSourceDigest:digest(baselineText),candidateSourceDigest:digest(sourceText),sourceHashes:A.sourceHashes,selectorCases:selectors,sceneCounts:{meshes:A.meshCount,materials:A.materialCount,textureObjects:A.textureCount,missingUv:A.missingUV.length},exactHashes:{geometry:A.geometryHash,materialExceptMarbleMetalness:A.materialHashExceptTargetMetalness,textures:A.textureHash,stageState:A.stageStateHash},oldDefaultIdentical:true,allSceneDescriptorsEqualExceptOneMetalness:true,target:{prior:old.target,default:A.target,candidate:B.target},knownMapSemanticsAandB:A.mismatch.map(({mesh,parent,slot,tex,colorSpace,want})=>({mesh,parent,slot,tex,colorSpace,want})),noBrowserOrGpuClaim:true};
 if(process.env.OUT)fs.writeFileSync(process.env.OUT,JSON.stringify(report,null,2));
 console.log(JSON.stringify(report,null,2));process.exit();
}
assert(['legacy','current'].includes(mode));
const rootCode=path.resolve(process.argv[2]||path.join(ep,'src/world.js'));
const T=require(path.join(ep,'src/three.min.js'));global.window=global;global.THREE=T;global.location={search:process.env.EP01_NATIVE_QUERY||''};
let rng=1823;Math.random=()=>((rng=Math.imul(rng,1664525)+1013904223|0)>>>0)/4294967296;
function image(w,h){return{data:new Uint8ClampedArray(w*h*4).fill(127)};}
global.document={createElement:()=>({width:1,height:1,getContext:()=>new Proxy({createImageData:image,getImageData:(_x,_y,w,h)=>image(w,h),measureText:()=>({width:10}),createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}})},{get:(o,k)=>o[k]||(()=>{})})})};
const load=n=>require(path.join(ep,'src',n+'.js'));
global.EP01Layout=load('layout');global.EP01Space=load('space');require(path.resolve(process.env.EP01_WRAPPER_JS||path.join(ep,'src/director-wrapper.js')));global.EP01Story=load('story');
global.EP01ActorRealism=load('actor-realism');global.EP01DirectorEvidence=load('director-evidence');global.EP01ShoeFit=load('shoe-fit');global.EP01PawContact=load('paw-contact');
for(const n of ['pencil-sketch','shoulder-contact','director-assist-belt','shoe-return-pose-data','shoe-return-view','second-view','third-view','stage-view','visual-grade','rect-area-ltc-r159','visual-grade3','visual-grade4-details','door-emblem','door-emblem-v3','door-emblem-v4','door-recessed-pulls','door-concealed-pivot','door-meeting-seal','visual-grade5-reference','visual-grade6-textiles','visual-grade7-envelope','visual-grade7b-envelope','visual-grade8-architecture','distant-city-scale','visual-grade9-rug-artwork','sofa-cloth10','prop-construction','micro-look','micro-contact','native-contact-light','physical-optics','sofa-glass'])load(n);
if(mode==='legacy')require('node:vm').runInThisContext(baselineText,{filename:source});else load('residence');
require(process.env.EP01_CHARACTERS||path.resolve(ep,'../../ep07/v38/src/characters.js'));
require(path.join(ep,'assets/models/desk-details.js'));
const candidate=process.env.EP01_CANDIDATE==='1';
const assetPath=path.join(ep,'assets/models'),catManifest=JSON.parse(fs.readFileSync(path.join(assetPath,'grab3d-cat-light.parts.json'))),hash=b=>crypto.createHash('sha256').update(b).digest('hex'),raw=Buffer.concat(catManifest.parts.map(x=>{const b=fs.readFileSync(path.join(assetPath,x.file));assert.equal(hash(b),x.sha256);return b}));assert.equal(hash(raw),catManifest.sha256);
const n=raw.readUInt32LE(12),j=JSON.parse(raw.subarray(20,20+n)),bin=raw.subarray(28+n),get=i=>{const a=j.accessors[i],b=j.bufferViews[a.bufferView],o=(b.byteOffset||0)+(a.byteOffset||0),count=a.count*(a.type==='VEC3'?3:a.type==='VEC2'?2:1);return new (a.componentType===5126?Float32Array:Uint32Array)(bin.buffer.slice(bin.byteOffset+o,bin.byteOffset+o+count*4))};
assert.equal(j.materials[0].alphaMode||'OPAQUE','OPAQUE');assert.equal(!!j.materials[0].doubleSided,true);
const cg=new T.BufferGeometry();cg.setAttribute('position',new T.BufferAttribute(get(0),3));cg.setAttribute('normal',new T.BufferAttribute(get(1),3));cg.setAttribute('uv',new T.BufferAttribute(get(2),2));cg.setIndex(new T.BufferAttribute(get(3),1));
assert.equal(cg.attributes.position.count,212806);assert.equal(cg.index.count/3,382505);console.error('static source',catManifest.sha256,cg.attributes.position.count,cg.index.count/3);
const cm=new T.Mesh(cg,new T.MeshStandardMaterial({side:T.DoubleSide}));cm.name='fixed_authored_grab3d_shortcoat_mesh';global.EP01RiggedCat={build:()=>{const group=new T.Group(),holder=new T.Group();group.name='fixed_authored_grab3d_shortcoat_tabby_cat';holder.name='fixed_authored_skull_eye_sockets_body';holder.scale.setScalar(1.3);holder.add(cm);group.add(holder);return {group,update:()=>{},toe:null,contactDisc:()=>null};}};
const meta=process.env.EP01_TEXTURE_META?require(process.env.EP01_TEXTURE_META):{};const seen=new Set(),missing=new Set(['wood_cabinet','m4','floorColor','oakRough','v6jerseyColor','v6jerseyNormal','v6jerseyRough']),tex=Object.create(null),TX=new Proxy(tex,{get:(o,k)=>{seen.add(k);if(candidate&&missing.has(k))throw Error('dead room texture accessed '+k);if(!o[k]){o[k]=new T.Texture(meta[k]||{width:16,height:16,src:String(k)});o[k].name=String(k);o[k].colorSpace=/Normal|Rough/.test(k)?T.NoColorSpace:T.SRGBColorSpace;o[k].wrapS=o[k].wrapT=T.RepeatWrapping;o[k].anisotropy=4;}return o[k]}});
require(path.resolve(rootCode));const world=global.buildEP01World(T,EP01Layout,TX);console.error('world constructed');
const scene=new T.Scene();scene.add(world.root);
const main=fs.readFileSync(path.join(ep,'src/main.js'),'utf8');
const start=main.indexOf('  const hemi = new T.HemisphereLight'),end=main.indexOf('  /* ---------- 世界（先载入观感贴图',start);
const pDesk=new Function('T','scene',main.slice(start,end)+'\nreturn pDesk;')(T,scene);
pDesk.position.copy(world.hooks.deskLamp.source);
scene.environment=new T.Texture();scene.environment.name='identity placeholder (no WebGL PMREM)';

const renderer={capabilities:{getMaxAnisotropy:()=>16,isWebGL2:false},extensions:{has:()=>false},shadowMap:{},toneMappingExposure:.88};
const stageView=EP01StageView.create(T,EP01Layout,EP01Story,world,TX);
stageView.thirdView?.bind?.(stageView,world);console.error('actual stage constructed');
const grades={v2:EP01VisualGrade.apply(T,world,scene,renderer,{textures:TX,stage:stageView.stage})};
console.error('actual v2 material grade completed');const query=new URLSearchParams(location.search);
if(query.get('grade')!=='2')grades.v3=EP01VisualGrade3.apply(T,world,scene,renderer,{stage:stageView.stage});
console.error('area grade phase complete');grades.detail=EP01ResidentialDetailGrade.apply(T,world,scene,renderer);
grades.door=EP01DoorEmblemV4.apply(T,world,{clearancePulls:false});
grades.pull=EP01DoorRecessedPull.apply(T,world);
console.error('door/detail grades complete');grades.finish=EP01ReferenceFinish5.apply(T,world,scene,renderer);
grades.textile=EP01ReferenceTextiles6.apply(T,world,scene,renderer,{cabinet:query.get('cabinet')==='1'});
console.error('finish/textile complete');grades.envelope=(query.get('woven')==='1'?EP01Envelope7b:EP01Envelope7).apply(T,world,scene,renderer,{woven:query.get('woven')==='1',concrete:true,floor:true});
if(query.get('architecture')==='1')grades.arch=EP01ArchitectureLight8.apply(T,world,scene,renderer,{ceiling:true,glazing:true,water:true,windowProbe:false,waterProbe:false});
console.error('envelope/architecture complete');grades.rug=EP01RugArtwork9.apply(T,world,scene,renderer,{source:TX.rug2});
grades.sofa=EP01SofaCloth10.apply(T,world,scene,renderer,{probe:false,stage:stageView.stage});
console.error('rug/sofa complete');grades.prop=load('prop-construction').apply(T,world,stageView,EP01Story);
stageView.wrapper?.render({directorWrapper:EP01Story.directorWrapperAt(3.1)});world.root.updateMatrixWorld(true);
EP01SofaGlass.mount(T,world,stageView.foil);EP01Residence.fitOut(T,world,stageView,TX);world.root.updateMatrixWorld(true,true);console.error('R15 grades + residence complete',Object.keys(grades));


const snapshot=EP01Story.sample(70);stageView.render(snapshot);if(world.hooks.robot){const p=EP01Space.robotPosition(70),motion=EP01Space.robotPose?.(70);world.hooks.robot.position.set(p[0],EP01Story.floorHeight(p),p[1]);world.hooks.robot.rotation.y=motion?.yaw||0;if(world.hooks.robotBrush)world.hooks.robotBrush.rotation.y=70*9;}
const camera=new T.PerspectiveCamera(65,1363/936,.0003,80);require(path.join(ep,'src/photography.js'));EP01Photography.create(T,scene,renderer,camera,world);world.hooks.deskLamp.bindLight(pDesk);scene.updateMatrixWorld(true);
const mapUses=new Map(),mismatch=[],missingUV=[],meshRows=[],seenM=new Map(),seenT=new Map(),seenS=new Map(),materials=[],allTextures=[],seedKey=x=>Object.prototype.toString.call(x);
function val(v){
 if(v==null||typeof v==='number'||typeof v==='string'||typeof v==='boolean')return v;
 if(typeof v==='function')return hash(v.toString());
 if(v?.isTexture){if(!seenT.has(v)){if(!seenS.has(v.source))seenS.set(v.source,seenS.size);const i=seenT.size;seenT.set(v,i);const tex=Object.fromEntries(Object.keys(v).filter(k=>!['id','uuid','source','version','_listeners','userData'].includes(k)&&typeof v[k]!=='object').sort().map(k=>[k,val(v[k])]));allTextures.push({i,source:seenS.get(v.source),tex,repeat:v.repeat.toArray(),offset:v.offset.toArray(),center:v.center.toArray(),matrix:v.matrix.toArray(),image:{w:v.image?.width,h:v.image?.height,src:v.image?.src,data:v.image?.data?hash(Buffer.from(v.image.data.buffer,v.image.data.byteOffset,v.image.data.byteLength)):null}});}return {texture:seenT.get(v)};}
 if(v?.isColor||v?.isVector2||v?.isVector3||v?.isVector4||v?.isMatrix3||v?.isMatrix4||v?.isQuaternion)return v.toArray();
 if(ArrayBuffer.isView(v))return {type:v.constructor.name,hash:hash(Buffer.from(v.buffer,v.byteOffset,v.byteLength))};
 if(Array.isArray(v))return v.map(val);
 if(Object.getPrototypeOf(v)===Object.prototype)return Object.fromEntries(Object.keys(v).sort().filter(k=>!['uuid','id'].includes(k)).map(k=>[k,val(v[k])]));
 return seedKey(v);
}
function attr(a){return {itemSize:a.itemSize,count:a.count,normalized:a.normalized,array:val(a.array)}}
scene.traverse(o=>{
 if(!o.isMesh||!o.geometry?.attributes?.position)return;
 const ms=Array.isArray(o.material)?o.material:[o.material];
 for(const m of ms){if(!m)continue;if(!seenM.has(m)){const i=seenM.size;seenM.set(m,i);materials.push({i,props:Object.fromEntries(Object.keys(m).sort().filter(k=>!['id','uuid','version','_listeners'].includes(k)).map(k=>[k,val(m[k])]))});}
  for(const [slot,t] of Object.entries(m)){if(!t?.isTexture||slot==='envMap'||slot==='lightMap')continue;
    const want=['map','emissiveMap','sheenColorMap','specularColorMap'].includes(slot)?T.SRGBColorSpace:T.NoColorSpace;
    if(!mapUses.has(t))mapUses.set(t,new Set());mapUses.get(t).add(slot);
    if(t.colorSpace!==want)mismatch.push({mesh:o.name,parent:o.parent.name,slot,mat:m.name,material:seenM.get(m),tex:t.name,colorSpace:t.colorSpace,want,repeat:t.repeat.toArray(),vertices:o.geometry.attributes.position.count});
    const a=t.channel===0?'uv':'uv'+t.channel;if(!o.geometry.attributes[a])missingUV.push({mesh:o.name,parent:o.parent.name,slot,mat:m.name,tex:t.name,channel:t.channel});
  }
 }
 meshRows.push({name:o.name,parent:o.parent.name,material:ms.map(m=>seenM.get(m)),attrs:Object.fromEntries(Object.entries(o.geometry.attributes).map(([k,v])=>[k,attr(v)])),index:o.geometry.index?attr(o.geometry.index):null,groups:o.geometry.groups,drawRange:o.geometry.drawRange,matrix:o.matrixWorld.toArray(),castShadow:o.castShadow,receiveShadow:o.receiveShadow,visible:o.visible,layers:o.layers.mask,instances:o.isInstancedMesh?{count:o.count,attribute:attr(o.instanceMatrix),color:o.instanceColor?attr(o.instanceColor):null}:null});
});
const target=scene.getObjectByName('swirlMarble'),mat=target.material,geometryBox=new T.Box3().setFromObject(target,true),rgb=mat.color.toArray(),ior=mat.ior,f0=Math.pow((ior-1)/(ior+1),2),r0=rgb.map(c=>f0*(1-mat.metalness)+c*mat.metalness),targetIndex=seenM.get(mat);
assert.equal(meshRows.filter(x=>x.material.includes(targetIndex)).length,1);
const targetReport={mesh:target.name,parent:target.parent.name,index:targetIndex,baseColorLinear:rgb,metalness:mat.metalness,ior,baseF0:r0,opacity:mat.opacity,clearcoat:mat.clearcoat,transmission:mat.transmission,roughness:mat.roughness,specularIntensity:mat.specularIntensity,dimensions:geometryBox.getSize(new T.Vector3()).toArray(),position:target.getWorldPosition(new T.Vector3()).toArray(),vertices:target.geometry.attributes.position.count,triangles:target.geometry.index.count/3};
materials[targetIndex].props.metalness='omitted exactly one target field for equality check';
const report={scope:'Native actual R57 room + paused t70 director stage, authored cat geometry, actual shader/material descriptors and geometry, controlled texture metadata and canvas/PMREM stubs. No browser/GPU/raster claim.',sourceHashes:Object.fromEntries(['world.js','main.js','layout.js','stage-view.js','photography.js','visual-grade.js','visual-grade3.js','visual-grade5-reference.js','visual-grade6-textiles.js','visual-grade7-envelope.js','sofa-cloth10.js'].map(f=>[f,digest(fs.readFileSync(path.join(ep,'src',f)))])),stageStateHash:hash(JSON.stringify(snapshot)),query:location.search,meshCount:meshRows.length,materialCount:materials.length,textureCount:mapUses.size,geometryHash:hash(JSON.stringify(meshRows)),materialHashExceptTargetMetalness:hash(JSON.stringify(materials)),textureHash:hash(JSON.stringify(allTextures)),missingUV,mismatch,target:targetReport};
console.log(JSON.stringify(report,null,2));process.exit();
