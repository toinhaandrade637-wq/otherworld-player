// EP07 · 07-12. The scene timeline and close-up share the measured deck
// paths, six original rigs and two actual braces of the voyage rehearsal.
// This adapter owns no keys, receipts or formal game state.
(function (G) {
 'use strict';
 function crossingTime(plan) {
  // Invert acceleration / cruise / braking at the actual deck plane.
  let lo=0,hi=plan.timing.duration;
  for(let i=0;i<54;i++){
   const mid=(lo+hi)/2;
   if(plan.timing.measure(mid)<plan.crossing.distance)lo=mid;else hi=mid;
  }
  // Avoid cancellation when the voyage sampler subtracts plan.start.
  // One nanosecond stays far below the clock's microsecond resolution.
  return plan.start+hi+1e-9;
 }
 function create(T,{shipObj,whiteObj,actors,castFactory,boarding}){
  const a=shipObj.anchors,ids=G.EP07Game.PLAYERS.map(p=>p.id),cues=G.EP07Game.BOARD_CUES;
  const startRows=actors.map(r=>{
   const [which,who]=r.name.split(':'),isUpper=which==='orig';
   const local=(isUpper?a.candidateUpper:a.candidateLower)[ids.indexOf(who)];
   return {id:r.name,face:isUpper?'upper':'lower',local,rigUUID:r.uuid,
    yaw:local[2]>(a.physicalCenterLocal?.[2]||0)?Math.PI:0};
  });
  const run=G.EP07VoyageWhiteV42.create(T,{shipObj,whiteObj,actors,castFactory,startRows,
   connected:()=>boarding.connected,grips:()=>boarding.grips});
  if(!run.ok)throw Error('白船实景未就绪 · '+run.reason);
  const finalCross=crossingTime(run.plans.get('orig:chen'));
  // A changed rail / hull must be reviewed before accepting old cue times.
  for(const [id,plan] of run.plans){
   const when=cues.chen+(crossingTime(plan)-finalCross);
   if(!(Math.abs(when-cues[id.slice(5)])<.000001))throw Error('登船脚点与场记未对齐 · '+id);
  }
  run.start();
  function sample(elapsed,visualElapsed=elapsed){
   const clock=elapsed>=cues.chen?Math.max(elapsed,visualElapsed):elapsed;
   const q=run.sample((clock-cues.chen)+finalCross);
   if(!q?.ok)throw Error('跳板尚未接稳，暂停过桥');
   // Aye braces until Chen is across, then releases before the sliding rails
   // retract. The paused 29:42 cue has both bodies aboard and no time drift.
   if(clock>cues.chen){
    const aye=q.rows.find(row=>row.id==='orig:aye');
    const u=T.MathUtils.smoothstep(clock,cues.chen+.08,cues.chen+.58);
    aye.braceProgress*=1-u;
   }
   return q;
  }
  function apply(q,visible){
   if(!visible){for(const actor of actors)actor.visible=false;return;}
   run.apply(q);
  }
  return {sample,apply};
 }
 G.EP07Blocking49={create};
 if(typeof module==='object'&&module.exports)module.exports=G.EP07Blocking49;
})(globalThis);
