'use strict';
const assert=require('node:assert/strict');
const {observationBudgetMs,twoVisibleFrames}=require('../src/qa-snag-observed-continuity.js');
const initial=()=>({parentVisible:true,parentEpoch:0,parentIncident:null,childVisible:true,childIncident:null,contextOK:true,contextEpoch:0,childVisibilityEpoch:0,currentSource:true,sourceId:'current-child',sourceStamp:'native-proof-17',drawSerial:19,latestSimulation:{elapsed:.6,hook:{caught:false,open:0},chips:[false,false,false],key:{inserted:false,uuid:'same'}}});
const expected={parentEpoch:0,childVisibilityEpoch:0,contextEpoch:0,sourceId:'current-child',sourceStamp:'native-proof-17',drawSerial:19};
const baseline=initial().latestSimulation;
function harness(query='',options={}){
 let now=100,serial=0,requests=0,reads=0,cancellations=0,clears=0,state=initial(),pending=new Map(),callbacks=new Map(),timers=new Map(),timerCallbacks=new Map(),scheduled=[];
 const budget=options.forceBudget??observationBudgetMs(query);
 const outcome=twoVisibleFrames({
  requestFrame:f=>{requests++;const id=++serial;pending.set(id,f);callbacks.set(id,f);return id;},
  cancelFrame:id=>{cancellations++;pending.delete(id);},
  readState:()=>{reads++;return structuredClone(state);},expected,previousTimestamp:50,
  ...(options.omitTimeout?{}:{timeoutMs:budget}),
  now:()=>now,
  setTimer:(f,ms)=>{const id=++serial;scheduled.push(ms);timers.set(id,f);timerCallbacks.set(id,f);return id;},
  clearTimer:id=>{clears++;timers.delete(id)}
 }).then(value=>({ok:true,value}),error=>({ok:false,error}));
 return {budget,state,outcome,scheduled,counts:()=>({requests,reads,cancellations,clears,pending:pending.size,timers:timers.size}),
  runAt(elapsed,t){now=100+elapsed;const [id,f]=pending.entries().next().value||[];assert(f,'RAF missing');pending.delete(id);f(t);},
  expireAt(elapsed){now=100+elapsed;const [id,f]=timers.entries().next().value||[];assert(f,'timer missing');timers.delete(id);f();},
  staleRAF(t){const f=[...callbacks.values()].at(-1);assert(f);f(t);},
  staleTimer(){const f=[...timerCallbacks.values()].at(-1);assert(f);f();}
 };
}
async function fail(h,code){
 const r=await h.outcome;assert(!r.ok);assert.equal(r.error.code,code);assert.deepEqual(r.error.state.latestSimulation,baseline);
 const before=h.counts();assert.equal(before.pending,0);assert.equal(before.timers,0);assert(before.requests<=2);
 h.staleRAF(999999);h.staleTimer();assert.deepEqual(h.counts(),before,'cancelled callbacks may not read/rearm/accept');
 return {code,requests:before.requests,scheduled:h.scheduled,sourceRetained:true};
}
(async()=>{
 const defaultQueries=['','?physicalSnagDiagnostic=1','?snagObservationBudget','?snagObservationBudget=5s','?snagObservationBudget=30','?snagObservationBudget=30000','?snagObservationBudget=30S','?snagObservationBudget=30s%20','?snagObservationBudget=30s&snagObservationBudget=30s','?snagObservationBudget=30s&snagObservationBudget=5s'];
 for(const q of defaultQueries)assert.equal(observationBudgetMs(q),5000,q);
 const explicit='?physicalSnagDiagnostic=1&snagObservationBudget=30s';assert.equal(observationBudgetMs(explicit),30000);
 const checks=[];
 let h=harness('',{omitTimeout:true});assert.deepEqual(h.scheduled,[5000]);h.runAt(4998,51);h.runAt(4999,52);let r=await h.outcome;assert(r.ok);assert.equal(r.value.first,51);assert.equal(r.value.second,52);{const before=h.counts();h.staleRAF(999);h.staleTimer();assert.deepEqual(h.counts(),before);}
 checks.push({name:'default before 5s exactly accepted',scheduled:h.scheduled});
 h=harness();h.runAt(4999,51);h.expireAt(5000);checks.push({name:'default 5s timer no second RAF',...await fail(h,'parent-raf-observation-timeout')});
 h=harness();h.runAt(4999,51);h.runAt(5000,52);checks.push({name:'default deadline wins delayed timer',...await fail(h,'parent-raf-observation-timeout')});
 h=harness(explicit);assert.deepEqual(h.scheduled,[30000]);h.runAt(12000,51);h.runAt(29999,52);r=await h.outcome;assert(r.ok);assert.deepEqual([r.value.first,r.value.second],[51,52]);checks.push({name:'exact 30s gate accepts both real callbacks after old 5s',scheduled:h.scheduled});
 h=harness(explicit);h.runAt(12000,51);h.expireAt(30000);checks.push({name:'extended 30s no second RAF',...await fail(h,'parent-raf-observation-timeout')});
 h=harness(explicit);h.runAt(12000,51);h.runAt(30000,52);checks.push({name:'extended deadline wins delayed timer',...await fail(h,'parent-raf-observation-timeout')});
 for(const [name,patch,code] of [
  ['parent hidden restored',{parentVisible:true,parentEpoch:2,parentIncident:{reason:'parent-hidden'}},'parent-hidden'],
  ['child hidden restored',{childVisible:true,childVisibilityEpoch:2,childIncident:{reason:'hidden'}},'child-hidden'],
  ['context lost restored',{contextOK:true,contextEpoch:2,childIncident:{reason:'context-lost'}},'child-context-lost'],
  ['child frame changed',{sourceStamp:'moved-proof'},'child-source-frame-changed'],
  ['draw serial changed',{drawSerial:20},'child-draw-receipt-changed'],
  ['source replaced',{currentSource:false},'child-source-replaced']
 ]){h=harness(explicit);h.runAt(12000,51);Object.assign(h.state,patch);h.runAt(25000,52);checks.push({name:'extended '+name,...await fail(h,code)});}
 h=harness(explicit);h.runAt(12000,51);h.runAt(25000,51);checks.push({name:'extended equal timestamp prohibited',...await fail(h,'parent-raf-not-strictly-increasing')});
 h=harness(explicit);h.runAt(12000,51);h.runAt(25000,NaN);checks.push({name:'extended nonfinite timestamp prohibited',...await fail(h,'parent-raf-nonfinite-timestamp')});
 h=harness('',{forceBudget:60000});r=await h.outcome;assert(!r.ok);assert.equal(r.error.code,'invalid-observation-budget');assert.deepEqual(r.error.state.latestSimulation,baseline);assert.deepEqual(h.scheduled,[]);assert.equal(h.counts().requests,0);checks.push({name:'invalid direct budget rejected before any request'});
 console.log(JSON.stringify({scope:'Deterministic native observer scheduling only; no actual browser timing or GL claim. Only explicit QA wall budget changes.',defaultQueries,explicit,checks},null,2));
})().catch(e=>{console.error(e);process.exitCode=1;});
