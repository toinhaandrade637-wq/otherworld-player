// Portable exact EP01 optional terrain selector/provenance test.
// Run from repository root: node path/to/loader-contract.mjs .
import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';import vm from 'node:vm';import assert from 'node:assert/strict';
const repo=path.resolve(process.argv[2]||'.'),ep=path.join(repo,'episodes/ep01/v6'),read=n=>fs.readFileSync(path.join(ep,n)),sha=b=>crypto.createHash('sha256').update(b).digest('hex');
// R19 uses one forearm solver for all three rigs. Default and route-only
// modules must never be modified merely to activate the terrain candidate.
const preserved={
 'src/vendor/rigged-cat-short-hair-v37-paper-candidate.js':'f419c3fbbf8bd3333e417a80aa9d21726ee763296dde1421ca91ac2610bfac92',
 'src/vendor/cat-retarget-support.js':'643642a47cd301c90d623ac875b4a7871140aaa3b0c95ce04b91b3f26c6afc15',
 'src/vendor/cat-retarget-transport.js':'3c10fc57f3d13bd5cbbbfe60c5b26dca3f52595f09ec8179adf800ce6f57e935',
 'src/vendor/rigged-cat-short-hair-v37-route-gait-candidate.js':'072a86d8e992eaf895cedc953eea8a9a421f446b99f1292cde7d3633826201ca',
 'src/vendor/cat-retarget-support-route-gait.js':'0fed822d5dc236b2bc595712f8dbbc85f7eca65c9e6d031f5259c61b56bb5840'
};for(const [n,h] of Object.entries(preserved))assert.equal(sha(read(n)),h,`existing default/route module changed: ${n}`);
const newRig='rigged-cat-short-hair-v37-route-terrain-candidate.js',newSupport='cat-retarget-support-route-terrain.js',newCache='cat-retarget-support-route-terrain-cache.js',newHashes={};for(const n of [newRig,newSupport,newCache])newHashes[n]=sha(read('src/vendor/'+n));
assert.equal(newHashes[newRig],'68d97ad19dead567758066ff073a658b984f299a3fb0ce9f93a9fd73f58d8eca');assert.equal(newHashes[newSupport],'ee0ad6c3186afd2a58f84007b01a99bedafb3fb9449ff345e8458c6215ebbeca');
const rig=read('src/vendor/'+newRig).toString();assert.equal(newHashes[newCache],'ed1746d01c3eaf714be531cd563aa9dfeba2ba5712cdc5fcf7974cd6f56d9c09');assert.match(rig,/from '\.\/cat-retarget-support-route-terrain-cache\.js'/);assert.match(rig,/from '\.\/cat-retarget-transport\.js'/);
const source=read('src/main.js').toString(),match=source.match(/const catShape=(.+?);\n\s*const useRouteGait=(.+?);\n\s*const useRouteTerrain=(.+?);\n\s*async function loadRiggedCat\(\)\{return await \(await import\((.+?)\)\)\.loadCat\(\);\}/);assert.ok(match,'actual production selector expression not found');
const oldDefault='./vendor/rigged-cat-short-hair-v37-paper-candidate.js?v=V37-f419c3fbbf8b',oldRoute='./vendor/rigged-cat-short-hair-v37-route-gait-candidate.js?v=route-072a86d8e992',legacy='./vendor/rigged-cat.js?v=20261229-physical8-r8-cat',terrain=`./vendor/${newRig}?v=terrain-v8-cache-${newHashes[newRig].slice(0,12)}`;
const tests=['','?catTerrain=footprint','?catGait=route','?catGait=route&catTerrain=','?catGait=route&catTerrain=footprint','?catGait=route&catTerrain=Footprint','?catShape=legacy&catGait=route&catTerrain=footprint','?catShape=legacy','?catCoat=dark','?catCoat=dark&catGait=route','?catCoat=dark&catGait=route&catTerrain=footprint','?catGait=Route&catTerrain=footprint','?catGait=route&catTerrain=other','?catGait=route&catTerrain=footprint&catShape=short','?bootOverlap=1&catGait=route&catTerrain=footprint','?catGait=route&catTerrain=&catTerrain=footprint'];
const cases=tests.map(search=>{const selected=vm.runInNewContext(`const catShape=${match[1]};const useRouteGait=${match[2]};const useRouteTerrain=${match[3]};${match[4]}`,{URLSearchParams,location:{search}}),q=new URLSearchParams(search),expected=q.get('catShape')==='legacy'?legacy:q.get('catGait')!=='route'?oldDefault:q.get('catTerrain')==='footprint'?terrain:oldRoute;assert.equal(selected,expected,search);return{search,selected,expected};});
console.log(JSON.stringify({scope:'Actual current production selector expression in Node VM; no browser execution. R21 default, route and optional terrain cache module hashes, current dark coat independent.',preserved,newHashes,cases},null,2));
