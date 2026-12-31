// Actual native whole-room mesh/ray regression for the live shoe-eye reflection.
// Explicit stage prerequisite fixture, actual R46 static authored cat geometry,
// fixed historical room grade sequence and controlled canvas/texture metadata;
// no claim of current production GPU materials, physical paw motion or score.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const ep=process.env.EP01_NATIVE_ROOT||path.resolve(__dirname,'..');
const rootCode=path.resolve(process.argv[2]||path.join(ep,'src/world.js'));
const T=require(path.join(ep,'src/three.min.js'));global.window=global;global.THREE=T;global.location={search:process.env.EP01_NATIVE_QUERY||''};
let rng=1823;Math.random=()=>((rng=Math.imul(rng,1664525)+1013904223|0)>>>0)/4294967296;
function image(w,h){return{data:new Uint8ClampedArray(w*h*4).fill(127)};}
global.document={createElement:()=>({width:1,height:1,getContext:()=>new Proxy({createImageData:image,getImageData:(_x,_y,w,h)=>image(w,h),measureText:()=>({width:10}),createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}})},{get:(o,k)=>o[k]||(()=>{})})})};
const load=n=>require(path.join(ep,'src',n+'.js'));
global.EP01Layout=load('layout');global.EP01Space=load('space');require(path.resolve(process.env.EP01_WRAPPER_JS||path.join(ep,'src/director-wrapper.js')));global.EP01Story=load('story');
global.EP01ActorRealism=load('actor-realism');global.EP01DirectorEvidence=load('director-evidence');global.EP01ShoeFit=load('shoe-fit');global.EP01PawContact=load('paw-contact');
for(const n of ['pencil-sketch','shoulder-contact','director-assist-belt','shoe-return-pose-data','shoe-return-view','second-view','third-view','stage-view','visual-grade','rect-area-ltc-r159','visual-grade3','visual-grade4-details','door-emblem','door-emblem-v3','door-emblem-v4','door-recessed-pulls','door-concealed-pivot','door-meeting-seal','visual-grade5-reference','visual-grade6-textiles','visual-grade7-envelope','visual-grade7b-envelope','visual-grade8-architecture','distant-city-scale','visual-grade9-rug-artwork','sofa-cloth10','prop-construction','micro-look','micro-contact','native-contact-light','physical-optics','sofa-glass','residence'])load(n);
require(process.env.EP01_CHARACTERS||path.resolve(ep,'../../ep07/v38/src/characters.js'));
require(path.join(ep,'assets/models/desk-details.js'));
const candidate=process.env.EP01_CANDIDATE==='1';
const assetPath=path.join(ep,'assets/models'),catManifest=JSON.parse(fs.readFileSync(path.join(assetPath,'grab3d-cat-light.parts.json'))),hash=b=>crypto.createHash('sha256').update(b).digest('hex'),raw=Buffer.concat(catManifest.parts.map(x=>{const b=fs.readFileSync(path.join(assetPath,x.file));assert.equal(hash(b),x.sha256);return b}));assert.equal(hash(raw),catManifest.sha256);
const n=raw.readUInt32LE(12),j=JSON.parse(raw.subarray(20,20+n)),bin=raw.subarray(28+n),get=i=>{const a=j.accessors[i],b=j.bufferViews[a.bufferView],o=(b.byteOffset||0)+(a.byteOffset||0),count=a.count*(a.type==='VEC3'?3:a.type==='VEC2'?2:1);return new (a.componentType===5126?Float32Array:Uint32Array)(bin.buffer.slice(bin.byteOffset+o,bin.byteOffset+o+count*4))};
assert.equal(j.materials[0].alphaMode||'OPAQUE','OPAQUE');assert.equal(!!j.materials[0].doubleSided,true);
const cg=new T.BufferGeometry();cg.setAttribute('position',new T.BufferAttribute(get(0),3));cg.setAttribute('normal',new T.BufferAttribute(get(1),3));cg.setAttribute('uv',new T.BufferAttribute(get(2),2));cg.setIndex(new T.BufferAttribute(get(3),1));
assert.equal(cg.attributes.position.count,212806);assert.equal(cg.index.count/3,382505);console.log('static source',catManifest.sha256,cg.attributes.position.count,cg.index.count/3);
const cm=new T.Mesh(cg,new T.MeshStandardMaterial({side:T.DoubleSide}));cm.name='fixed_authored_grab3d_shortcoat_mesh';global.EP01RiggedCat={build:()=>{const group=new T.Group(),holder=new T.Group();group.name='fixed_authored_grab3d_shortcoat_tabby_cat';holder.name='fixed_authored_skull_eye_sockets_body';holder.scale.setScalar(1.3);holder.add(cm);group.add(holder);return {group,update:()=>{},toe:null,contactDisc:()=>null};}};
const meta=process.env.EP01_TEXTURE_META?require(process.env.EP01_TEXTURE_META):{};const seen=new Set(),missing=new Set(['wood_cabinet','m4','floorColor','oakRough','v6jerseyColor','v6jerseyNormal','v6jerseyRough']),tex=Object.create(null),TX=new Proxy(tex,{get:(o,k)=>{seen.add(k);if(candidate&&missing.has(k))throw Error('dead room texture accessed '+k);if(!o[k]){o[k]=new T.Texture(meta[k]||{width:16,height:16,src:String(k)});o[k].name=String(k);}return o[k]}});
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
EP01SofaGlass.mount(T,world,stageView.foil);EP01Residence.fitOut(T,world,stageView,TX);world.root.updateMatrixWorld(true,true);console.error('R15 grades + residence complete',Object.keys(grades));

