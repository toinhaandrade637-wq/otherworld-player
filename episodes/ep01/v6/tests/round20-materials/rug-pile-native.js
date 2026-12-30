// Geometry/material regression for non-rendering startup changes. Each run is
// a fresh process with identical deterministic fixture and Three r160.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const ep=process.env.EP01_NATIVE_ROOT||path.resolve(__dirname,'../..');
const rootCode=path.join(ep,'src/world.js');
const T=require(path.join(ep,'src/three.min.js'));global.window=global;global.THREE=T;global.location={search:process.env.EP01_NATIVE_QUERY||''};
let rng=1823;Math.random=()=>((rng=Math.imul(rng,1664525)+1013904223|0)>>>0)/4294967296;
function image(w,h){return{width:w,height:h,data:new Uint8ClampedArray(w*h*4).fill(127)};}
global.Path2D=class{};global.document={createElement:()=>{const c={width:1,height:1};c.getContext=()=>new Proxy({canvas:c,createImageData:image,getImageData:(_x,_y,w,h)=>image(w,h),measureText:()=>({width:10}),createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}})},{get:(o,k)=>o[k]||(()=>{})});return c;}};
const load=n=>require(path.join(ep,'src',n+'.js'));
global.EP01Layout=load('layout');global.EP01Space=load('space');load('director-wrapper');global.EP01Story=load('story');
global.EP01ActorRealism=load('actor-realism');global.EP01DirectorEvidence=load('director-evidence');global.EP01ShoeFit=load('shoe-fit');global.EP01PawContact=load('paw-contact');
for(const n of ['pencil-sketch','shoulder-contact','director-assist-belt','shoe-return-pose-data','shoe-return-view','second-view','third-view','stage-view','visual-grade','rect-area-ltc-r159','visual-grade3','visual-grade4-details','door-emblem','door-emblem-v3','door-emblem-v4','door-recessed-pulls','door-concealed-pivot','door-meeting-seal','visual-grade5-reference','visual-grade6-textiles','visual-grade7-envelope','visual-grade7b-envelope','visual-grade8-architecture','distant-city-scale','visual-grade9-rug-artwork','sofa-cloth10','prop-construction','micro-look','micro-contact','native-contact-light','physical-optics','prop-finishes','sofa-glass']){const m=load(n);if(m?.apply||m?.create)global[({ 'prop-construction':'EP01PropConstruction','micro-look':'EP01MicroLook','micro-contact':'EP01MicroContact' })[n]||'_unused']=m;}
require(path.resolve(ep,'../../ep07/v38/src/characters.js'));
require(path.join(ep,'assets/models/desk-details.js'));
const candidate=process.env.EP01_CANDIDATE==='1';load('cat');
const meta=require('./texture-source-metadata.json');const seen=new Set(),missing=new Set(['wood_cabinet','m4','floorColor','oakRough','v6jerseyColor','v6jerseyNormal','v6jerseyRough']),tex=Object.create(null),TX=new Proxy(tex,{get:(o,k)=>{seen.add(k);if(candidate&&missing.has(k))throw Error('dead room texture accessed '+k);if(!o[k]){o[k]=new T.Texture(meta[k]||{width:16,height:16,src:String(k)});o[k].name=String(k);}return o[k]}});
require(path.resolve(rootCode));const world=global.buildEP01World(T,EP01Layout,TX),root=world.root;console.error('world constructed');
const scene=new T.Scene();scene.add(world.root);const camera=new T.PerspectiveCamera(60,1,.012,80);
const hemi=new T.HemisphereLight(0xfffbf4,0x695c50,.3),sun=new T.DirectionalLight(0xfff5e8,1.4);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);scene.add(hemi,sun,sun.target);
const localSun=new T.DirectionalLight(0xfff1db,.7);localSun.castShadow=true;localSun.shadow.mapSize.set(512,512);localSun.visible=false;scene.add(localSun,localSun.target);
const pDesk=new T.PointLight(0xffd39a,2.4,4,1.8);pDesk.name='EP01DeskLanternBulbLight';scene.add(pDesk);if(world.hooks.deskLamp?.source)pDesk.position.copy(world.hooks.deskLamp.source);
const renderer={capabilities:{getMaxAnisotropy:()=>16,isWebGL2:true},extensions:{has:()=>true},shadowMap:{},toneMappingExposure:.88};
const stageView=EP01StageView.create(T,EP01Layout,EP01Story,world,TX);
stageView.thirdView?.bind?.(stageView,world);console.error('actual stage constructed');
const grades={v2:EP01VisualGrade.apply(T,world,scene,renderer,{textures:TX,stage:stageView.stage})};
console.error('actual v2 material grade completed');const query=new URLSearchParams(location.search);
if(query.get('grade')!=='2')grades.v3=EP01VisualGrade3.apply(T,world,scene,renderer,{stage:stageView.stage});world.hooks.deskLamp?.bindLight(pDesk);
console.error('area grade phase complete');grades.detail=EP01ResidentialDetailGrade.apply(T,world,scene,renderer);
grades.door=EP01DoorEmblemV4.apply(T,world,{clearancePulls:false});
grades.pull=EP01DoorRecessedPull.apply(T,world);
console.error('door/detail grades complete');grades.finish=EP01ReferenceFinish5.apply(T,world,scene,renderer);
grades.textile=EP01ReferenceTextiles6.apply(T,world,scene,renderer,{cabinet:query.get('cabinet')==='1'});
console.error('finish/textile complete');grades.envelope=(query.get('woven')==='1'?EP01Envelope7b:EP01Envelope7).apply(T,world,scene,renderer,{woven:query.get('woven')==='1',concrete:true,floor:true});
if(query.get('architecture')==='1')grades.arch=EP01ArchitectureLight8.apply(T,world,scene,renderer,{ceiling:true,glazing:true,water:true,windowProbe:false,waterProbe:false});
console.error('envelope/architecture complete');grades.city=EP01DistantCityScale.apply(T,world,scene,camera);grades.rug=EP01RugArtwork9.apply(T,world,scene,renderer,{source:TX.rug2});
grades.sofa=EP01SofaCloth10.apply(T,world,scene,renderer,{probe:false,stage:stageView.stage,localSun});
console.error('rug/sofa complete');if(global.EP01MicroContact?.create)EP01MicroContact.create(T,scene,world,stageView,EP01Story,EP01Layout).attach();global.EP01MicroLook?.apply(T,stageView);grades.prop=load('prop-construction').apply(T,world,stageView,EP01Story);
// Same real later startup modules and texture cap; Grade5 pane DataTexture skipped.
const lite=query.get('quality')==='lite',resized=new Map();scene.traverse(o=>{if(!o.material)return;for(const m of [].concat(o.material))for(const k of ['map','roughnessMap','normalMap','bumpMap','aoMap','emissiveMap']){const t=m[k],im=t?.image;if(!im||im.data||!im.width||!im.height||t.isVideoTexture)continue;const size=Math.max(im.width,im.height),cap=lite?640:1280;if(size<=cap)continue;if(!resized.has(im)){const c=document.createElement('canvas');c.width=Math.round(im.width*cap/size);c.height=Math.round(im.height*cap/size);c.getContext('2d').drawImage(im,0,0,c.width,c.height);resized.set(im,c);}t.image=resized.get(im);t.needsUpdate=true;}});resized.clear();
require(path.resolve(process.argv[2]||path.join(ep,'src/residence.js')));EP01SofaGlass.mount(T,world,stageView.foil);EP01Residence.fitOut(T,world,stageView,TX);
require(path.join(ep,'src/photography.js'));const photo=EP01Photography.create(T,scene,renderer,camera,world);
world.root.updateMatrixWorld(true);
console.error('grades complete',Object.keys(grades));


