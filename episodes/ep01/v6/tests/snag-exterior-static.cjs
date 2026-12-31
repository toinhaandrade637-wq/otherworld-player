const fs=require('fs'),assert=require('assert/strict'),path=require('path'),vm=require('vm');
const root=process.env.EP01_ROOT||path.resolve(__dirname,'..'),main=fs.readFileSync(path.join(root,'src/main.js'),'utf8'),parent=fs.readFileSync(path.join(root,'src/qa-chen-snag.js'),'utf8');
const gate=main.slice(main.indexOf('let qaSnagDraw=false,'),main.indexOf('let liveMode=false,liveActor='));
function run({child='?qa=1&physicalSnagDiagnostic=1&snagDiagnosticDraw=observed&snagInsert=exterior',par='?physicalSnagDiagnostic=1&snagInsert=exterior',actualParent='https://example.com/episodes/ep01/v6/qa-chen-snag.html',top=false,manual=true}={}){
 const location=new URL('https://example.com/episodes/ep01/v6/index.html'+child),window={parent:{location:{href:actualParent+par}}};window.self=window;window.top=top?window:{};
 return vm.runInNewContext(gate+';[qaSnagDraw,qaSnagExterior]',{qaManual:manual,finishQuery:location.searchParams,location,window,URL}).join(',');
}
assert.equal(run(),'true,true');assert.equal(run({child:'?qa=1&physicalSnagDiagnostic=1&snagDiagnosticDraw=observed'}),'true,false');
assert.equal(run({par:'?physicalSnagDiagnostic=1'}),'true,false');
assert.equal(run({par:'?physicalSnagDiagnostic=1&snagInsert=exterior&snagInsert=exterior'}),'true,false');
assert.equal(run({child:'?qa=1&physicalSnagDiagnostic=1&snagDiagnosticDraw=observed&snagInsert=invalid'}),'true,false');
assert.equal(run({actualParent:'https://outside.example.com/episodes/ep01/v6/qa-chen-snag.html'}),'false,false');
assert.equal(run({top:true}),'false,false');assert.equal(run({manual:false}),'false,false');
const draw=main.slice(main.indexOf('function drawObservedSnagFrame()'),main.indexOf('function snagReviewStepAndDraw()'));
assert(draw.includes('qaSnagExterior&&before.latestSimulation.verified>0'));
assert(draw.includes('updateNativeContact();camera.position.set(4.4068,.018,1.6209)'));
assert(draw.includes('camera.fov=8;camera.near=.00035;camera.userData.cutaway=false;camera.updateProjectionMatrix();camera.updateMatrixWorld(true)'));
for(const required of ['photo.draw();gl.finish()','after.sourceStamp!==before.sourceStamp','actualMeshInFrustum=frustum.intersectsObject(mesh)','proof.index!==h.lastVerified?.index','qaSnagFrameSerial++'])assert(draw.includes(required));
assert(parent.includes("evidence.result=exterior?'exterior-review-rendered':'diagnostic-only-rendered'"));assert(parent.includes('机关内部接触受实体遮挡'));assert(parent.includes("exterior?'&snagInsert=exterior':'')"));assert(parent.includes('for(let i=0;i<61;i++)'));assert(parent.includes("assert(exterior?d.reviewView==='fixed-low-exterior; internal keeper partly occluded':d.reviewView===undefined"));
console.log(JSON.stringify({queryCases:8,defaultUnchanged:true,sourceContinuity:true,ordinaryGateClosed:true,distinctPartialReview:true}));
const continuity=require('../src/qa-snag-observed-continuity.js');
const prefix='?physicalSnagDiagnostic=1';
function parentGate(query){
 const elements=new Map(),document={addEventListener(){},getElementById(id){if(!elements.has(id))elements.set(id,{});return elements.get(id);}};
 vm.runInNewContext(parent,{document,window:{EP01SnagObservedContinuity:continuity},location:{search:query},URLSearchParams,setInterval:()=>1});
 const frame=elements.get('stage')?.src||'',label=elements.get('observation-budget')?.textContent||'';
 const params=frame?new URL(frame,'https://example.com/episodes/ep01/v6/qa-chen-snag.html').searchParams:new URLSearchParams();
 return [Boolean(frame),params.get('snagInsert')||null,params.get('snagPairBins')||null,label.includes('30秒')?30000:5000,label.includes('机关内部接触受实体遮挡')];
}
const parentCases=[
 [prefix,[true,null,null,5000,false]],
 [prefix+'&snagInsert=exterior',[true,'exterior',null,5000,true]],
 [prefix+'&snagPairBins=stamp',[true,null,'stamp',5000,false]],
 [prefix+'&snagInsert=exterior&snagPairBins=stamp&snagObservationBudget=30s',[true,'exterior','stamp',30000,true]],
 [prefix+'&snagInsert=exterior&snagInsert=exterior&snagPairBins=stamp',[true,null,'stamp',5000,false]],
 [prefix+'&snagInsert=exterior&snagPairBins=stamp&snagPairBins=stamp',[true,'exterior',null,5000,true]],
 [prefix+'&snagInsert=bad&snagPairBins=stamp',[true,null,'stamp',5000,false]],
 [prefix+'&snagInsert=exterior&snagPairBins=bad',[true,'exterior',null,5000,true]],
 [prefix+'&snagInsert=exterior&snagPairBins=stamp&snagObservationBudget=30s&snagObservationBudget=30s',[true,'exterior','stamp',5000,true]],
 ['?snagInsert=exterior&snagPairBins=stamp',[false,null,null,5000,false]],
 [prefix+'&physicalSnagDiagnostic=1&snagInsert=exterior&snagPairBins=stamp',[false,null,null,5000,false]]
];
for(const [q,expected] of parentCases)assert.deepEqual(parentGate(q),expected,q);
const provider=fs.readFileSync(path.join(root,'src/third-chen-snag-diagnostic-held.js'),'utf8');
const pairGate=provider.match(/const pairBinValues=.*?;\n const stampPairBins=.*?;/s)[0];
const pairSelect=q=>new Function('globalThis',pairGate+';return stampPairBins;')({location:{search:q}});
for(const [q,gate] of [['',false],['?snagPairBins=bad',false],['?snagPairBins=stamp&snagPairBins=stamp',false],['?snagPairBins=stamp&snagPairBins=bad',false],['?snagPairBins=stamp',true],['?snagPairBins=stamp&snagInsert=exterior',true]])assert.equal(pairSelect(q),gate,q);
console.log(JSON.stringify({parentForwardingCases:parentCases.length,stampGateCases:6,independent:true,wallBudgetUnchanged:true}));
