/* Director-only A22.08 blocking. Uses the EXISTING orig:lin actor and the
 * current physical carrier, never duplicates a person or changes a rule.
 * The unobserved 5->6 transport remains an editorial cut.
 * Native actor rig and its skeleton are unchanged. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.EP07InspectionLin=api;})(globalThis,function(){'use strict';
function create({THREE:T,carrier,cast,actor}){
 if(!T||!carrier?.dimensions||!carrier.setGate||!cast?.pose||!cast?.native(actor)||actor?.name!=='orig:lin'||actor.userData?.characterId!=='lin')throw Error('A22.08 needs the existing original Lin rig'); 
 const body=carrier.body,ground=carrier.dimensions.floorY,localYaw=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),Math.PI/2);
 let active=false,standT=0,gateOpen=false,lastEntity=null,lastOwner=0,lastPhase=null;
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x);};
 function clear(){if(active&&gateOpen&&carrier.inspect().owner)carrier.setGate(false);active=false;standT=0;gateOpen=false;lastEntity=null;lastOwner=0;lastPhase=null;}
 function apply({allowed=false,phase='',dt=0,visible=true}={}){
  const state=carrier.inspect(),authorized=allowed&&state.owner===6&&state.pigment&&['six_local_track','finished'].includes(phase)&&!state.interIslandRouteModeled;
  if(!authorized){clear();return{active:false,nonScoring:true};}
  if(!active||lastEntity!==state.entity||lastOwner!==state.owner||phase==='six_local_track'&&lastPhase!=='six_local_track'){standT=0;gateOpen=false;}
  active=true;lastEntity=state.entity;lastOwner=state.owner;lastPhase=phase;
  if(phase==='finished')standT=clamp(standT+Math.max(0,Math.min(.1,Number(dt)||0)),0,1.20);else standT=0;
  const u=smooth(standT/1.20),k=1-u;
  // Native sit blends foot targets and pelvis height. Moving root forward
  // by the measured 0.391761m keeps the average planted sole fixed.
  const local=new T.Vector3(-.20+.3917613636363636*u,ground,0);
  body.updateWorldMatrix(true,true);let world=body.localToWorld(local.clone()),worldQ=body.getWorldQuaternion(new T.Quaternion()).multiply(localYaw);
  if(actor.parent){actor.parent.updateWorldMatrix(true,false);actor.position.copy(actor.parent.worldToLocal(world.clone()));actor.quaternion.copy(actor.parent.getWorldQuaternion(new T.Quaternion()).invert().multiply(worldQ));}
  else{actor.position.copy(world);actor.quaternion.copy(worldQ);}
  actor.visible=!!visible;actor.updateWorldMatrix(true,true);cast.pose(actor,{kind:'sit',amount:k,time:0,charges:0,force:true});actor.updateWorldMatrix(true,true);
  if(phase==='finished'&&standT>=1.20&&!gateOpen)gateOpen=carrier.setGate(true);
  return{active:true,entity:state.entity,actor:actor.uuid,phase,stand:u,gateOpen,position:local.toArray(),nonScoring:true,interIslandRouteModeled:false};
 }
 return{apply,clear,get active(){return active;}};
}
return{create};
});
