import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';import {createRequire} from 'node:module';import {pathToFileURL} from 'node:url';
const repo=path.resolve(process.argv[2]||'.'),base=path.join(repo,'episodes/ep01/v6'),out=path.resolve(process.env.OUT_DIR||'terrain-native-proof'),require=createRequire(path.join(repo,'package.json'));fs.mkdirSync(out,{recursive:true});
const override=path.resolve(process.env.EP01_THROW_CANDIDATE||path.resolve(path.dirname(new URL(import.meta.url).pathname),'throw-route-candidate'));
const readActual=f=>fs.readFileSync(f.startsWith('src/')&&['world.js','first-live.js','physical-space.js','residence.js','main.js','walkthrough.js'].includes(f.slice(4))&&fs.existsSync(path.join(override,f.slice(4)))?path.join(override,f.slice(4)):path.join(base,f));
const sourceFiles=['src/main.js','src/first-live.js','src/physical-space.js','src/walkthrough.js','src/residence.js','src/story.js','src/layout.js','src/world.js','src/stage-view.js','src/director-wrapper.js','src/director-evidence.js','src/tabby-domestic.js','src/vendor/rigged-cat-short-hair-v37-paper-candidate.js','src/three.min.js','src/vendor/rigged-cat-short-hair-v37-route-gait-candidate.js','src/vendor/cat-retarget-support-route-gait.js','src/vendor/rigged-cat-short-hair-v37-route-terrain-candidate.js','src/vendor/cat-retarget-support-route-terrain.js','src/vendor/cat-retarget-transport.js','tests/r9qa/r8_cat_human_actual_audit.js','assets/models/cat-short-hair-v37-manifest.json'];const sourceHashes=Object.fromEntries(sourceFiles.map(f=>[f,crypto.createHash('sha256').update(readActual(f)).digest('hex')]));sourceHashes['../../ep07/v38/src/characters.js']=crypto.createHash('sha256').update(fs.readFileSync(path.join(base,'../../ep07/v38/src/characters.js'))).digest('hex');fs.writeFileSync(path.join(out,'source-hashes.json'),JSON.stringify({scope:'current checkout public relative source paths; full native GLTF material handles with headless image placeholders, room textures actually decoded',sourceHashes},null,2));
const T=require(path.join(base,'src/three.min.js'));
const D=require(path.join(base,'src/story.js'));globalThis.EP01Story=D;globalThis.EP01PawContact=require(path.join(base,'src/paw-contact.js'));globalThis.self=globalThis;globalThis.location={search:process.env.CAT_QUERY||'?throwContact=1'};
globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}});const fallbackFetch=globalThis.fetch;globalThis.fetch=async url=>String(url).startsWith('assets/models/')?new Response(fs.readFileSync(path.join(base,'assets/models',String(url).split('/').at(-1)))):fallbackFetch(url);
// Exactly the default production selector in R23 main.js. Global r160
// world objects; internal ESM glTF/rig loader r159 is not substituted.
const {loadCat}=await import(pathToFileURL(path.join(base,'src/vendor/rigged-cat-short-hair-v37-paper-candidate.js')).href);const A=(await loadCat()).build(T);globalThis.window=globalThis;for(const f of ['tabby-whiskers.js','tabby-life.js','tabby-guard.js','tabby-domestic.js'])await import(pathToFileURL(path.join(base,'src',f)).href);globalThis.EP01TabbyDomestic.apply(T,{hooks:{catRig:A}});
const C=require('@napi-rs/canvas'),p=base,main=fs.readFileSync(path.join(p,'src/main.js'),'utf8'),read=f=>readActual(f).toString('utf8');
globalThis.THREE=T;globalThis.window=globalThis;globalThis.Path2D=C.Path2D;globalThis.addEventListener=()=>{};globalThis.document={createElement:t=>{if(t!=='canvas')throw Error('unexpected element '+t);return C.createCanvas(1,1)},addEventListener:()=>{}};
function loadHTML(f){new Function('module','exports',read(f))(undefined,undefined);}
for(const a of read('index.html').matchAll(/<script src="([^"?]+)(?:\?[^\"]*)?"/g)){const f=a[1];if(/(?:three.min|main|rect-area-ltc-r159)\.js$/.test(f))continue;loadHTML(f);}
const L=globalThis.EP01Layout,Story=globalThis.EP01Story;
const TX={},names=eval(main.match(/const TEX_FILES = (\[[\s\S]*?\]);/)[1]),more=eval('('+main.match(/const MORE_TEX=(\{[^\n]+\});/)[1]+')');
for(const [label,key] of Object.entries({floor:'board',oak:'oak_wood_planks',linen:'rough_linen',carpet:'dirty_carpet',concrete:'brushed_concrete',hessian:'hessian_380'}))for(const [type,suffix] of Object.entries({Color:'diff',Normal:'nor_gl',Rough:'rough'}))more['v6'+label+type]='assets/pbr-v6/'+key+'_'+suffix+'.jpg';
for(const m of main.matchAll(/MORE_TEX\.([A-Za-z0-9_]+)='([^']+)'/g))more[m[1]]=m[2];
for(const n of [...names,...Object.keys(more)]){const f=more[n]||'assets/tex/'+n+'.jpg',im=await C.loadImage(path.resolve(p,f)),tex=new T.Texture(im);tex.colorSpace=/Normal|Rough/.test(n)?T.NoColorSpace:T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=4;TX[n]=tex;}
const scene=new T.Scene(),camera=new T.PerspectiveCamera(60,800/450,.012,80),localSun=new T.DirectionalLight(0xfff1db,.7);scene.add(new T.HemisphereLight(0xfffbf4,0x695c50,.30),new T.DirectionalLight(0xfff5e8,1.4),localSun,new T.DirectionalLight(0xbdd0e0,.12),new T.PointLight(0xffd7a2,10),new T.PointLight(0xffcf94,3.4));const deskLight=new T.PointLight(0xffd39a,2.4);deskLight.name='EP01DeskLanternBulbLight';scene.add(deskLight);
let ratio=1;const renderer={capabilities:{getMaxAnisotropy:()=>16},shadowMap:{autoUpdate:false,needsUpdate:true},domElement:{width:800,height:450,addEventListener(){},focus(){}},setPixelRatio(v){ratio=v;this.domElement.width=Math.floor(800*v);this.domElement.height=Math.floor(450*v)},getPixelRatio(){return ratio}};
globalThis.EP01RiggedCat={build:()=>A};const world=buildEP01World(T,L,TX),root=world.root;scene.add(root);const hooks=world.hooks,V=EP01StageView.create(T,L,Story,world,TX);V.thirdView?.bind?.(V,world);globalThis.EP01={world};
EP01VisualGrade.apply(T,world,scene,renderer,{textures:TX,stage:V.stage});console.error('current actual room grade built');
EP01VisualGrade3.apply(T,world,scene,renderer,{stage:V.stage});hooks.deskLamp?.bindLight(deskLight);
EP01ResidentialDetailGrade.apply(T,world,scene,renderer);EP01DoorEmblemV4.apply(T,world,{clearancePulls:false});EP01DoorRecessedPull.apply(T,world);
EP01ReferenceFinish5.apply(T,world,scene,renderer);EP01ReferenceTextiles6.apply(T,world,scene,renderer,{cabinet:false});EP01Envelope7.apply(T,world,scene,renderer,{woven:false,concrete:true,floor:true});
EP01DistantCityScale.apply(T,world,scene,camera);EP01RugArtwork9.apply(T,world,scene,renderer,{source:TX.rug2});EP01SofaCloth10.apply(T,world,scene,renderer,{probe:false,stage:V.stage,localSun});
EP01MicroContact.create(T,scene,world,V,Story,L).attach();EP01MicroLook.apply(T,V);EP01PropConstruction.apply(T,world,V,Story);const firstGlass=EP01SofaGlass.mount(T,world,V.foil);EP01Residence.fitOut(T,world,V,TX);root.updateMatrixWorld(true,true);

