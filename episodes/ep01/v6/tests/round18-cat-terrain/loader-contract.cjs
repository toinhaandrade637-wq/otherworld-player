/* Native VM test of actual main.js query expression only; no browser render. */
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const ep=process.env.EP01_NATIVE_ROOT||path.resolve(__dirname,'../..');
const src=fs.readFileSync(path.join(ep,'src/main.js'),'utf8');
const m=src.match(/const catShape=(.+?);\n\s*const useRouteGait=(.+?);\n\s*const useRouteTerrain=(.+?);\n\s*async function loadRiggedCat\(\)\{return await \(await import\((.+?)\)\)\.loadCat\(\);\}/);
assert(m,'actual main selector not found');
const run=q=>vm.runInNewContext('const catShape='+m[1]+';const useRouteGait='+m[2]+';const useRouteTerrain='+m[3]+';'+m[4],{URLSearchParams,location:{search:q}});
const standard='V37-f419c3fbbf8b',route='route-072a86d8e992',terrain='terrain-v8-cache-68d97ad19dea',legacy='physical8-r8-cat';
const cases=[
 ['','standard'],['?catTerrain=footprint','standard'],['?catCoat=dark','standard'],['?catGait=route','route'],
 ['?catGait=route&catTerrain=','route'],['?catGait=route&catTerrain=Footprint','route'],
 ['?catGait=route&catTerrain=footprint','terrain'],['?catTerrain=footprint&catGait=route&catCoat=dark','terrain'],
 ['?catShape=legacy&catGait=route&catTerrain=footprint','legacy'],['?catShape=legacy','legacy'],
 ['?catGait=Route&catTerrain=footprint','standard'],['?catGait=route&catTerrain=other','route'],
 ['?catShape=domestic&catGait=route&catTerrain=footprint','terrain'],['?catGait=route&catCoat=dark','route']
];
const modes={standard,route,terrain,legacy};
for(const [q,mode] of cases)assert(run(q).includes(modes[mode]),q);
console.log('PASS '+cases.length+' exact actual main selector cases; no WebGL claim.');
