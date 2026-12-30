// Portable exact EP01 optional terrain selector/provenance test.
// Run from repository root: node path/to/loader-contract.mjs .
import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';import vm from 'node:vm';import assert from 'node:assert/strict';
const repo=path.resolve(process.argv[2]||'.'),ep=path.join(repo,'episodes/ep01/v6'),read=n=>fs.readFileSync(path.join(ep,n)),sha=b=>crypto.createHash('sha256').update(b).digest('hex');
// Preserved public R15/R16/R17 module hashes; default and route-only
// modules must never be modified merely to activate the terrain candidate.
const preserved={
 'src/vendor/rigged-cat-short-hair-v37-paper-candidate.js':'b97af2fc6c3b108793fb19d5fbdbf314db7f6f9eec3184f2e546dc4debb63967',
 'src/vendor/cat-retarget-support.js':'643642a47cd301c90d623ac875b4a7871140aaa3b0c95ce04b91b3f26c6afc15',
 'src/vendor/cat-retarget-transport.js':'3c10fc57f3d13bd5cbbbfe60c5b26dca3f52595f09ec8179adf800ce6f57e935',
 'src/vendor/rigged-cat-short-hair-v37-route-gait-candidate.js':'c78505cb14ded20a0866317a06ed1009b38cd3455e0a9b3ef90dc5270475b740',
 'src/vendor/cat-retarget-support-route-gait.js':'0fed822d5dc236b2bc595712f8dbbc85f7eca65c9e6d031f5259c61b56bb5840'
};for(const [n,h] of Object.entries(preserved))assert.equal(sha(read(n)),h,`existing default/route module changed: ${n}`);
const newRig='rigged-cat-short-hair-v37-route-terrain-candidate.js',newSupport='cat-retarget-support-route-terrain.js',newHashes={};for(const n of [newRig,newSupport])newHashes[n]=sha(read('src/vendor/'+n));
assert.equal(newHashes[newRig],'ae02a45f1bd87b350d3dc3160c4d1554d372c61f1ed0b933f7352045728eabd1');assert.equal(newHashes[newSupport],'ee0ad6c3186afd2a58f84007b01a99bedafb3fb9449ff345e8458c6215ebbeca');
const rig=read('src/vendor/'+newRig).toString();assert.match(rig,/from '\.\/cat-retarget-support-route-terrain\.js'/);assert.match(rig,/from '\.\/cat-retarget-transport\.js'/);
const source=read('src/main.js').toString(),match=source.match(/const catShape=(.+?);\n\s*const useRouteGait=(.+?);\n\s*const useRouteTerrain=(.+?);\n\s*async function loadRiggedCat\(\)\{return await \(await import\((.+?)\)\)\.loadCat\(\);\}/);assert.ok(match,'actual production selector expression not found');
const oldDefault='./vendor/rigged-cat-short-hair-v37-paper-candidate.js?v=V37-derived-2b0ac310',oldRoute='./vendor/rigged-cat-short-hair-v37-route-gait-candidate.js?v=route-c78505cb14de',legacy='./vendor/rigged-cat.js?v=20261229-physical8-r8-cat',terrain=`./vendor/${newRig}?v=terrain-v7-${newHashes[newRig].slice(0,12)}`;
const tests=['','?catTerrain=footprint','?catGait=route','?catGait=route&catTerrain=','?catGait=route&catTerrain=footprint','?catGait=route&catTerrain=Footprint','?catShape=legacy&catGait=route&catTerrain=footprint','?catShape=legacy','?catCoat=dark','?catCoat=dark&catGait=route','?catCoat=dark&catGait=route&catTerrain=footprint','?catGait=Route&catTerrain=footprint','?catGait=route&catTerrain=other','?catGait=route&catTerrain=footprint&catShape=short','?bootOverlap=1&catGait=route&catTerrain=footprint','?catGait=route&catTerrain=&catTerrain=footprint'];
const cases=tests.map(search=>{const selected=vm.runInNewContext(`const catShape=${match[1]};const useRouteGait=${match[2]};const useRouteTerrain=${match[3]};${match[4]}`,{URLSearchParams,location:{search}}),q=new URLSearchParams(search),expected=q.get('catShape')==='legacy'?legacy:q.get('catGait')!=='route'?oldDefault:q.get('catTerrain')==='footprint'?terrain:oldRoute;assert.equal(selected,expected,search);return{search,selected,expected};});
console.log(JSON.stringify({scope:'Actual current production selector expression in Node VM; no browser execution. Preserved default/route-only hashes, new isolated terrain hashes, current dark coat independent.',preserved,newHashes,cases},null,2));
