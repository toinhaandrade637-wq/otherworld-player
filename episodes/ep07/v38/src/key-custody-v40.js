/* V40 independent director-only native K2 physical custody candidate.
 * Exact original source key, actual slot, native carrier and actual cast;
 * never creates a substitute key or awards a formal game score.
 */
(function(G){'use strict';
function create(T,{ship,transfer,rooms,cast,actors,action,station,existingShuttle}={}){
 const root=ship.group||ship,V=(...a)=>new T.Vector3(...a),sender=actors.find(o=>o.name==='orig:zhou'),room=rooms[0];
 const shuttle=existingShuttle||G.EP07V61PhysicalShuttle.create(T,{ship,transfer});
 let ticket=null,key=null,proof=null,contact=null,holder=null,route=null,receiver=null,phase='idle',elapsed=0,from=null,seat=null,sourcePose=null,senderYaw=0,senderFoot=null,receiverFoot=null,receiverYaw=0,leftIdle=null,next=null,blocked=null,nativeOwner=null,receiverRest=null,wrongApproach=null,receiveTarget=null,returnAt=null,returned=false,lockUntil=0;
 const stages={align:.12,held:.43,drop:.65,seat:.80,clampEnd:.91,travelEnd:5.22,extendEnd:5.40,reachEnd:5.58,releaseEnd:5.71,receive:5.93};
 const smooth=u=>{u=T.MathUtils.clamp(u,0,1);return u*u*(3-2*u)};
 const local=o=>root.worldToLocal(o.getWorldPosition(V())),world=p=>root.localToWorld(p.clone()),invQ=()=>root.getWorldQuaternion(new T.Quaternion()).invert();
 const hand=(a,s='R')=>cast.native(a)[s==='R'?'handR':'handL'];
 const grip=()=>key.getObjectByName('key.grip').getWorldPosition(V());
 function keyPose(){return{p:local(key),q:invQ().multiply(key.getWorldQuaternion(new T.Quaternion())),s:key.getWorldScale(V())}}
 function put(p,q){if(key.parent!==root)root.attach(key);key.position.copy(p);key.quaternion.copy(q);key.visible=true;key.updateWorldMatrix(true,true);}
 function setSourceHand(g,hold=true){const a=cast.native(sender),right=g.clone().add(V(0,.004,0)),left=leftIdle.clone();cast.update(sender,{position:senderFoot.clone(),yaw:senderYaw,layer:'upper',kind:'hold',hand:'R',handTargetsWorld:{R:right,L:left},time:191,force:true,visible:true});a.foldR.rotation.x=hold?1.45:.55;sender.updateWorldMatrix(true,true);}
 function setReceiverHand(g,curl=1.25,otherGrip=null){const a=cast.native(receiver),lower=route==='down';cast.update(receiver,{position:receiverFoot.clone(),yaw:receiverYaw,layer:lower?'lower':'upper',kind:'hold',hand:'R',handTargetWorld:g,handTargetsWorld:otherGrip?{R:g,L:otherGrip}:undefined,faceTarget:true,time:195,force:true,visible:true});a.foldR.rotation.x=curl;receiver.updateWorldMatrix(true,true);}
 // Wrong-window diagnostic only: newer routes put mirror Cheng at the
 // actual mirror outlet. In this explicit rehearsal he walks along the
 // existing shared deck toward the original outlet before any key contact.
 function approachWrongWindow(t){if(!wrongApproach||t>=stages.extendEnd)return;
  const a=wrongApproach,u=smooth((t-1.10)/1.48),p=a.start.clone().lerp(a.finish,u),turn=t<1.10?smooth((t-.91)/.19):t<=2.58?1:1-smooth((t-2.58)/.22),delta=Math.atan2(Math.sin(a.travelYaw-receiverYaw),Math.cos(a.travelYaw-receiverYaw)),walk=t>1.10&&t<2.58;
  cast.update(receiver,{position:p,yaw:receiverYaw+delta*turn,layer:'lower',kind:walk?'walk':'idle',time:195+u*a.distance/1.1,motionPosition:root.worldToLocal(p.clone()),motionFrame:'ship',amount:walk?Math.min(1,Math.sin(Math.PI*u)*2):1,force:true,visible:true});
  if(t>=2.8)receiverRest=cast.handWorld(receiver,'R');
 }
 function begin({state,track,director=false,routeChoice=null,allowWrongDiagnostic=false,custodyTicket=null}={}){
  if(phase!=='idle'||director!==true||!sender||state.station!==2||state.visit!==1||!state.docked||track?.station!==2||track?.shot!=='send')return false;
  const held=state.keys?.find(k=>k.id==='K2'),sel=state.selections?.original;
  route=routeChoice||sel?.route;if(held?.holder!=='zhou'||held?.status!=='held'||sel?.actor!=='zhou'||(!allowWrongDiagnostic&&route!==sel?.route)||!['up','down'].includes(route))return false;
  const observed=action.status();if(!custodyTicket&&(!observed.active||observed.phase!=='approach-keyslot'||!observed.keyUUID))return false;
  ticket=custodyTicket||action.surrender();key=ticket?.key;if(!key||key.name!=='ship.key_2'||key.uuid!==ticket.status.keyUUID)return false;
  sourcePose=keyPose();if(sourcePose.s.distanceTo(V(1,1,1))>.001){blocked='nonmetric key';reset();return false}
  senderFoot=sender.getWorldPosition(V());senderYaw=sender.rotation.y;leftIdle=cast.handWorld(sender,'L');
  receiver=actors.find(o=>o.name===(route==='up'?'orig:cheng':'mirror:cheng'));if(!receiver){reset();return false}
  receiverFoot=receiver.getWorldPosition(V());receiverYaw=receiver.rotation.y;receiverRest=cast.handWorld(receiver,'R');wrongApproach=null;
  if(allowWrongDiagnostic&&route==='down'){
   const anchor=station?.m?.anchors?.lowerOriginalGrip;if(!anchor){reset();return false;}
   const start=receiverFoot.clone(),goal=local(anchor);goal.z+=.44;goal.y=local(receiver).y;
   const finish=world(goal),distance=start.distanceTo(finish);
   if(distance>.015){if(distance>1.05){reset();return false;}wrongApproach={start,finish,distance,travelYaw:Math.atan2(finish.x-start.x,finish.z-start.z)};receiverFoot=finish;}
  }
  receiveTarget=null;returnAt=null;returned=false;
  contact=G.EP07KeyContactV40.create(T,key.getObjectByName('Key.unique_cut_alloy'));
  setSourceHand(grip());const witness=contact.hand(cast.native(sender));
  if(!witness.ok||cast.contactError(sender,grip(),'R')>.012){blocked='real sender palm/finger contact absent';reset();return false;}
  if(!shuttle.start({director:true,face:'original',route,configuredRoute:route,keyId:2,now:state.elapsed,staged:true})){blocked='cannot stage actual carrier';reset();return false;}
  const q=shuttle.seatPose();seat={p:root.worldToLocal(q.position.clone()),q:invQ().multiply(q.quaternion)};
  from={p:sourcePose.p.clone(),q:sourcePose.q.clone()};const slot=local(room.anchors.keySlot),under=local(room.anchors.keyUnder);
  next={slot,under,align:V(slot.x,from.p.y,slot.z),held:V(slot.x,slot.y+.027,slot.z),drop:V(slot.x,seat.p.y+.050,slot.z)};
  proof={keyUUID:key.uuid,sourceContact:witness,sourceMarker:cast.contactError(sender,grip(),'R'),realSlotUUID:room.anchors.keySlot.uuid,seatUUID:shuttle.swivel.uuid,recipientId:receiver.name,sourceObject:sender.name,events:[]};
  if(wrongApproach)proof.wrongApproach={start:root.worldToLocal(wrongApproach.start.clone()).toArray(),finish:root.worldToLocal(wrongApproach.finish.clone()).toArray(),distance:wrongApproach.distance};
  phase='align';nativeOwner='orig:zhou';holder=sender;elapsed=0;blocked=null;
  return true;
 }
 function sample(seconds,{acceptReceipt=false,contactAudit=true,transportAllowed=false}={}){
  if(!key||!Number.isFinite(seconds)||phase==='idle'||phase==='blocked')return status();
  if(seconds+1e-8<elapsed){blocked='rewind requires reset and native source reacquisition';phase='blocked';return status();}
  if(wrongApproach&&seconds>=1.10&&elapsed<2.8&&Math.min(seconds,2.8)-Math.max(elapsed,1.10)>.09){blocked='wrong-window walk must be sampled continuously; cannot teleport recipient';phase='blocked';return status();}
  elapsed=seconds;key.visible=true;approachWrongWindow(seconds);if(wrongApproach&&seconds>=2.8)proof.wrongApproach.completed=true;
  if(seconds>=stages.seat)setSourceHand(world(next.held).add(V(0,.060,0)),false);
  if(seconds<stages.seat){
   let p,q=from.q.clone();
   if(seconds<stages.align){p=from.p.clone().lerp(next.align,smooth(seconds/stages.align));phase='align';}
   else if(seconds<stages.held){p=next.align.clone().lerp(next.held,smooth((seconds-stages.align)/(stages.held-stages.align)));phase='push-held';}
   else if(seconds<stages.drop){p=next.held.clone().lerp(next.drop,smooth((seconds-stages.held)/(stages.drop-stages.held)));phase='released-into-real-throat';nativeOwner='throat';holder=null;}
   else{p=next.drop.clone().lerp(seat.p,smooth((seconds-stages.drop)/(stages.seat-stages.drop)));q.slerp(seat.q,smooth((seconds-stages.drop)/(stages.seat-stages.drop)));phase='carriage-seat-approach';}
   put(p,q);
   if(seconds<stages.held)setSourceHand(grip());else setSourceHand(world(next.held).add(V(0,.060,0)),false);
   return status();
  }
  if(!shuttle.active.seated){
   // At seat endpoint the same key is placed by the previous continuous path.
   // No acceptance if caller skipped a path frame or has not audited geometry.
   if(elapsed>stages.seat+.020&&!transportAllowed){blocked='seat endpoint not observed';phase='blocked';return status();}
   put(seat.p,seat.q);if(!shuttle.seat()){blocked='native key cannot seat without teleport';phase='blocked';return status();}
   nativeOwner='carrier:'+shuttle.swivel.uuid;holder=null;proof.events.push('seated-real-key');
  }
  if(shuttle.active.released){const extra=smooth((seconds-stages.releaseEnd)/(stages.receive-stages.releaseEnd))*.12; // preserve actual foot and pull the held real key out
    const out=receiveTarget.clone().add(V(0,0,extra).applyQuaternion(root.getWorldQuaternion(new T.Quaternion())));
    setReceiverHand(out,1.45);phase=seconds>=stages.receive?'received':'pull-out';return status();}
  if(seconds<stages.clampEnd){shuttle.setJaws(smooth((seconds-stages.seat)/(stages.clampEnd-stages.seat)));phase='closing-real-jaws';return status();}
  if(shuttle.active.progress<=1e-8){shuttle.setJaws(1);const c=shuttle.jawContact();proof.jaws=c;proof.jawsContact=!!c?.every(v=>Number.isFinite(v.gap)&&v.gap<.0015);if(!proof.jawsContact){blocked='actual jaw faces have no alloy contact';phase='blocked';return status();}}
  if(!transportAllowed){phase='seated-unverified';return status();}
  const p=T.MathUtils.clamp((seconds-stages.clampEnd)/(stages.travelEnd-stages.clampEnd),0,1);
  if(p>0&&p>shuttle.active.progress+1e-8){shuttle.sample(p);phase='on-carrier';}
  if(p>=1){phase='receiver-mouth';const extension=.06*smooth((seconds-stages.travelEnd)/(stages.extendEnd-stages.travelEnd));shuttle.extendReceiver(extension);
    if(seconds>=stages.extendEnd){const g=grip(),dest=g.clone().add(V(0,route==='down'?-.004:.004,0));receiveTarget=dest.clone();setReceiverHand(receiverRest.clone().lerp(dest,smooth((seconds-stages.extendEnd)/(stages.reachEnd-stages.extendEnd))),1.45);
     if(seconds>=stages.reachEnd){let witness=contactAudit?contact.hand(cast.native(receiver)):null;proof.receiverContact=witness;proof.receiverMarker=cast.contactError(receiver,g,'R');
      if(witness?.ok&&proof.receiverMarker<=.012&&receiver.name==='orig:cheng'&&acceptReceipt){shuttle.setJaws(1-smooth((seconds-stages.reachEnd)/(stages.releaseEnd-stages.reachEnd)));if(seconds>=stages.releaseEnd&&shuttle.receiveByHand(hand(receiver).parent)){phase='pull-out';nativeOwner=receiver.name;holder=receiver;proof.events.push('same-native-key-accepted-by-actual-actor');}}
      else if(receiver.name!=='orig:cheng'){phase=witness?.ok&&proof.receiverMarker<=.012?'wrong-recipient-return-required':'wrong-window-contact-unproven';}
     }
    }
  }
  return status();
 }
 // Physical wrong recipient: never attach the true key to the mirror. Retract
 // the actual extension and return along the *same* native carrier path.
 // At intake, extract from the opened jaw and lift through the exact slot
 // back to the named sender. Clock is a local director witness, never score.
 function returnWrong(seconds,{director=false,transportAllowed=false}={}){if(director!==true||!transportAllowed||!key||!shuttle.active||receiver?.name!=='mirror:cheng'||shuttle.active.released)return status();
  if(returnAt===null){if(phase!=='wrong-recipient-return-required'||shuttle.active.progress<.999999)return status();returnAt=seconds;proof.events.push('wrong-physical-receiver-rejected');}
  const t=seconds-returnAt;if(t<0||returned)return status();phase='returning';
  if(t<.22){shuttle.extendReceiver(.06*(1-smooth(t/.22)));return status();}
  if(!shuttle.active.returning){shuttle.extendReceiver(0);shuttle.setJaws(1);if(!shuttle.requestNativeReturn())return status();}
  const f=T.MathUtils.clamp((t-.22)/4.31,0,1);if(shuttle.active.seated){shuttle.sampleNativeReturn(f);if(f<1)return status();shuttle.setJaws(0);if(!shuttle.extractFromSeat(root))return status();nativeOwner='throat';}
  const u=t-.22-4.31,p=Math.max(0,Math.min(1,u/.80));let position,q=seat.q.clone();
  if(p<.1875){position=seat.p.clone().lerp(next.drop,smooth(p/.1875));q.slerp(from.q,smooth(p/.1875));}
  else if(p<.4625){position=next.drop.clone().lerp(next.held,smooth((p-.1875)/.275));q.copy(from.q);}
  else if(p<.85){position=next.held.clone().lerp(next.align,smooth((p-.4625)/.3875));q.copy(from.q);setSourceHand(world(position).add(V(0,.016,0)));}
  else{position=next.align.clone().lerp(from.p,smooth((p-.85)/.15));q.copy(from.q);}
  put(position,q);if(p>=.4625)setSourceHand(grip());
  if(p>=1){proof.returnContact=contact.hand(cast.native(sender));if(proof.returnContact.ok&&cast.contactError(sender,grip(),'R')<.012){nativeOwner='orig:zhou';holder=sender;phase='returned-native';returned=true;lockUntil=seconds+90;proof.events.push('same-native-key-returned-to-original-actor');}}
  return status();
 }
 function reset(){if(shuttle.active)shuttle.cancel();if(ticket&&key){const h=ticket.home;h.parent.add(key);key.position.copy(h.position);key.quaternion.copy(h.quaternion);key.scale.copy(h.scale);for(const [o,v] of h.visibleChildren)o.visible=v;key.visible=h.visible;key.updateWorldMatrix(true,true);}
  phase='idle';ticket=null;key=null;holder=null;nativeOwner=null;return true}
 function status(){return{active:phase!=='idle',phase,elapsed,route,keyUUID:key?.uuid||null,nativeOwner,receiverId:receiver?.name||null,holder:holder?.name||null,cradleUUID:shuttle.swivel.uuid,progress:shuttle.active?.progress??0,lockUntil,certified:false,proof,blocked};}
 function formalWitness(){const s=status(),nativePhase=s.nativeOwner?.startsWith('carrier:')?'carrier':s.nativeOwner==='orig:cheng'?'receiver':'sender';return {physicallyCertified:false,reason:'director rehearsal; synchronized physical handle contact/observation/custody adapter still unconnected',station:2,visit:1,physicalFace:'upper',side:'original',keyId:'K2',keyUUID:s.keyUUID,cradleUUID:s.cradleUUID,senderId:'orig:zhou',receiverId:s.receiverId,route,holderId:s.nativeOwner,phase:nativePhase,progress:s.progress,actualPalmAndFinger:proof?.receiverContact||null,sourceReleased:nativePhase!=='sender',carrierEngaged:nativePhase==='carrier',receiverCustody:nativePhase==='receiver',senderHeld:false,receiverHeld:false,pushedFully:false,continuousMotion:false};}
 return{begin,sample,returnWrong,reset,status,formalWitness,shuttle,stages,contact:()=>contact,receiver:()=>receiver};
}
G.EP07KeyCustodyV40={create};if(typeof module==='object'&&module.exports)module.exports=G.EP07KeyCustodyV40})(typeof window!=='undefined'?window:globalThis);
