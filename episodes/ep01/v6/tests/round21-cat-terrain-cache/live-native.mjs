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
 const {loadCat}=await import(asData(variant==='candidate'?candidateResolved:absoluteImports(original)));
 const rig=(await loadCat()).build(T);globalThis.window=globalThis;
 if(!globalThis.EP01TabbyDomestic)for(const f of ['tabby-whiskers.js','tabby-life.js','tabby-guard.js','tabby-domestic.js'])await import(pathToFileURL(path.join(base,'src',f)).href);
 globalThis.EP01TabbyDomestic.apply(T,{hooks:{catRig:rig}});rig.setRouteGaitEnabled(true);rig.setRouteTerrainEnabled(true);return rig;
}
const A=await load('pristine'),B=await load('candidate'),P=new T.Vector3(),sides=['frontL','frontR','rearL','rearR'];
function make(C){let m;C.group.traverse(o=>{if(o.isSkinnedMesh&&(!m||o.geometry.attributes.position.count>m.geometry.attributes.position.count))m=o});const g=m.geometry,ix=g.attributes.skinIndex,w=g.attributes.skinWeight,ixg=g.index;let sets={};for(const side of sides){const pre=side.slice(0,-1),tag=side.at(-1),names=[pre+'Foot'+tag,pre+'Toe'+tag],ids=new Set(m.skeleton.bones.map((b,i)=>names.includes(b.name)?i:-1).filter(i=>i>=0)),selected=new Uint8Array(ix.count),all=new Set();for(let i=0;i<ix.count;i++){let a=[ix.getX(i),ix.getY(i),ix.getZ(i),ix.getW(i)],b=[w.getX(i),w.getY(i),w.getZ(i),w.getW(i)];if(a.reduce((n,k,j)=>n+(ids.has(k)?b[j]:0),0)>.5)selected[i]=1}
 for(let k=0,n=ixg?ixg.count:ix.count;k+2<n;k+=3){let a=ixg?ixg.getX(k):k,b=ixg?ixg.getX(k+1):k+1,c=ixg?ixg.getX(k+2):k+2;if(selected[a]||selected[b]||selected[c]){all.add(a);all.add(b);all.add(c)}}sets[side]={indices:[...all],toe:C.bones[names[1]],ankle:C.bones[names[0]]};}return{C,m,sets}}
const aa=make(A),bb=make(B);
function measure(R,floor){R.C.group.updateMatrixWorld(true);R.m.skeleton.update();const o={};for(const [id,{indices,toe,ankle}] of Object.entries(R.sets)){let gap=Infinity,point=null;for(let i of indices){R.m.getVertexPosition(i,P);P.applyMatrix4(R.m.matrixWorld);let g=P.y-floor([P.x,P.z]);if(g<gap){gap=g;point=P.toArray()}}o[id]={gap,point,toe:toe.getWorldPosition(new T.Vector3()).toArray(),ankle:ankle.getWorldPosition(new T.Vector3()).toArray(),ankleQ:ankle.getWorldQuaternion(new T.Quaternion()).toArray()};}return o;}
function run(R,q,floor=D.floorHeight){if(q.cat.p){R.C.group.position.set(q.cat.p[0],floor(q.cat.p),q.cat.p[1]);R.C.group.rotation.y=q.cat.yaw}R.C.update(q,null,floor);return measure(R,floor);}
if(process.env.DIAG==='1'){const rig=aa.C;console.log('preview',rig.previewNativeClip('idle',0));console.log(JSON.stringify(measure(aa,()=>0),null,2));console.log('walk duration',rig.previewNativeClip('walk',0));for(let t of [0,.15,.3,.45,.58]){rig.previewNativeClip('walk',t);console.log('walk',t,JSON.stringify(measure(aa,()=>0)));}console.log('bones');for(const [n,b] of Object.entries(A.bones))if(/(front|rear|clavicle)/.test(n))console.log(n,b.parent.name,b.position.toArray(),b.getWorldPosition(new T.Vector3()).toArray());process.exit()}


import assert from 'node:assert/strict';
function snap(R,q){run(R,q);R.C.group.updateMatrixWorld(true);R.m.skeleton.update();const n=R.m.geometry.attributes.position.count,verts=new Float64Array(n*3);for(let i=0;i<n;i++)R.m.getVertexPosition(i,P).applyMatrix4(R.m.matrixWorld).toArray(verts,i*3);return{verts,bones:Array.from(R.m.skeleton.boneMatrices),root:R.C.group.position.toArray(),quat:R.C.group.quaternion.toArray(),hasGait:!!R.C.walkProof()?.gait};}
function max(a,b){let d=0;for(let i=0;i<a.length;i++)d=Math.max(d,Math.abs(a[i]-b[i]));return d;}
const cases=[];for(const t of [35.41,47.75,87.9,404.75,408.4,450.55,477.95,500.25,534.8]){const c=D.catAt(t);assert.ok(c.moving);const prev={t,cat:c,paw:0};run(aa,prev);run(bb,prev);for(const delta of [0,.072]){const q={t,cat:{...c,p:[c.p[0]+delta,c.p[1]]},live:{},paw:0},a=snap(aa,q),b=snap(bb,q);const row={t,delta,vertices:max(a.verts,b.verts),bones:max(a.bones,b.bones),root:max(a.root,b.root),quat:max(a.quat,b.quat),hasGait:b.hasGait};assert.ok(!row.hasGait&&row.vertices===0&&row.bones===0&&row.root===0&&row.quat===0);cases.push(row);}}
console.log(JSON.stringify({scope:'actual V37 native skinned geometry, route flag enabled, explicit live state rejects gait even at matching story pose, exact R20 terrain baseline versus cache after route movement',cases},null,2));
