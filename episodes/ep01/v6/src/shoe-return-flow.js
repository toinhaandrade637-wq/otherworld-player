/* Fail-closed independent physical shoe-return state machine.
 * Geometry engine supplies current rendered proof; clock alone cannot seat
 * or remove a shoe. This experiment is not wired into default EP01. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.EP01ShoeReturnFlow=api;})(globalThis,()=>{
'use strict';
const finite=v=>Number.isFinite(v),point=p=>Array.isArray(p)&&p.length===3&&p.every(finite),dist=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
const phases=['lift','posture','align','insert','seat','lower'];
class ReturnFlow{
 constructor(){this.reset();}
 reset(){this.state={phase:'ground',u:0,world:null,owner:null,orientation:null,worn:false,flight:null,proof:null,frame:0};}
 start({world,orientation,proof,frame}){if(this.state.phase!=='ground'||!point(world)||!proof?.grounded||!proof?.handContact||proof.hand!=='L'||!finite(proof.handGap)||proof.handGap>.002||frame<=this.state.frame)return false;this.state={phase:'lift',u:0,world:world.slice(),orientation:orientation.slice(),owner:'ji',worn:false,flight:null,proof,frame};return true;}
 // Each phase progress is earned from a current rendered valid physical
 // pose. If grasp disappears, it immediately enters interrupted state;
 // material does not vanish or appear on the foot.
 observe(frame,proof){const s=this.state;if(!finite(frame)||frame<=s.frame||!phases.includes(s.phase))return false;s.frame=frame;s.proof=proof;
  if(!proof||!point(proof.eye)||!finite(proof.handGap)||proof.handGap>.002||!proof.handContact||proof.hand!=='L'){s.phase='interrupted';return false;}
  s.world=proof.eye.slice();s.orientation=proof.orientation?.slice()||s.orientation;
  if(!finite(proof.floorGap)||proof.floorGap<-.00025||proof.footCrossings!==0||proof.bodyCrossings!==0||!proof.supportStable)return false;
  if(s.phase==='seat'&&(!proof.aligned||!finite(proof.matrixError)||proof.matrixError>.00025||!proof.shoeIdentity))return false;
  if(s.phase==='lower'&&(!proof.aligned||(s.u>=1&&!proof.ownSoleGrounded)||!proof.shoeIdentity||!finite(proof.matrixError)||proof.matrixError>.00025))return false;
  return true;
 }
 advance(frame,proof,dt){const s=this.state;if(!this.observe(frame,proof)||!finite(dt)||dt<=0||dt>.075)return false;
  // Actual pose solver approaches the next request by a bounded amount;
  // every new rendered geometry must still prove contact/clearances.
  const wasEnd=s.u>=1;s.u=Math.min(1,s.u+dt/({lift:.65,posture:2.7,align:.9,insert:1.6,seat:.35,lower:.75}[s.phase]||.65));
  if(wasEnd&&proof.reached===true){if(s.phase==='lower'){s.phase='worn';s.worn=true;s.owner=null;}else{s.phase=phases[phases.indexOf(s.phase)+1];s.phaseFrom=s.world.slice();s.phaseOrientation=s.orientation.slice();s.u=0;}return true;}return false;
 }
 release(plan){const s=this.state;if(s.worn||!s.owner||!point(s.world))return false;s.releasedPhase=s.phase;s.releasedU=s.u;s.recoverFoot=['posture','align','insert','seat','lower'].includes(s.phase);s.owner=null;s.worn=false;
  // A stopped grasp cannot disappear. Gravity uses only an actually
  // measured legal ground plan, not guessed coordinates or credit.
  if(!plan||!point(plan.to)||plan.to[1]>s.world[1]+.0001||!plan.orientation){s.phase='freeFall';s.velocity=0;s.flight=null;return true;}
  s.phase='fall';s.flight={from:s.world.slice(),to:plan.to.slice(),orientation:plan.orientation.slice(),orientationFrom:s.orientation.slice(),support:plan.support||'floor',supportId:plan.supportId||null,supportMesh:plan.supportMesh||null,vx:0,elapsed:0,duration:Math.max(.001,Math.sqrt(Math.max(0,2*(s.world[1]-plan.to[1])/9.81)))};return true;
 }
 fall(dt){const s=this.state,f=s.flight;if(s.phase!=='fall'||!f||!finite(dt)||dt<=0||dt>.075)return false;f.elapsed=Math.min(f.duration,f.elapsed+dt);let u=f.elapsed/f.duration;s.world=f.from.map((v,i)=>i===1?Math.max(f.to[1],v-.5*9.81*f.elapsed*f.elapsed):v+(f.to[i]-v)*u);let q=f.orientation,old=f.orientationFrom||q;if(q.reduce((n,v,i)=>n+v*old[i],0)<0)q=q.map(v=>-v);let r=old.map((v,i)=>v+(q[i]-v)*u),l=Math.hypot(...r)||1;s.orientation=r.map(v=>v/l);if(u===1){s.phase='landing';s.landingSupport=f.support;s.supportId=f.supportId;s.supportMesh=f.supportMesh;s.flight=null;}return true;}
 land(frame,proof){const s=this.state;if(s.phase!=='landing'||frame<=s.frame||!proof?.grounded||!point(proof.eye)||dist(proof.eye,s.world)>.001||!finite(proof.floorGap)||proof.floorGap<-.00025||proof.floorGap>.00055)return false;s.phase='ground';s.world=proof.eye.slice();s.frame=frame;s.proof=proof;return true;}
}
return{ReturnFlow,phases};
});
