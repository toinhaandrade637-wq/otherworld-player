// Geometry/material regression for non-rendering startup changes. Each run is
// a fresh process with identical deterministic fixture and Three r160.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const ep=path.resolve(process.env.EP01_NATIVE_ROOT||path.resolve(__dirname,'../..'));
const rootCode=path.resolve(process.argv[2]||path.join(ep,'src/world.js'));
const T=require(path.join(ep,'src/three.min.js'));global.window=global;global.THREE=T;global.location={search:process.env.EP01_NATIVE_QUERY||''};
let rng=1823;Math.random=()=>((rng=Math.imul(rng,1664525)+1013904223|0)>>>0)/4294967296;
function image(w,h){return{data:new Uint8ClampedArray(w*h*4).fill(127)};}
global.document={createElement:()=>({width:1,height:1,getContext:()=>new Proxy({createImageData:image,getImageData:(_x,_y,w,h)=>image(w,h),measureText:()=>({width:10}),createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}})},{get:(o,k)=>o[k]||(()=>{})})})};
const load=n=>require(path.join(ep,'src',n+'.js'));
global.EP01Layout=load('layout');global.EP01Space=load('space');require(path.resolve(process.env.EP01_WRAPPER_JS||path.join(ep,'src/director-wrapper.js')));global.EP01Story=load('story');
global.EP01ActorRealism=load('actor-realism');global.EP01DirectorEvidence=load('director-evidence');global.EP01ShoeFit=load('shoe-fit');global.EP01PawContact=load('paw-contact');
for(const n of ['pencil-sketch','shoulder-contact','director-assist-belt','shoe-return-pose-data','shoe-return-view','second-view','third-view','stage-view','visual-grade','rect-area-ltc-r159','visual-grade3','visual-grade4-details','door-emblem','door-emblem-v3','door-emblem-v4','door-recessed-pulls','door-concealed-pivot','door-meeting-seal','visual-grade5-reference','visual-grade6-textiles','visual-grade7-envelope','visual-grade7b-envelope','visual-grade8-architecture','distant-city-scale','visual-grade9-rug-artwork','sofa-cloth10','prop-construction','micro-look','micro-contact','native-contact-light','physical-optics'])load(n);
require(path.resolve(ep,'../../ep07/v38/src/characters.js'));
require(path.join(ep,'assets/models/desk-details.js'));
const candidate=process.env.EP01_CANDIDATE==='1';load('cat');
const meta=require('./texture-source-metadata.json');const seen=new Set(),missing=new Set(['wood_cabinet','m4','floorColor','oakRough','v6jerseyColor','v6jerseyNormal','v6jerseyRough']),tex=Object.create(null),TX=new Proxy(tex,{get:(o,k)=>{seen.add(k);if(candidate&&missing.has(k))throw Error('dead room texture accessed '+k);if(!o[k]){o[k]=new T.Texture(meta[k]||{width:16,height:16,src:String(k)});o[k].name=String(k);}return o[k]}});
require(path.resolve(rootCode));const world=global.buildEP01World(T,EP01Layout,TX);console.error('world constructed');
const scene=new T.Scene();scene.add(world.root);
const renderer={capabilities:{getMaxAnisotropy:()=>16},shadowMap:{},toneMappingExposure:.88};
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
console.error('grades complete',Object.keys(grades));
const dm=world.root.getObjectByName('deskStoneSlab').material,shader={vertexShader:T.ShaderLib.standard.vertexShader,fragmentShader:T.ShaderLib.standard.fragmentShader,uniforms:{}};
dm.onBeforeCompile(shader,null);
const proof={material:dm.name,type:dm.type,roughness:dm.roughness,normalScale:dm.normalScale.toArray(),envMapIntensity:dm.envMapIntensity,sameColorMap:dm.map===TX.v6oakColor,sameNormalMap:dm.normalMap===TX.v6oakNormal,sameRoughMap:dm.roughnessMap===TX.v6oakRough,shaderRemapCount:(shader.fragmentShader.match(/roughnessFactor = 0.55 \+ 0.45 \* roughnessFactor;/g)||[]).length,grade3Mask:shader.fragmentShader.includes('vEp01LightVis'),cacheKey:dm.customProgramCacheKey(),uniformKeys:Object.keys(shader.uniforms),shaderHash:crypto.createHash('sha256').update(shader.fragmentShader).digest('hex'),grade3Enabled:grades.v3?.enabled||false};
const wanted=query.get('deskMatte')==='1';assert.equal(proof.shaderRemapCount,wanted?1:0);assert(proof.sameColorMap&&proof.sameNormalMap&&proof.sameRoughMap);if(wanted)assert(proof.cacheKey.includes('desk-matte-standard-v13'));
const hash=v=>crypto.createHash('sha256').update(v).digest('hex'),arrayDigest=a=>hash(Buffer.from(a.buffer,a.byteOffset,a.byteLength));
const attrs=g=>Object.fromEntries(Object.entries(g.attributes).sort().map(([k,a])=>[k,{size:a.itemSize,normalized:a.normalized,count:a.count,hash:arrayDigest(a.array)}]));
const gids=new Map(),mids=new Map(),tids=new Map(),geos=[],mats=[],textures=[],objects=[];
function texture(t){if(tids.has(t))return tids.get(t);const id=tids.size;tids.set(t,id);textures.push({name:t.name,kind:t.constructor.name,width:t.image?.width,height:t.image?.height,sourceHash:t.image?.data&&ArrayBuffer.isView(t.image.data)?arrayDigest(t.image.data):null,repeat:t.repeat.toArray(),offset:t.offset.toArray(),wrapS:t.wrapS,wrapT:t.wrapT,anisotropy:t.anisotropy,colorSpace:t.colorSpace,mapping:t.mapping,flipY:t.flipY});return id;}
function geometry(g){if(gids.has(g))return gids.get(g);const id=gids.size;gids.set(g,id);geos.push({type:g.type,name:g.name,attrs:attrs(g),index:g.index&&arrayDigest(g.index.array),groups:g.groups,drawRange:g.drawRange,morphAttributes:Object.fromEntries(Object.entries(g.morphAttributes).map(([k,aa])=>[k,aa.map(a=>arrayDigest(a.array))]))});return id;}
function material(m){if(mids.has(m))return mids.get(m);const id=mids.size;mids.set(m,id);let rec={};for(const [k,v] of Object.entries(m)){if(['id','uuid','version','_listeners'].includes(k))continue;if(v?.isTexture)rec[k]={texture:texture(v)};else if(v?.toArray)rec[k]=v.toArray();else if(v==null||typeof v==='string'||typeof v==='number'||typeof v==='boolean')rec[k]=v;else if(typeof v==='function')rec[k]=v.toString();}rec.onBeforeCompile=m.onBeforeCompile.toString();rec.cache=m.customProgramCacheKey();mats.push(rec);return id;}
const indices=new Map();world.root.traverse(o=>{indices.set(o,objects.length);objects.push({parent:indices.get(o.parent)??null,type:o.type,name:o.name,visible:o.visible,matrix:o.matrixWorld.elements,shadow:[o.castShadow,o.receiveShadow],geometry:o.geometry&&geometry(o.geometry),material:o.material&&(Array.isArray(o.material)?o.material.map(material):material(o.material)),instance:o.instanceMatrix&&arrayDigest(o.instanceMatrix.array),instanceColor:o.instanceColor&&arrayDigest(o.instanceColor.array)});});
assert(![...missing].some(k=>seen.has(k)));
let keys={objects,geos,mats,textures};
const detailRows=objects.map((o,index)=>({index,name:o.name,parent:o.parent,transform:hash(JSON.stringify(o.matrix)),geo:o.geometry===undefined?null:hash(JSON.stringify(geos[o.geometry])),mat:o.material===undefined?null:hash(JSON.stringify((Array.isArray(o.material)?o.material:[o.material]).map(i=>mats[i])))}));
load('physical-space');const occ=new EP01PhysicalSpace.SceneOccupancy(T,world);
let occupancy=[];
for(let mode of ['human','micro']){let r=mode==='human'?.20:.014,test=[];for(let x=-7.6;x<=7.61;x+=.19)for(let z=-4.1;z<=4.11;z+=.19)test.push(occ.test([x,z],r,mode)?1:0);for(let x=-5.3;x<=-1.2;x+=.047)for(let z=-2.2;z<=2.3;z+=.047)test.push(occ.test([x,z],r,mode)?1:0);occupancy.push({mode,samples:test.length,blocked:test.filter(v=>!v).length,hash:hash(Buffer.from(test))});}

console.log(JSON.stringify({query:location.search,sourceSHA256:hash(fs.readFileSync(rootCode)),candidate,proof,occupancy,detailRows,grades:Object.keys(grades),counts:Object.fromEntries(Object.entries(keys).map(([k,a])=>[k,a.length])),fingerprints:Object.fromEntries(Object.entries(keys).map(([k,a])=>[k,hash(JSON.stringify(a))])),textureKeys:[...seen].sort(),scope:'full actual world+native cast+stage+visual/architecture/material grades object hierarchy/transforms/geometry all attributes and indices/material properties/map identity and parameters; deterministic canvas pixel source fixture, no WebGL/full cat V37'},null,2));
