/* Independent no-score QA only. Two visible, strictly increasing parent
 * RAF opportunities around the exact same child source/draw receipt.
 * Fail closed once; no retry or simulation stepping in this helper.
 */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.EP01SnagObservedContinuity=api;})(globalThis,function(){
 'use strict';
 const reason=(code,state)=>Object.assign(new Error(code),{code,state});
 const DEFAULT_BUDGET_MS=5000,EXTENDED_BUDGET_MS=30000;
 function observationBudgetMs(query){const values=new URLSearchParams(query).getAll('snagObservationBudget');return values.length===1&&values[0]==='30s'?EXTENDED_BUDGET_MS:DEFAULT_BUDGET_MS;}
 function validate(s,expected){
  if(!s)return 'observation-source-unavailable';
  if(s.parentIncident){const r=s.parentIncident.reason||'visibility-interrupted';return r.startsWith('parent-')?r:'parent-'+r;}
  if(s.parentVisible!==true)return 'parent-hidden';
  if(s.currentSource!==true)return 'child-source-replaced';
  if(s.childIncident)return 'child-'+(s.childIncident.reason||'continuity-interrupted');
  if(s.childVisible!==true)return 'child-hidden';
  if(s.contextOK!==true)return 'child-context-lost';
  if(s.parentEpoch!==expected.parentEpoch)return 'parent-visibility-epoch-changed';
  if(s.childVisibilityEpoch!==expected.childVisibilityEpoch)return 'child-visibility-epoch-changed';
  if(s.contextEpoch!==expected.contextEpoch)return 'child-context-epoch-changed';
  if(s.sourceId!==expected.sourceId||s.sourceStamp!==expected.sourceStamp)return 'child-source-frame-changed';
  if(s.drawSerial!==expected.drawSerial)return 'child-draw-receipt-changed';
  return null;
 }
 function twoVisibleFrames({requestFrame,cancelFrame,readState,expected,previousTimestamp=null,timeoutMs=DEFAULT_BUDGET_MS,setTimer=setTimeout,clearTimer=clearTimeout,now=()=>performance.now()}){
  return new Promise((resolve,reject)=>{
   let done=false,raf=null,timer=null,first=null,deadline=null;
   const stop=(code,state)=>{if(done)return;done=true;if(raf!==null)cancelFrame?.(raf);if(timer!==null)clearTimer(timer);reject(reason(code,state));};
   const check=()=>{if(done)return null;let s;try{s=readState();}catch(e){stop('observation-state-read-failed',null);return null;}const invalid=validate(s,expected);if(invalid){stop(invalid,s);return null;}return s;};
   function withinBudget(state){const wall=now();if(!Number.isFinite(wall)){stop('parent-observation-clock-invalid',state);return false;}if(wall>=deadline){stop('parent-raf-observation-timeout',state);return false;}return true;}
   function next(){if(done)return;const current=check();if(!current||!withinBudget(current))return;raf=requestFrame(t=>{
    // Ignore an already queued callback after timeout/cancel; no further state
    // read, receipt acceptance or re-arming after the decision.
    if(done)return;raf=null;const state=check();if(!state||!withinBudget(state))return;
    if(!Number.isFinite(t)){stop('parent-raf-nonfinite-timestamp',state);return;}
    if(first===null){if(previousTimestamp!==null&&(!Number.isFinite(previousTimestamp)||t<=previousTimestamp)){stop('parent-raf-not-strictly-increasing',state);return;}first=t;next();return;}
    if(t<=first){stop('parent-raf-not-strictly-increasing',state);return;}
    done=true;if(timer!==null)clearTimer(timer);resolve({first,second:t,sourceId:state.sourceId,sourceStamp:state.sourceStamp,drawSerial:state.drawSerial,parentEpoch:state.parentEpoch,childVisibilityEpoch:state.childVisibilityEpoch,contextEpoch:state.contextEpoch});
   });}
   const initial=check();if(!initial)return;
   if(timeoutMs!==DEFAULT_BUDGET_MS&&timeoutMs!==EXTENDED_BUDGET_MS){stop('invalid-observation-budget',initial);return;}
   const began=now();if(!Number.isFinite(began)){stop('parent-observation-clock-invalid',initial);return;}deadline=began+timeoutMs;
   timer=setTimer(()=>{if(done)return;const state=check();if(state)stop('parent-raf-observation-timeout',state);},timeoutMs);
   next();
  });
 }
 return{validate,twoVisibleFrames,observationBudgetMs};
});