const stageView=V;
  const liveRay=new T.Raycaster(),worldV=p=>new T.Vector3(...p);
  // Viewport clicks need an unbounded floor ray; actualVisible changes its
  // own ray near/far to centimetre-scale line-of-sight probes.
  const floorRay=new T.Raycaster();
  function opaqueHit(o){
    if(o.userData.nonSolidDecal)return false; // a painted floor mark cannot obstruct vision
    for(let p=o;p;p=p.parent)if(!p.visible)return false;
    const mats=Array.isArray(o.material)?o.material:[o.material];
    return mats.some(m=>m&&(!m.transparent||m.opacity>.45));
  }
  function belongs(o,g){for(let p=o;p;p=p.parent)if(p===g)return true;return false}
  function actualVisible(id,point,tag){
    const a=stageView.actors[id];if(!a)return false;
    scene.updateMatrixWorld(true);const origin=new T.Vector3(a.position.x,a.position.y+.027,a.position.z),end=worldV(point),v=end.clone().sub(origin),len=v.length();
    if(len<1e-6)return true;liveRay.set(origin,v.normalize());liveRay.near=.0005;liveRay.far=Math.max(.0005,len-.003);
    // Ray uses actual scene geometry. The target surface itself is not an obstruction;
    // translucent glass and the user's own body are excluded, all other opaque meshes counted.
    const hits=liveRay.intersectObject(world.root,true).filter(h=>opaqueHit(h.object)&&!belongs(h.object,a)&&(['notch','cupSight','loopAbility'].includes(tag)||!belongs(h.object,hooks.cat)&&!belongs(h.object,hooks.people))
      &&!(['takeChip','passChip','deposit'].includes(tag)&&belongs(h.object,stageView.chipGroups[0]))&&!(['takeSecond','passSecond','depositSecond'].includes(tag)&&belongs(h.object,stageView.chipGroups[1]))&&!(['takeThird','passThird','depositThird'].includes(tag)&&belongs(h.object,stageView.chipGroups[2]))
      &&!(tag==='cupSight'&&belongs(h.object,world.root.getObjectByName('A15.06_Cup')))
      &&!(tag==='loopAbility'&&belongs(h.object,stageView.thirdView?.ring))
      &&!(['takePhysicalKey','handoffPhysicalKey','insertPhysicalKey'].includes(tag)&&belongs(h.object,stageView.key)));
    if(hits.length)live.lastBlock={tag,object:hits[0].object.name||hits[0].object.parent?.name||'mesh',distance:hits[0].distance,total:len};
    return !hits.length;
  }
  // First mechanism geometric local optics: a reachable reflective tab
  // outside the sofa shadow; the curved glass solver lives in third-view.js.
  function actualReflection(){
   scene.updateMatrixWorld(true);
   const mirror=stageView.foil.getWorldPosition(new T.Vector3());
   // Survey the curved cloth after tension, instead of aiming above it.
   const contact=new T.Raycaster(new T.Vector3(-3.79,.052,.385),new T.Vector3(0,-1,0),0,.055).intersectObject(stageView.liveRamp,false)[0];
   if(!contact)return null;
   const desired=contact.point;
   function clear(a,b,skip=[]){let delta=b.clone().sub(a),len=delta.length();const r=new T.Raycaster(a,delta.normalize(),.001,Math.max(.001,len-.004));return !r.intersectObject(world.root,true).some(h=>opaqueHit(h.object)&&!skip.some(g=>belongs(h.object,g)))}
   const ignore=[stageView.foil,hooks.people,hooks.cat,stageView.liveRamp];
   const light=firstGlass.incidence(clear,ignore);
   if(!light)return null;
   const {source}=light;
   let d=desired.clone().sub(mirror).normalize(),rr=new T.Raycaster(mirror,d,.002,.32),hit=rr.intersectObject(stageView.liveRamp,false)[0];
   if(!hit||Math.hypot(hit.point.x+.0+3.79,hit.point.z-.386)>.018||!clear(mirror,hit.point,ignore))return null;
   let incoming=mirror.clone().sub(source).normalize(),out=hit.point.clone().sub(mirror).normalize(),normal=incoming.clone().sub(out).normalize();
   if(normal.y<0)normal.multiplyScalar(-1);
   let reflected=incoming.clone().reflect(normal);
   if(reflected.dot(out)<.99999)return null;
   return{ceiling:light.ceiling,bevelCosine:light.bevelCosine,source:source.toArray(),mirror:mirror.toArray(),hit:hit.point.toArray(),incoming:incoming.toArray(),out:reflected.toArray(),normal:normal.toArray(),cosine:reflected.dot(out)};
  }
  hooks.directorFirstReflection=actualReflection;
  let pawMesh=null,pawIndices=null;
  function actualPawContact(){
    const c=hooks.catRig,proof=c?.firstPressProof?.();if(!c?.toe||!c.group||!proof)return {contact:false,reason:'no actual first paw/cloth proof'};c.group.updateMatrixWorld(true);
    // Exact projection by the native calibrated paw and current rendered
    // cloth. A toe bone height or proximity alone never grants pressing.
    const current=proof.amount===live.pawPressAmount&&proof.rootShift<1e-9&&proof.contact===true&&proof.penetrationArea<=1e-12;
    const toe=c.toe.getWorldPosition(new T.Vector3());
    if(!pawMesh){c.group.traverse(o=>{if(o.isSkinnedMesh)pawMesh=o});if(!pawMesh)return {contact:false,reason:'native skin absent'};
      const ids=new Set(pawMesh.skeleton.bones.map((b,i)=>/frontToeL|frontFootL/.test(b.name)?i:-1).filter(i=>i>=0)),ix=pawMesh.geometry.attributes.skinIndex,w=pawMesh.geometry.attributes.skinWeight;pawIndices=[];
      for(let i=0;i<ix.count;i++){let a=[ix.getX(i),ix.getY(i),ix.getZ(i),ix.getW(i)],b=[w.getX(i),w.getY(i),w.getZ(i),w.getW(i)];if(a.reduce((n,k,j)=>n+(ids.has(k)?b[j]:0),0)>.5)pawIndices.push(i)}
    }
    pawMesh.skeleton.update();let min=Infinity,v=new T.Vector3(),patch=new T.Box3();const floor=Story.floorHeight([-3.79,.386]);
    for(let i of pawIndices){pawMesh.getVertexPosition(i,v);v.applyMatrix4(pawMesh.matrixWorld);if(v.distanceTo(toe)<.07){min=Math.min(min,v.y);if(v.y<floor+.033)patch.expandByPoint(v);}}
    // Preserve actual skin-based obstruction protection for all six actors.
    let obstruction=null;if(!patch.isEmpty())for(const id of Story.ids){if(live.game.out[id])continue;let a=live.actors[id].p,dx=Math.max(patch.min.x-a[0],0,a[0]-patch.max.x),dz=Math.max(patch.min.z-a[1],0,a[1]-patch.max.z);if(Math.hypot(dx,dz)<L.SCALE.walkRadius){obstruction=id;break;}}
    live.pawAudit={...proof,min,box:[patch.min.toArray(),patch.max.toArray()],obstruction,contact:current&&!obstruction};return live.pawAudit;
  }


