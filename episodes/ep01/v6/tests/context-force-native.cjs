/* Controlled extension/event state-machine test; not browser or WebGL. */
const assert=require('node:assert/strict'),F=require('../src/context-force-test.js');
const base='?contextRestore=regen&contextRestoreTest=1';
assert(F.selected(base));for(const q of ['','?contextRestore=regen','?contextRestoreTest=1','?contextRestore=regen&contextRestoreTest=0',base+'&qa=0',base+'&contextRestore=regen',base+'&contextRestoreTest=1'])assert(!F.selected(q));
const rows=[];
function fixture({unsupported=false,why=null}={}){
 const events={},canvas={addEventListener(t,f){(events[t]??=[]).push(f);},removeEventListener(t,f){events[t]=events[t].filter(x=>x!==f);}};
 let now=0,lost=false,visible=true,state='idle',generation=0,attempts=0,receipt=null,data={source:-21,actor:[1,2,3],camera:[4,5,6],game:{elapsed:0,chips:0,key:false}},loseCalls=0,restoreCalls=0;
 const gl={isContextLost:()=>lost,drawingBufferWidth:640,drawingBufferHeight:480,getExtension:name=>{assert.equal(name,'WEBGL_lose_context');return unsupported?null:{loseContext:()=>{loseCalls++},restoreContext:()=>{restoreCalls++}}}};
 const renderer={domElement:canvas,getContext:()=>gl,info:{render:{calls:123}}},recovery={report:()=>({state,generation,attempts,receipt})};
 const api=F.create({renderer,recovery,snapshot:()=>data,eligible:()=>why,visible:()=>visible,now:()=>now,limitMs:100});
 function emit(t,ev){for(const fn of events[t])fn(ev);}
 return {api,counts:()=>[loseCalls,restoreCalls],setNow:v=>now=v,changed:()=>data.actor[0]++,hidden:()=>visible=false,loss:(trusted=true,defaultPrevented=true)=>{lost=true;generation++;state=generation===1?'lost':'failed';emit('webglcontextlost',{isTrusted:trusted,defaultPrevented});},restore:(trusted=true)=>{lost=false;state='pending';emit('webglcontextrestored',{isTrusted:trusted});},draw:(valid=true)=>{state='redrawn';attempts=1;receipt={rendererReturned:valid,drawReturnedAt:now,drawInfo:{calls:123}};},failure:()=>{state='failed';receipt={error:'real candidate fixture failed'}}};
}
let f=fixture();assert(f.api.requestLose());assert(!f.api.requestLose());assert(!f.api.requestRestore());assert.deepEqual(f.counts(),[1,0]);assert.equal(f.api.report().state,'waiting-lost');
f.loss();assert.equal(f.api.report().state,'lost');assert(f.api.requestRestore());assert(!f.api.requestRestore());assert.deepEqual(f.counts(),[1,1]);f.restore();assert.equal(f.api.report().state,'waiting-draw');assert.equal(f.api.sync().state,'waiting-draw');f.setNow(50);f.draw();let r=f.api.sync();assert.equal(r.state,'redrawn');assert.deepEqual(r.events.map(x=>x.type),['before','contextlost','restore-request','contextrestored','redrawn']);assert(r.events.every(x=>x.sameInspection));assert.deepEqual(f.counts(),[1,1]);rows.push({case:'single genuine ordered event simulation',report:r});
f.loss();assert.equal(f.api.report().state,'failed');assert.deepEqual(f.counts(),[1,1]);rows.push({case:'second loss after valid returned frame',report:f.api.report()});
for(const [name,run,wantCalls] of [
 ['unsupported extension',f=>f.api.requestLose(),[0,0]],
 ['ineligible original frame',f=>f.api.requestLose(),[0,0]],
 ['unsolicited context lost',f=>f.loss(),[0,0]],
 ['synthetic nontrusted lost',f=>{f.api.requestLose();f.loss(false)},[1,0]],
 ['loss not preventable',f=>{f.api.requestLose();f.loss(true,false)},[1,0]],
 ['inspection changed during loss',f=>{f.api.requestLose();f.changed();f.loss()},[1,0]],
 ['no actual lost event',f=>{f.api.requestLose();f.setNow(101);f.api.sync()},[1,0]],
 ['unsolicited restored',f=>{f.api.requestLose();f.loss();f.restore()},[1,0]],
 ['hidden during outage',f=>{f.api.requestLose();f.loss();f.hidden();f.api.sync()},[1,0]],
 ['nontrusted restored',f=>{f.api.requestLose();f.loss();f.api.requestRestore();f.restore(false)},[1,1]],
 ['no actual restored event',f=>{f.api.requestLose();f.loss();f.api.requestRestore();f.setNow(101);f.api.sync()},[1,1]],
 ['no actual draw returns',f=>{f.api.requestLose();f.loss();f.api.requestRestore();f.restore();f.setNow(101);f.api.sync()},[1,1]],
 ['recovery module fails',f=>{f.api.requestLose();f.loss();f.api.requestRestore();f.restore();f.failure();f.api.sync()},[1,1]],
 ['unacknowledged draw',f=>{f.api.requestLose();f.loss();f.api.requestRestore();f.restore();f.draw(false);f.api.sync()},[1,1]],
 ['inspection changes during draw',f=>{f.api.requestLose();f.loss();f.api.requestRestore();f.restore();f.changed();f.draw();f.api.sync()},[1,1]]
]){
 f=fixture({unsupported:name==='unsupported extension',why:name==='ineligible original frame'?'not idle':null});run(f);assert.equal(f.api.report().state,'failed',name);assert.deepEqual(f.counts(),wantCalls,name);assert(!f.api.requestLose()&&!f.api.requestRestore());assert.deepEqual(f.counts(),wantCalls);rows.push({case:name,report:f.api.report()});
}
console.log(JSON.stringify({scope:'controlled extension/event fixtures only, no real context loss or actual GPU recovery claim',queryPass:true,rows},null,2));
