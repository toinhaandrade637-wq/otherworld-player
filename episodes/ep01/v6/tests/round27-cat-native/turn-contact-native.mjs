import crypto from 'node:crypto';
import fs from 'node:fs';import path from 'node:path';import {createRequire} from 'node:module';import {pathToFileURL} from 'node:url';
const require=createRequire(import.meta.url),work=path.dirname(new URL(import.meta.url).pathname),repo=path.resolve(process.argv[2]||'.'),base=path.join(repo,'episodes/ep01/v6');
const T=await import(pathToFileURL(path.join(base,'src/vendor/three.module.min.js')).href);
const D=require(path.join(base,'src/story.js'));globalThis.EP01Story=D;globalThis.EP01PawContact=require(path.join(base,'src/paw-contact.js'));globalThis.self=globalThis;globalThis.location={search:process.env.CAT_QUERY||'?catGait=route&catTerrain=footprint'};
globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}});const fallbackFetch=globalThis.fetch;globalThis.fetch=async url=>String(url).startsWith('assets/models/')?new Response(fs.readFileSync(path.join(base,'assets/models',String(url).split('/').at(-1)))):fallbackFetch(url);
// Public checkout loader. Candidate module is isolated without editing checkout.
const originalName='rigged-cat-short-hair-v37-route-terrain-candidate.js',supportName='cat-retarget-support-route-terrain-cache.js',oldSupport='cat-retarget-support-route-terrain.js';
const vendor=path.join(base,'src/vendor'),rigFile=path.join(vendor,originalName),sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const original=fs.readFileSync(rigFile,'utf8').replace("from './"+supportName+"'","from './"+oldSupport+"'").replace('terrainComputeCacheStats:()=>walkSupport.cacheStats(),','');
if(sha(original)!=='e62a34559305161a4b98bc10069400572f4b293642e8b41f011efe34d9b9816e')throw Error('baseline rig differs from published R20; re-audit');
const supportPath=process.env.CANDIDATE_SUPPORT||path.join(vendor,supportName);
const supportSource=fs.readFileSync(supportPath,'utf8');
if(sha(supportSource)!=='ed1746d01c3eaf714be531cd563aa9dfeba2ba5712cdc5fcf7974cd6f56d9c09')throw Error('unexpected candidate support bytes');
function absoluteImports(s){return s.replace(/from '(\.\/[^']+)'/g,(_,p)=>"from '"+pathToFileURL(path.join(vendor,p)).href+"'")}
const asData=s=>'data:text/javascript;base64,'+Buffer.from(s).toString('base64');
const supportModule=asData(absoluteImports(supportSource)),candidateSource=original.replace("from './"+oldSupport+"'","from './"+supportName+"'").replace('walkProof:()=>walkSupport.proof(),','walkProof:()=>walkSupport.proof(),terrainComputeCacheStats:()=>walkSupport.cacheStats(),');
const candidateResolved=absoluteImports(candidateSource).replace(pathToFileURL(path.join(vendor,supportName)).href,supportModule);
async function load(variant){
 const turnSource=fs.readFileSync(path.join(work,'candidate/rigged-cat-short-hair-v37-turn-support-candidate.js'),'utf8');const {loadCat}=await import(variant==='candidate'?asData(absoluteImports(turnSource)):pathToFileURL(path.join(vendor,'rigged-cat-short-hair-v37-paper-candidate.js')).href);
 const rig=(await loadCat()).build(T);globalThis.window=globalThis;
 if(!globalThis.EP01TabbyDomestic)for(const f of ['tabby-whiskers.js','tabby-life.js','tabby-guard.js','tabby-domestic.js'])await import(pathToFileURL(path.join(base,'src',f)).href);
 globalThis.EP01TabbyDomestic.apply(T,{hooks:{catRig:rig}});rig.setRouteGaitEnabled?.(true);rig.setRouteTerrainEnabled?.(true);return rig;
}
const A=await load('pristine'),B=await load('candidate'),P=new T.Vector3(),sides=['frontL','frontR','rearL','rearR'];
function make(C){let m;C.group.traverse(o=>{if(o.isSkinnedMesh&&(!m||o.geometry.attributes.position.count>m.geometry.attributes.position.count))m=o});const g=m.geometry,ix=g.attributes.skinIndex,w=g.attributes.skinWeight,ixg=g.index;let sets={};for(const side of sides){const pre=side.slice(0,-1),tag=side.at(-1),names=[pre+'Foot'+tag,pre+'Toe'+tag],ids=new Set(m.skeleton.bones.map((b,i)=>names.includes(b.name)?i:-1).filter(i=>i>=0)),selected=new Uint8Array(ix.count),all=new Set();for(let i=0;i<ix.count;i++){let a=[ix.getX(i),ix.getY(i),ix.getZ(i),ix.getW(i)],b=[w.getX(i),w.getY(i),w.getZ(i),w.getW(i)];if(a.reduce((n,k,j)=>n+(ids.has(k)?b[j]:0),0)>.5)selected[i]=1}
 for(let k=0,n=ixg?ixg.count:ix.count;k+2<n;k+=3){let a=ixg?ixg.getX(k):k,b=ixg?ixg.getX(k+1):k+1,c=ixg?ixg.getX(k+2):k+2;if(selected[a]||selected[b]||selected[c]){all.add(a);all.add(b);all.add(c)}}sets[side]={indices:[...all],toe:C.bones[names[1]],ankle:C.bones[names[0]]};}return{C,m,sets}}
