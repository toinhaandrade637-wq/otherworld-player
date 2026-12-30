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
const A=await load('pristine'),B=await load('candidate');
function inspect(r){let skin,guard; r.group.traverse(o=>{if(o.isSkinnedMesh)skin=o;if(o.name==='A29 | skinned guard coat')guard=o});return{coat:r.group.userData.domesticCoat,skinKey:skin.material.customProgramCacheKey(),guardKey:guard.material.customProgramCacheKey(),guardGeometryCount:guard.geometry.instanceCount,skinPositionCount:skin.geometry.attributes.position.count,rootScale:r.group.scale.toArray()}}
const a=inspect(A),b=inspect(B);if(JSON.stringify(a)!==JSON.stringify(b))process.exitCode=2;console.log(JSON.stringify({scope:'Actual full R20 model and applied coat material/guard handles, headless image decoder; no shader execution or visual claim',query:globalThis.location.search,old:a,candidate:b,exact:JSON.stringify(a)===JSON.stringify(b)},null,2));