const assert=(await import('node:assert/strict')).default,cloth=root.getObjectByName('sofaBlueGrayDrapedWovenThrow');
const collider=EP01PhysicalSpace.staticClothClearance(T,cloth.parent.children.filter(o=>o===cloth||o.name==='sofaWovenThrowBoundHem'));assert.equal(cloth.userData.physicalDrape.rugContact,true);
const logs=[],contactRows={},routeRows=[],progress={frames:0,maxBodyStep:0,maxShaftStep:0,clothCrossings:0,shaftCrossings:0};
const callbackStats={},uuids={spool:V.spool.uuid,chip:V.chipGroups[0].uuid};
const live=new EP01FirstLive.FirstLive({clothClear:(p,r,from)=>collider.clear(p,r,from),contact:(id,target,side)=>{const e=V.auditContact(id,target,side),k=id+':'+(live.hands[id]?.action||'probe'),r=callbackStats[k]||={count:0,max:0,rejected:0};r.count++;r.max=Math.max(e,r.max);if(e>.002)r.rejected++;return e;},visible:actualVisible,reflection:actualReflection,pawContact:actualPawContact,handoffSolid:(from,to,target,tag)=>{const M=EP01MechanicalContact;if(!M)return false;for(const id of [from,to]){const r=M.check(T,V.stage,V.cast,V.actors[id],target,'R');if(!r.ok){live.lastBlock={tag,id,...r};return false;}}return true;},hand:(id,side)=>V.cast.handWorld(V.actors[id],side)?.toArray()});
function render(){const q=live.sample();V.render(q);if(hooks.robot){const p=EP01Space.robotPosition(q.t),motion=EP01Space.robotPose?.(q.t);hooks.robot.position.set(p[0],Story.floorHeight(p),p[1]);hooks.robot.rotation.y=motion?.yaw||0;if(hooks.robotBrush)hooks.robotBrush.rotation.y=q.t*9;}root.updateMatrixWorld(true,true);assert.equal(V.spool.uuid,uuids.spool);assert.equal(V.chipGroups[0].uuid,uuids.chip);}
function act(id,op,want=true,opt={}){let r=live.request(id,op,opt);render();if(r.ok&&r.pending)r=live.afterRender();else live.afterRender();if(r.ok){render();live.afterRender();}const row={id,op,ok:r.ok,message:live.message,t:live.game.elapsed,spool:live.spool.p,chip:live.first.state};logs.push(row);console.error(JSON.stringify(row));if(want!==null)assert.equal(r.ok,want,JSON.stringify(row));return r;}
const dist=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
function step(dt=.075){const p=Object.fromEntries(Story.ids.map(id=>[id,live.actors[id].p.slice()])),shaft=live.spool.p.slice();live.tick(dt);render();live.afterRender();progress.frames++;for(const id of Story.ids){const v=live.actors[id].p;progress.maxBodyStep=Math.max(progress.maxBodyStep,dist(p[id],v));if(!collider.clear(v,EP01Space.personRadius,p[id]))progress.clothCrossings++;}if(!collider.clear(live.spool.p,.023,shaft))progress.shaftCrossings++;progress.maxShaftStep=Math.max(progress.maxShaftStep,dist(shaft,live.spool.p));for(const [id,h] of Object.entries(live.hands)){if(!h.target?.length)continue;const actualTarget=live.spool.holder===id?live.transportGrip(id):h.target,e=V.auditContact(id,actualTarget,h.hand||'R'),k=id+':'+h.action,r=contactRows[k]||={count:0,max:0};r.count++;r.max=Math.max(e,r.max);}
if(progress.frames%200===0){console.error('frame',progress.frames,live.game.elapsed,live.message);fs.writeFileSync(path.join(out,'live-progress.json'),JSON.stringify({progress,logs,contactRows,callbackStats,uuids,routeRows},null,2));}assert(live.resourceAudit().ok);assert(!progress.clothCrossings&&!progress.shaftCrossings);}
function tick(s){for(let i=0;i<Math.ceil(s/.075);i++)step(.075);}
function wait(ids,s=200){let n=0;for(;n<Math.ceil(s/.075);n++){step();if(ids.every(id=>!live.actors[id].path.length&&!live.actors[id].moving)&&(!ids.includes(live.spool.holder)||live.spool.dockYaw==null))break;}assert(n<Math.ceil(s/.075),JSON.stringify(ids.map(id=>live.actors[id].routeOutcome)));}
function move(id,op,limit=200,want=true){const r=live.moveTo(id,op);render();const row={id,op,ok:r.ok,t:live.game.elapsed,message:live.message,goal:live.actors[id].routeOutcome};logs.push(row);console.error(JSON.stringify(row));if(want!==null)assert.equal(r.ok,want,live.message);if(r.ok){wait([id],limit);routeRows.push({id,op,outcome:live.actors[id].routeOutcome});if(want===true)assert.equal(live.actors[id].routeOutcome.status,'arrived',JSON.stringify(live.actors[id].routeOutcome));}return r;}
try{
if(process.env.LOCAL==='1'){live.reset('local');render();}else{live.reset('full');render();tick(10.1);act('aye','gripAxle');tick(1.2);move('aye','dockSofa',190);act('aye','release');if(dist(live.actors.aye.p,(Story.liveAt||Story.at)('aye',71).p)>.004)move('aye','sofa',20);
const pos=Object.fromEntries(Story.ids.map(id=>[id,id==='lin'?[-3.825,.438]:(Story.liveAt||Story.at)(id,71).p]));const list=['cheng','chen','zhou','ji','lin'];for(const id of list){if(dist(live.actors[id].p,pos[id])<.006)continue;const r=live.moveTo(id,'sofa');assert(r.ok,id+live.message);tick(3);}wait(list,190);for(let tries=0;tries<3;tries++){const missed=list.filter(id=>dist(live.actors[id].p,pos[id])>=.008);if(!missed.length)break;for(const id of missed)move(id,'sofa',190,null);}assert(list.every(id=>dist(live.actors[id].p,pos[id])<.008));}
act('aye','lift');act('cheng','reshape');tick(4.2);assert(live.formed);act('cheng','flip');tick(3);act('cheng','sight');act('cheng','skillStop');for(const id of ['chen','zhou','ji'])act(id,'hold');move('cheng','reflector',10);act('cheng','light');for(let i=0;i<30&&!live.pawPressed;i++)tick(2);assert(live.pawPressed,'actual V37 paw did not qualify');act('aye','probeIn');tick(3);act('aye','probeBack');tick(3);act('aye','loadIn');tick(4);act('aye','loadBack');tick(3);for(const id of ['chen','zhou','ji'])act(id,'release');move('cheng','green',70);
if(!act('aye','gripAxle',null).ok){move('aye','axle',12);act('aye','gripAxle');}tick(2);move('aye','green',190);act('aye','release');move('aye','chip',15);act('aye','takeChip');move('zhou','green',190);move('aye','green',15);move('zhou','meetChip',15);act('aye','passChip',true,{to:'zhou'});tick(.7);assert.equal(live.first.owner,'zhou');move('zhou','slot',15);act('zhou','deposit');tick(.7);assert.deepEqual(live.game.getState().chips,[true,false,false]);
fs.writeFileSync(path.join(out,'first-full-native.json'),JSON.stringify({scope:'actual native R23 complete room, V37 cat, authored shared actor, actual native hand/contact/optical callbacks and public controller; no raster',progress,logs,contactRows,callbackStats,uuids,routeRows,final:live.snapshot(),spoolUUID:V.spool.uuid,chipUUID:V.chipGroups[0].uuid},null,2));
}catch(e){fs.writeFileSync(path.join(out,'first-full-failure.json'),JSON.stringify({error:String(e),progress,logs,contactRows,callbackStats,uuids,routeRows,state:live.snapshot(),paw:live.pawAudit},null,2));throw e;}