const {FirstLive}=load('first-live'),view=stageView,D=EP01Story,cast=world.hooks.cast;let c;const probeNames=['cupReflection','shoeEye','shoeLight','shoeLightActual','thirdPaw','loopSeated','laceCatch','laceAlign','hookLace','footLandingPlan','groundShoePlan','groundShoeContact','footCatch','padLandingPlan','padSupport','padCurrent'];c=new FirstLive({contact:(id,t,side)=>view.auditContact(id,t,side),visible:()=>true,hand:(id,side)=>cast.handWorld(view.actors[id],side)?.toArray(),...Object.fromEntries(probeNames.map(n=>[n,(...a)=>view.thirdView[n]?.(...a)]))});c.reset('third');c.third.active=true;c.third.catReady=true;c.actors.aye.p=[.99,1.49];Object.assign(c.third.shoe,{holder:'aye',detached:true,jiPad:true});Object.assign(c.third.loop,{seated:true,p:[1.50,D.floorHeight([1.50,1.64])+.010,1.64]});function render(){view.render(c.sample());world.root.updateMatrixWorld(true,true);}render();const res=c.request('aye','shineShoe');console.log('request',res,c.message,'audit',JSON.stringify(view.thirdView.shoeAudit()));console.log('before',c.third.light,c.third.lightEver);if(res.ok){render();c.afterRender();console.log('actual after',JSON.stringify(c.third.light),'message',c.message);assert(c.third.light?.actualAfterRotation);assert(c.third.lightEver);const paw0=c.third.paw;c.tick(.075);render();c.afterRender();console.log('controller-only reaction, static mesh unchanged',JSON.stringify({paw0,paw:c.third.paw,light:!!c.third.light}));assert(c.third.paw>paw0);const actual=c.third.light;c.third.light=null;render();const wrong=view.thirdView.shoeLightActual('aye',c.third,actual);assert.equal(wrong,null);console.log('actual wrong-angle rejected');c.third.light=actual;render();const block=new T.Mesh(new T.BoxGeometry(.03,.04,.04),new T.MeshStandardMaterial());block.name='test deliberate opaque obstruction';block.position.fromArray(actual.mirror.map((x,i)=>(x+actual.hit[i])/2));world.root.add(block);world.root.updateMatrixWorld(true,true);assert.equal(view.thirdView.shoeLightActual('aye',c.third,actual),null);c.tick(.26);render();c.afterRender();assert.equal(c.third.light,null);console.log('actual room blocker rejected and light cleared');assert.deepEqual(c.game.getState().chips,[false,false,false]);}else process.exitCode=2;
