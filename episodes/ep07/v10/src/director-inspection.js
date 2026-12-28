/* Non-scoring time-based director playback for the one true inspection
 * carrier. Real local track travel only. Await an explicit editorial cut
 * between islands; there is no invented across-water rail or motion. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.EP07InspectionDirector=api;})(globalThis,function(){'use strict';
function create(o){
 const carrier=o.carrier,speed=o.speed??.75;if(!carrier?.stations||typeof o.allowed!=='function'||typeof o.getStation!=='function'||!(speed>0))throw Error('inspection director requires actual carrier and director authorization');
 let phase='idle',time=0,stroke=0,contactHold=0,events=[],error=null,paused=false;
 function log(kind,extra={}){events.push({seconds:time,phase,kind,...extra});}
 function inspect(){return{phase,time,paused,error,events:events.slice(),carrier:carrier.inspect(),nonScoring:true,interIslandRouteModeled:false};}
 function reset(){carrier.reset();phase='idle';time=stroke=contactHold=0;events=[];error=null;paused=false;}
 function stop(reason='stopped'){carrier.reset();phase='stopped';paused=false;log(reason);return inspect();}
 function fail(reason){error=reason;stop('physical_failure');return false;}
 function startFive(){if(!o.allowed()||o.getStation()!==5||!carrier.stations.has(5)||!carrier.stations.has(6)||!['idle','stopped','finished'].includes(phase))return false;reset();if(!carrier.start())return fail('actual bucket cannot start at source');phase='to_paint';stroke=1;log('five_local_track_start');return true;}
 function enterSix(){if(!o.allowed()||o.getStation()!==6||phase!=='await_explicit_cut'||!carrier.inspect().pigment)return false;const id=carrier.inspect().entity;if(!carrier.cutToSix()||carrier.inspect().entity!==id)return fail('same physical bucket transport rejected');phase='six_local_track';stroke=0;log('explicit_editorial_cut_unseen_cross_island_transport',{entity:id});return true;}
 function one(dt){
  if(!o.allowed())return fail('director no longer authorized');
  if(phase==='await_explicit_cut'||phase==='finished'||phase==='idle'||phase==='stopped')return true;
  const expected=phase==='six_local_track'?6:5;
  if(o.getStation()!==expected)return fail('station changed during real local motion; no teleport');
  time+=dt;
  if(phase==='paint_contact'){
   contactHold+=dt;if(contactHold>=.35){phase='return_source';log('source_local_return_start');}return true;
  }
  const track=carrier.stations.get(expected).curve,delta=speed*dt/track.getLength(),dir=phase==='to_paint'?-1:1;
  stroke=Math.max(0,Math.min(1,stroke+dir*delta));if(!carrier.travel(stroke))return fail('real rail travel rejected');
  if(phase==='to_paint'&&stroke<=0){
   if(!carrier.rub())return fail('actual board handprint/paint-edge contact not verified; no pigment created');
   phase='paint_contact';contactHold=0;log('physical_red_transfer',carrier.inspect().trace.at(-1));
  }else if(phase==='return_source'&&stroke>=1){phase='await_explicit_cut';log('source_arrival_end_no_cross_sea_track');o.onAwaitCut?.(inspect());}
  else if(phase==='six_local_track'&&stroke>=1){phase='finished';log('six_local_arrival_same_bucket');o.onFinish?.(inspect());}
  return true;
 }
 function update(dt){if(paused)return inspect();let r=Math.max(0,Math.min(.25,+dt||0));while(r>1e-7){let h=Math.min(1/60,r);if(!one(h))break;r-=h;}return inspect();}
 return {startFive,enterSix,update,inspect,reset,stop,pause(on=true){paused=!!on;return paused;},get active(){return ['to_paint','paint_contact','return_source','six_local_track'].includes(phase);}};
}
return{create};});