const rug=world.root.getObjectByName('borderChenille'),mat=world.hooks.greenMat,pa=rug.geometry.attributes.position,hash=b=>crypto.createHash('sha256').update(b).digest('hex'),arr=a=>hash(Buffer.from(a.buffer,a.byteOffset,a.byteLength));
const roots=[],tips=[],relative=[],support=[];const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0),0,2);
for(let i=0;i<pa.count;i+=8){const a=rug.localToWorld(new T.Vector3().fromBufferAttribute(pa,i)),b=rug.localToWorld(new T.Vector3().fromBufferAttribute(pa,i+1)),p=a.clone().add(b).multiplyScalar(.5),q=rug.localToWorld(new T.Vector3().fromBufferAttribute(pa,i+6)),r=rug.localToWorld(new T.Vector3().fromBufferAttribute(pa,i+7)),tip=q.clone().add(r).multiplyScalar(.5);roots.push(p.toArray());tips.push(tip.toArray());ray.ray.origin.set(p.x,1,p.z);const h=ray.intersectObject(mat,false)[0];assert(h);relative.push((tip.y-h.point.y)*1000);support.push(h.point.y);}
const sorted=relative.slice().sort((a,b)=>a-b),q=v=>sorted[Math.floor((sorted.length-1)*v)];
const rest=[];world.root.traverse(o=>{if(!o.isMesh||o===rug)return;rest.push({name:o.name,matrix:o.matrixWorld.elements,position:o.geometry.attributes.position?arr(o.geometry.attributes.position.array):null,index:o.geometry.index?arr(o.geometry.index.array):null});});
require(path.join(ep,'src/physical-space.js'));const occupancy=new EP01PhysicalSpace.SceneOccupancy(T,world),bits=[];
for(const mode of ['human','micro']){const r=mode==='human'?.20:.014,rows=[];for(let x=-7.6;x<=7.61;x+=.19)for(let z=-4.1;z<=4.11;z+=.19)rows.push(occupancy.test([x,z],r,mode)?1:0);for(let x=-4.3;x<=-3.7;x+=.01)for(let z=3.28;z<=3.62;z+=.01)rows.push(occupancy.test([x,z],r,mode)?1:0);bits.push({mode,n:rows.length,sha:hash(Buffer.from(rows))});}
const marks=[[-.079,.01],[-.056,-.019],[-.018,-.009],[.009,.006],[.041,-.016],[.082,.016]].map(([x,z])=>[x-4.01,z+3.45]);const floor=marks.map(p=>EP01Story.floorHeight(p));
console.log(JSON.stringify({query:location.search,count:roots.length,rootSHA:hash(JSON.stringify(roots)),tipSHA:hash(JSON.stringify(tips)),colorSHA:arr(rug.geometry.attributes.color.array),indexSHA:arr(rug.geometry.index.array),heightMm:{min:q(0),median:q(.5),p95:q(.95),max:q(1)},supportY:[Math.min(...support),Math.max(...support)],actualMatSHA:arr(mat.geometry.attributes.position.array),knotNames:rest.filter(x=>/knot/i.test(x.name)).map(x=>x.name),allNondecorativeSHA:hash(JSON.stringify(rest)),occupancy:bits,floor,scope:'actual R19 world/material/stage/Residence pile world tip and actual green mat ray, native static support not browser raster'},null,2));