const aa=make(A),bb=make(B);
function measure(R,floor){R.C.group.updateMatrixWorld(true);R.m.skeleton.update();const o={};for(const [id,{indices,toe,ankle}] of Object.entries(R.sets)){let gap=Infinity,point=null;for(let i of indices){R.m.getVertexPosition(i,P);P.applyMatrix4(R.m.matrixWorld);let g=P.y-floor([P.x,P.z]);if(g<gap){gap=g;point=P.toArray()}}o[id]={gap,point,toe:toe.getWorldPosition(new T.Vector3()).toArray(),ankle:ankle.getWorldPosition(new T.Vector3()).toArray(),ankleQ:ankle.getWorldQuaternion(new T.Quaternion()).toArray()};}return o;}
function run(R,q,floor=D.floorHeight){if(q.cat.p){R.C.group.position.set(q.cat.p[0],floor(q.cat.p),q.cat.p[1]);R.C.group.rotation.y=q.cat.yaw}R.C.update(q,null,floor);return measure(R,floor);}
if(process.env.DIAG==='1'){const rig=aa.C;console.log('preview',rig.previewNativeClip('idle',0));console.log(JSON.stringify(measure(aa,()=>0),null,2));console.log('walk duration',rig.previewNativeClip('walk',0));for(let t of [0,.15,.3,.45,.58]){rig.previewNativeClip('walk',t);console.log('walk',t,JSON.stringify(measure(aa,()=>0)));}console.log('bones');for(const [n,b] of Object.entries(A.bones))if(/(front|rear|clavicle)/.test(n))console.log(n,b.parent.name,b.position.toArray(),b.getWorldPosition(new T.Vector3()).toArray());process.exit()}


globalThis.THREE=T; globalThis.window=globalThis;
globalThis.document={createElement:()=>({width:1,height:1,getContext:()=>new Proxy({createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),measureText:()=>({width:10}),createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}})},{get:(o,k)=>o[k]||(()=>{})})})};
const rootPath=path.join(work,'../otherworld-player');
require(path.join(repo,'episodes/ep07/v38/src/characters.js'));
const src=path.join(base,'src'),loadJS=n=>require(path.join(src,n+'.js'));
const L=loadJS('layout');globalThis.EP01Space=loadJS('space');globalThis.EP01FirstLive=loadJS('first-live');globalThis.EP01ActorRealism=loadJS('actor-realism');globalThis.EP01DirectorEvidence=loadJS('director-evidence');globalThis.EP01ShoeFit=loadJS('shoe-fit');
for(const n of ['director-wrapper','pencil-sketch','shoulder-contact','director-assist-belt','shoe-return-pose-data','shoe-return-view','second-view','third-view','stage-view'])if(fs.existsSync(path.join(src,n+'.js')))loadJS(n);
const root=new T.Group(),people=new T.Group(),cast=EP07Characters.create(T);root.add(people);
for(const id of D.ids){let a=cast.make(id,people);a.userData.characterId=id;a.scale.setScalar(.030/cast.profile(id).height);}
const rig=process.env.BASE==='1'?A:B;root.add(rig.group);
const rug=new T.Mesh(new T.PlaneGeometry(8.45,4.95),new T.MeshBasicMaterial({side:T.DoubleSide}));rug.name='rug';rug.rotation.x=-Math.PI/2;rug.position.set(-.6,.006,.4);root.add(rug);
const TX=new Proxy({}, {get:(o,k)=>o[k]||(o[k]=new T.Texture({width:512,height:512}))}),world={root,hooks:{cast,people,cat:rig.group,catRig:rig}};
globalThis.EP01={world};
const V=EP01StageView.create(T,L,D,world,TX);V.thirdView.bind(V,world);

