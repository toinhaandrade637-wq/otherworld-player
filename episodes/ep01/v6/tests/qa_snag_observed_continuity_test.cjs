'use strict';
const assert=require('node:assert/strict'),{twoVisibleFrames}=require('../src/qa-snag-observed-continuity.js');
const initial=()=>({parentVisible:true,parentEpoch:0,parentIncident:null,childVisible:true,childIncident:null,contextOK:true,contextEpoch:0,childVisibilityEpoch:0,currentSource:true,sourceId:'current-child',sourceStamp:'native-proof-17',drawSerial:19,latestSimulation:{hook:{caught:false,open:0},chips:[false,false,false],key:{inserted:false,uuid:'same'}}});
function harness(previousTimestamp=null){
 let state=initial(),next=0,queue=new Map(),timers=new Map(),requests=0,cancelled=0;
 const expected={parentEpoch:0,childVisibilityEpoch:0,contextEpoch:0,sourceId:'current-child',sourceStamp:'native-proof-17',drawSerial:19};
 const result=twoVisibleFrames({requestFrame:f=>{requests++;let id=++next;queue.set(id,f);return id},cancelFrame:id=>{if(queue.delete(id))cancelled++},readState:()=>structuredClone(state),expected,previousTimestamp,timeoutMs:5000,setTimer:f=>{let id=++next;timers.set(id,f);return id},clearTimer:id=>timers.delete(id)});
 const outcome=result.then(value=>({ok:true,value}),error=>({ok:false,error}));
 return{outcome,state,fire(t){const [id,f]=queue.entries().next().value||[];assert(f,'no RAF queued');queue.delete(id);f(t)},expire(){const [id,f]=timers.entries().next().value||[];assert(f,'no timer queued');timers.delete(id);f()},get requests(){return requests},get remaining(){return queue.size},get cancelled(){return cancelled}};
}
(async()=>{
 let a=harness(8);a.fire(10);assert.equal(a.requests,2);a.fire(20);let r=await a.outcome;assert(r.ok);assert.deepEqual([r.value.first,r.value.second],[10,20]);assert.equal(a.remaining,0);
 const cases=[
  ['equal timestamps',h=>{h.fire(10);h.fire(10)},'parent-raf-not-strictly-increasing'],
  ['regressing timestamps',h=>{h.fire(10);h.fire(9)},'parent-raf-not-strictly-increasing'],
  ['nonfinite timestamp',h=>h.fire(NaN),'parent-raf-nonfinite-timestamp'],
  ['previous observed timestamp repeated',h=>h.fire(8),'parent-raf-not-strictly-increasing',8],
  ['parent hidden between opportunities',h=>{h.fire(10);h.state.parentVisible=false;h.state.parentIncident={reason:'parent-hidden'};h.state.parentEpoch++;h.fire(20)},'parent-hidden'],
  ['parent hidden then restored between opportunities',h=>{h.fire(10);h.state.parentVisible=true;h.state.parentIncident={reason:'parent-hidden'};h.state.parentEpoch+=2;h.fire(20)},'parent-hidden'],
  ['child hidden then restored',h=>{h.fire(10);h.state.childVisible=true;h.state.childVisibilityEpoch+=2;h.state.childIncident={reason:'hidden'};h.fire(20)},'child-hidden'],
  ['context lost',h=>{h.fire(10);h.state.contextOK=false;h.state.contextEpoch++;h.state.childIncident={reason:'context-lost'};h.fire(20)},'child-context-lost'],
  ['context lost and restored before second',h=>{h.fire(10);h.state.contextOK=true;h.state.contextEpoch+=2;h.state.childIncident={reason:'context-lost'};h.fire(20)},'child-context-lost'],
  ['context epoch changed without incident',h=>{h.fire(10);h.state.contextEpoch++;h.fire(20)},'child-context-epoch-changed'],
  ['source proof changed',h=>{h.fire(10);h.state.sourceStamp='native-proof-18';h.fire(20)},'child-source-frame-changed'],
  ['source replaced',h=>{h.fire(10);h.state.currentSource=false;h.fire(20)},'child-source-replaced'],
  ['source draw serial changed',h=>{h.fire(10);h.state.drawSerial++;h.fire(20)},'child-draw-receipt-changed'],
  ['no second RAF timeout',h=>{h.fire(10);h.expire()},'parent-raf-observation-timeout']
 ];
 const checks=[];
 for(const [name,action,code,prior=null] of cases){const h=harness(prior);action(h);const r=await h.outcome;assert(!r.ok,name);assert.equal(r.error.code,code,name);assert.equal(h.remaining,0,name+' should not retry');assert(h.requests<=2);assert.deepEqual(r.error.state.latestSimulation,initial().latestSimulation);checks.push({name,code,rafRequests:h.requests,noRetry:h.remaining===0,receipt:r.error.state.latestSimulation});}
 console.log(JSON.stringify({scope:'Controlled native observer helper only; no actual browser/GL claim. Source snapshot retained on every failed gate, no retry or simulation advancement.',positive:{first:10,second:20},negative:checks},null,2));
})().catch(e=>{console.error(e);process.exitCode=1});
