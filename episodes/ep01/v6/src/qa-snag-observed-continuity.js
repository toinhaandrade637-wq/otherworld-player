/* Independent no-score QA only. Two visible, strictly increasing parent
 * RAF opportunities around the exact same child source/draw receipt.
 * Fail closed once; no retry or simulation stepping in this helper.
 */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.EP01SnagObservedContinuity=api;})(globalThis,function(){
 'use strict';
 const reason=(code,state)=>Object.assign(new Error(code),{code,state});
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
 function twoVisibleFrames({requestFrame,cancelFrame,readState,expected,previousTimestamp=null,timeoutMs=5000,setTimer=setTimeout,clearTimer=clearTimeout}){
  return new Promise((resolve,reject)=>{
   let done=false,raf=null,timer=null,first=null;
   const stop=(code,state)=>{if(done)return;done=true;if(raf!==null)cancelFrame?.(raf);if(timer!==null)clearTimer(timer);reject(reason(code,state));};
   const check=()=>{let s;try{s=readState();}catch(e){stop('observation-state-read-failed',null);return null;}const invalid=validate(s,expected);if(invalid){stop(invalid,s);return null;}return s;};
   function next(){if(done)return;if(!check())return;raf=requestFrame(t=>{
    raf=null;const state=check();if(!state)return;
    if(!Number.isFinite(t)){stop('parent-raf-nonfinite-timestamp',state);return;}
    if(first===null){if(previousTimestamp!==null&&(!Number.isFinite(previousTimestamp)||t<=previousTimestamp)){stop('parent-raf-not-strictly-increasing',state);return;}first=t;next();return;}
    if(t<=first){stop('parent-raf-not-strictly-increasing',state);return;}
    done=true;if(timer!==null)clearTimer(timer);resolve({first,second:t,sourceId:state.sourceId,sourceStamp:state.sourceStamp,drawSerial:state.drawSerial,parentEpoch:state.parentEpoch,childVisibilityEpoch:state.childVisibilityEpoch,contextEpoch:state.contextEpoch});
   });}
   const initial=check();if(!initial)return;
   timer=setTimer(()=>{if(done)return;const state=check();if(state)stop('parent-raf-observation-timeout',state);},timeoutMs);
   next();
  });
 }
 return{validate,twoVisibleFrames};
});
