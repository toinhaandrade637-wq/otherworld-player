import fs from 'node:fs';import path from 'node:path';import {pathToFileURL} from 'node:url';import assert from 'node:assert/strict';import crypto from 'node:crypto';
const d=path.dirname(new URL(import.meta.url).pathname),base=path.join(d,'base/episodes/ep01/v6/src'),cand=path.join(d,'candidate/episodes/ep01/v6/src'),manifest=JSON.parse(fs.readFileSync(path.join(d,'cache-shas.json'),'utf8')),H=s=>crypto.createHash('sha256').update(s).digest('hex');
const main=fs.readFileSync(path.join(cand,'main.js'),'utf8'),oldMain=fs.readFileSync(path.join(base,'main.js'),'utf8');
assert.equal(H(fs.readFileSync(path.join(cand,'vendor/cat-retarget-transport.js'))),manifest.transportSHA256);
let restore=main,mods=[];
for(const [name,p] of Object.entries(manifest.loaders)){
 const prior=fs.readFileSync(path.join(base,'vendor',name),'utf8'),after=fs.readFileSync(path.join(cand,'vendor',name),'utf8');
 assert.equal(H(prior),p.before);assert.equal(H(after),p.after);assert.equal(after.replace("'./cat-retarget-transport.js?v="+manifest.transportSHA256.slice(0,12)+"'","'./cat-retarget-transport.js'"),prior);
 restore=restore.replace(p.after.slice(0,12),p.before.slice(0,12));const mod=await import(pathToFileURL(path.join(cand,'vendor',name)).href+'?v='+p.after.slice(0,12));assert.equal(typeof mod.loadCat,'function');mods.push({name,sha:p.after,imported:true});
}
assert.equal(restore,oldMain);assert.equal(H(main),manifest.mainAfterSHA256);
const select=main.slice(main.indexOf('  const catShape='),main.indexOf('  // Opt-in network scheduling')).replace(/  \/\/ Transport callbacks[\s\S]*?  async function loadRiggedCat\(/,'  async function loadRiggedCat(').replace('import(','fakeImport(');
assert(select.includes('const useTurnGait'));let results=[];
for(const [query,expect,callback] of [['','paper',true],['?catProgress=0','paper',false],['?catGait=route','route-gait',true],['?catGait=route&catTerrain=footprint','route-terrain',true],['?catGait=turn','turn-support',true],['?catShape=legacy','legacy',false],['?catShape=legacy&catGait=route&catTerrain=footprint','legacy',false]]){
 let got;const fakeImport=async u=>({loadCat:async cb=>{got={u,callback:typeof cb==='function'};return true;}}),fn=new Function('location','fakeImport','catBootProgress',select+';return loadRiggedCat;')({search:query},fakeImport,()=>{});await fn();
 let name=expect==='legacy'?'rigged-cat.js':'rigged-cat-short-hair-v37-'+expect+'-candidate.js';assert(got.u.includes(name));assert.equal(got.callback,callback);if(expect!=='legacy')assert(got.u.endsWith(manifest.loaders[name].after.slice(0,12)));results.push({query,...got});
}
console.log(JSON.stringify({scope:'Exact merged four loader source cache-only version import contract; native query-versioned module imports resolve actual transport export, source restoration exact, actual current main selector tested in lightweight fake loader fixture; no browser or GPU.',transport:manifest.transportSHA256,mods,results},null,2));