// Same public scene/stage and the real cat V37 geometry, but no WebGL.
// A baseline rig and candidate share actual actor/prop staging only;
// each swap uses its own independently loaded skinned cat.
const metrics=[];
function use(R,q){const next=R.C;root.remove(world.hooks.cat);root.add(next.group);world.hooks.cat=next.group;world.hooks.catRig=next;V.render(q);root.updateMatrixWorld(true,true);R.m.skeleton.update();const points=new Float64Array(R.m.geometry.attributes.position.count*3);for(let i=0;i<R.m.geometry.attributes.position.count;i++)R.m.getVertexPosition(i,P).applyMatrix4(R.m.matrixWorld).toArray(points,i*3);return{points,bones:Array.from(R.m.skeleton.boneMatrices),root:next.group.position.toArray(),quaternion:next.group.quaternion.toArray(),proof:{first:next.firstPressProof(),paper:next.paperPressProof(),third:next.pressProof()},walk:next.walkProof()};}
function diff(a,b){let vertices=0,bones=0;for(let i=0;i<a.points.length;i+=3)vertices=Math.max(vertices,Math.hypot(a.points[i]-b.points[i],a.points[i+1]-b.points[i+1],a.points[i+2]-b.points[i+2]));for(let i=0;i<a.bones.length;i++)bones=Math.max(bones,Math.abs(a.bones[i]-b.bones[i]));return{vertices,bones,root:Math.hypot(...a.root.map((x,i)=>x-b.root[i])),quat:Math.hypot(...a.quaternion.map((x,i)=>x-b.quaternion[i]))}}
A.setRouteGaitEnabled?.(false);B.setRouteGaitEnabled?.(false);
for(const t of [-21,-17,-10,-1,0,35,40,81.19,87.9,88,118,402.9,403,406.59,409.41,470,478.49,478.5,480.2,480.8,481.4,495,535,536,1391,1608.8,1610.7,1613,1626.8]){
 const q=D.sample(t),a=use(aa,q),b=use(bb,q);metrics.push({test:'default exact',t,diff:diff(a,b),old:a.proof,new:b.proof});}
A.setRouteGaitEnabled?.(true);B.setRouteGaitEnabled?.(true);A.setRouteTerrainEnabled?.(true);
// R15 route-only still uses its original separate module. The new
// terrain module is selected only by both explicit flags in integration.
B.setRouteTerrainEnabled?.(true);
for(const [l,t] of [[87.9,88],[87.9,118],[478.45,478.5],[478.45,480.2],[478.45,480.8],[478.45,481.4],[535.95,536],[535.95,1391],[535.95,1613]]){
 use(aa,D.sample(l));const a=use(aa,D.sample(t));use(bb,D.sample(l));const b=use(bb,D.sample(t));metrics.push({test:'enter actual contact after candidate walk',from:l,t,diff:diff(a,b),old:a.proof,new:b.proof});
}
// Determinism under forward/backward seeking on the actual moving path.
for(const t of [35.22,55.25,85.65,404.75,408.4,450.55,477.95,500.25,534.8]){
 const q=D.sample(t),a=use(bb,q);for(const from of [118,480.8,535.95,1613,35.41])use(bb,D.sample(from));const b=use(bb,q);metrics.push({test:'seek deterministic',t,diff:diff(a,b)});
}
// Explicitly restore from the modified turn into original contact and route
// poses. The native old support must regain ownership without residual IK.
for(const t of [406.59,409.41,87.9,118,480.8,535.95,536,1391,1613]){
 use(aa,D.sample(408.25));const a=use(aa,D.sample(t));use(bb,D.sample(408.25));const b=use(bb,D.sample(t));
 metrics.push({test:'after actual turn seek',from:408.25,t,diff:diff(a,b),old:a.proof,new:b.proof});
}
console.log(JSON.stringify(metrics,null,2));for(const x of metrics)if(x.test!=='seek deterministic'&&(Object.values(x.diff).some(Boolean)||JSON.stringify(x.old)!==JSON.stringify(x.new)))process.exitCode=2;
