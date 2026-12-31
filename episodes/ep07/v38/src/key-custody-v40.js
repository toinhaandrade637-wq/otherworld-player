/* V40 independent director-only native K2 physical custody candidate.
 * Exact original source key, actual slot, native carrier and actual cast;
 * never creates a substitute key or awards a formal game score.
 */
(function(G){'use strict';
function create(T,{ship,transfer,rooms,cast,actors,action,station,existingShuttle}={}){
 const root=ship.group||ship,V=(...a)=>new T.Vector3(...a);
 // Native identities come from the published pair for the actual station;
 // circuit labels are physical upper/lower ports, never original/mirror status.
 let sender=actors.find(o=>o.name==='orig:zhou'),room=rooms[0],keyIndex=2,stationVisit=1,sourceFace='upper',sourceCircuit='original',sourceHand='R',holderHand='L',sourceSign=1,expectedRecipient='orig:cheng',mirrorRecipient='mirror:cheng';
 function sourceSetup(state,native){keyIndex=native?state.station:2;stationVisit=native?state.visit:1;const pair=G.EP07Game.PAIRS[keyIndex-1];if(!pair)return false;
  sender=actors.find(o=>o.name==='orig:'+pair[0]);expectedRecipient='orig:'+pair[1];mirrorRecipient='mirror:'+pair[1];sourceFace=native?.sourceFace||'upper';if(!['upper','lower'].includes(sourceFace))return false;sourceSign=sourceFace==='upper'?1:-1;sourceCircuit=sourceSign===1?'original':'mirror';sourceHand=sourceSign===1?'R':'L';holderHand=sourceHand==='R'?'L':'R';room=rooms[sourceSign===1?0:1];return !!sender&&!!room;}
 function sourceCoupon(){return G.EP07NativeGraspV41?.cylinder(T,room.parts.handles[1].getObjectByName('physical_grip_knob_1'),sourceSign===1?{}:{sx:1,angle:0,rad:-.026,along:.068,curl:1.35});}
 function sourcePlate(){return G.EP07NativeGraspV41?.plate(T,key,{theta:sourceSign===1?Math.PI/2:-Math.PI/2});}
 const shuttle=existingShuttle||G.EP07V61PhysicalShuttle.create(T,{ship,transfer});
 let sourceKnob=null,sourceGripTest=null,receiverHardware=null,receiverGripTest=null,lead=0,prepared=false,ticket=null,key=null,proof=null,contact=null,holder=null,route=null,receiver=null,phase='idle',elapsed=0,from=null,seat=null,sourcePose=null,senderYaw=0,senderFoot=null,receiverFoot=null,receiverYaw=0,leftIdle=null,next=null,blocked=null,nativeOwner=null,receiverRest=null,receiverRestQ=null,receiverRestCurl=1.25,wrongApproach=null,receiveTarget=null,receiverKeyQ=null,returnAt=null,returnReceiverStart=null,returnReceiverOpen=null,returned=false,lockUntil=0,nativeMode=false,nativeLedger=null,permitRelease=false,nativeFrame=null,nativeReceiverGrip=null;
 const baseStages={align:.12,held:.43,drop:.65,seat:.80,clampEnd:.91,travelEnd:5.22,extendEnd:5.40,orientEnd:5.65,preReach:5.75,reachEnd:5.93,releaseEnd:6.06,receive:6.28},stages={...baseStages};let nativeTravel=4.31;
 const smooth=u=>{u=T.MathUtils.clamp(u,0,1);return u*u*(3-2*u)};
 const local=o=>root.worldToLocal(o.getWorldPosition(V())),world=p=>root.localToWorld(p.clone()),invQ=()=>root.getWorldQuaternion(new T.Quaternion()).invert();
 const hand=(a,s='R')=>cast.native(a)[s==='R'?'handR':'handL'];
 const grip=()=>key.getObjectByName('key.grip').getWorldPosition(V());
 function keyPose(){return{p:local(key),q:invQ().multiply(key.getWorldQuaternion(new T.Quaternion())),s:key.getWorldScale(V())}}
 function put(p,q){if(key.parent!==root)root.attach(key);key.position.copy(p);key.quaternion.copy(q);key.visible=true;key.updateWorldMatrix(true,true);}
 // Actual flat alloy grip: palm plane parallel to key face, fingers
 // curl around the thin cut plate rather than burying the ring in the flesh.
 function plateHand(actor,opt,baseQ,curl=1.05){const n=cast.native(actor);
  cast.update(actor,opt);const parent=n.handR.parent.parent.getWorldQuaternion(new T.Quaternion()).invert(),q=baseQ.clone().multiply(new T.Quaternion().setFromAxisAngle(V(0,0,1),Math.PI/2)).premultiply(parent);
  n.handPoseOverride={R:{quaternion:q,curl}};cast.update(actor,opt);delete n.handPoseOverride;actor.updateWorldMatrix(true,true);}
 function plateOffset(q){return V(0,0,.006).applyQuaternion(q);}
 function setSourceHand(g,hold=true){const n=cast.native(sender),q=key.getWorldQuaternion(new T.Quaternion()),right=hold?g.clone().add(plateOffset(q)):g.clone(),H=sourceCoupon(),left=H?.point||leftIdle.clone(),opt={position:senderFoot.clone(),yaw:senderYaw,layer:sourceFace,kind:'hold',hand:sourceHand,handTargetsWorld:{[sourceHand]:right,[holderHand]:left},time:191,force:true,visible:true};
  if(G.EP07NativeGraspV41&&H){const P=hold?sourcePlate():null;EP07NativeGraspV41.solve(T,cast,sender,opt,P?{[sourceHand]:P,[holderHand]:H}:{[holderHand]:H});if(!hold){n[sourceHand==='L'?'foldL':'foldR'].rotation.x=.55;sender.updateWorldMatrix(true,true);}}
  else if(!nativeMode&&hold)plateHand(sender,opt,q);else if(!nativeMode){cast.update(sender,opt);n.foldR.rotation.x=.55;sender.updateWorldMatrix(true,true);}}
 function receiverGripPose(){
  if(!receiverHardware)return null;const knob=receiverHardware.knob;
  // Native mode must keep the real, already contacted grip. Recomputing
  // angle zero at each sample silently rotates a hand through the knob/cuff.
  if(nativeMode&&nativeReceiverGrip)return {point:knob.localToWorld(nativeReceiverGrip.point.clone()),worldQ:knob.getWorldQuaternion(new T.Quaternion()).multiply(nativeReceiverGrip.q),curl:nativeReceiverGrip.curl};
  return G.EP07NativeGraspV41?.cylinder(T,knob,{angle:0});
 }
 // Maintain one actual dual-hand holding pose. Supplying handTargetWorld in
 // addition to the two precise anchors previously triggered characters.update's
 // 0.50 m auto reach threshold, snapping torso/cuffs between unrelated IK poses.
 // Interpolate the actual rest wrist roll before the palm approaches the key.
 function setReceiverHand(g,curl=1.05,blend=1){const lower=route==='down',q=receiverKeyQ||key.getWorldQuaternion(new T.Quaternion()),L=receiverGripPose(),desiredQ=q.clone().multiply(new T.Quaternion().setFromAxisAngle(V(0,0,1),Math.PI/2)),R={worldQ:receiverRestQ?receiverRestQ.clone().slerp(desiredQ,blend):desiredQ,curl:T.MathUtils.lerp(receiverRestCurl,curl,blend)},opt={position:receiverFoot.clone(),yaw:receiverYaw,layer:lower?'lower':'upper',kind:'hold',hand:'R',handTargetsWorld:{R:g,...(L?{L:L.point}:{})},faceTarget:false,time:195,force:true,visible:true};
  if(L&&G.EP07NativeGraspV41)EP07NativeGraspV41.solve(T,cast,receiver,opt,{R,L});else plateHand(receiver,opt,q,curl);}
 function setReceiverGrip(){const L=receiverGripPose();if(!L)return false;const opt={position:receiverFoot.clone(),yaw:receiverYaw,layer:route==='down'?'lower':'upper',kind:'hold',hand:'L',handTargetsWorld:{L:L.point,R:receiverRest},time:195,force:true,visible:true};EP07NativeGraspV41.solve(T,cast,receiver,opt,{L});const n=cast.native(receiver);receiverRestQ=n.handR.parent.getWorldQuaternion(new T.Quaternion());receiverRestCurl=n.foldR.rotation.x;return true;}
 function gripWitness(which){const isSource=which==='source',a=isSource?sender:receiver,test=isSource?sourceGripTest:receiverGripTest,anchor=isSource?room.parts.handles[1].getObjectByName('grip_1'):receiverHardware?.anchor,mesh=isSource?sourceKnob:receiverHardware?.knob;
  if(!test||!anchor||!mesh)return{ok:false,reason:'actual independent grip absent'};
  const h=isSource?holderHand:'L',w=test.hand(cast.native(a),h),err=cast.contactError(a,anchor.getWorldPosition(V()),h);return {ok:w.ok&&err<=.035,surface:w,markerError:err,knobUUID:mesh.uuid,rigUUID:a.uuid};}
 function bothGrips(){const a=gripWitness('source'),b=gripWitness('receiver');proof.sourceGrip=a;proof.receiverGrip=b;proof.gripSamples=(proof.gripSamples||0)+1;if(!a.ok||!b.ok){blocked='actual dual hold lost';phase='blocked';return false;}return true;}
 // Wrong-window diagnostic only: newer routes put mirror Cheng at the
 // actual mirror outlet. In this explicit rehearsal he walks along the
 // existing shared deck toward the original outlet before any key contact.
 function approachWrongWindow(t){if(!wrongApproach)return;t=Math.min(2.8,t);
  const a=wrongApproach,u=smooth((t-1.10)/1.48),p=a.start.clone().lerp(a.finish,u),turn=t<1.10?smooth((t-.91)/.19):t<=2.58?1:1-smooth((t-2.58)/.22),delta=Math.atan2(Math.sin(a.travelYaw-receiverYaw),Math.cos(a.travelYaw-receiverYaw)),walk=t>1.10&&t<2.58;
  cast.update(receiver,{position:p,yaw:receiverYaw+delta*turn,layer:'lower',kind:walk?'walk':'idle',time:195+u*a.distance/1.1,motionPosition:root.worldToLocal(p.clone()),motionFrame:'ship',amount:walk?Math.min(1,Math.sin(Math.PI*u)*2):1,force:true,visible:true});
  if(t>=2.8)receiverRest=cast.handWorld(receiver,'R');
 }
 const nativePermit=Symbol('native source hand');
 function begin({state,track,director=false,routeChoice=null,allowWrongDiagnostic=false,custodyTicket=null,native=null,permit=null}={}){
  if(phase!=='idle')return false;Object.assign(stages,baseStages);nativeTravel=4.31;nativeMode=permit===nativePermit;if(!sourceSetup(state,nativeMode?native:null))return false;nativeLedger=nativeMode?native.ledger:null;permitRelease=false;nativeFrame=null;nativeReceiverGrip=null;if(phase!=='idle'||(!nativeMode&&director!==true)||!sender||(!nativeMode&&(state.station!==2||state.visit!==1))||!state.docked||(!nativeMode&&(track?.station!==2||track?.shot!=='send')))return false;
  const held=state.keys?.find(k=>k.id==='K'+keyIndex),sel=state.selections?.original;
  route=routeChoice||sel?.route;if(held?.holder!==sender.name.slice(5)||held?.status!=='held'||sel?.actor!==sender.name.slice(5)||(!allowWrongDiagnostic&&route!==sel?.route)||!['up','down'].includes(route))return false;
  const observed=nativeMode?null:action.status();if(!nativeMode&&!custodyTicket&&(!observed.active||observed.phase!=='approach-keyslot'||!observed.keyUUID))return false;
  if(nativeMode){key=native.key;const w=nativeLedger?.verify?.('K'+keyIndex);if(!w?.ok||w.holderId!==sender.name||w.keyUUID!==key?.uuid||native.receiver===sender||!actors.includes(native.receiver))return false;ticket=null;nativeFrame={p:key.position.clone(),q:key.quaternion.clone(),s:key.scale.clone(),parent:key.parent};}
  else{ticket=custodyTicket||action.surrender();key=ticket?.key;if(!key||key.name!=='ship.key_2'||key.uuid!==ticket.status.keyUUID)return false;}
  sourcePose=keyPose();if(sourcePose.s.distanceTo(V(1,1,1))>.001){blocked='nonmetric key';reset();return false}
  senderFoot=sender.getWorldPosition(V());senderYaw=sender.rotation.y;leftIdle=cast.handWorld(sender,holderHand);
  receiver=nativeMode?native.receiver:actors.find(o=>o.name===(route==='up'?'orig:cheng':'mirror:cheng'));if(!receiver){reset();return false}
  receiverFoot=receiver.getWorldPosition(V());receiverYaw=receiver.rotation.y;receiverRest=cast.handWorld(receiver,'R');wrongApproach=null;
  if(allowWrongDiagnostic&&route==='down'){
   const anchor=station?.m?.anchors?.lowerOriginalGrip;if(!anchor){reset();return false;}
   const start=receiverFoot.clone(),goal=local(anchor);goal.z+=.44;goal.y=local(receiver).y;
   const finish=world(goal),distance=start.distanceTo(finish);
   if(distance>.015){if(distance>1.05){reset();return false;}wrongApproach={start,finish,distance,travelYaw:Math.atan2(finish.x-start.x,finish.z-start.z)};receiverFoot=finish;}
  }
  receiveTarget=null;receiverKeyQ=null;receiverRestQ=null;receiverRestCurl=1.25;returnAt=null;returnReceiverStart=null;returnReceiverOpen=null;returned=false;lead=wrongApproach?2.8:0;prepared=false;lockUntil=0;
  contact=G.EP07KeyContactV40.create(T,key.getObjectByName('Key.unique_cut_alloy'));
  sourceKnob=room.parts.handles[1].getObjectByName('physical_grip_knob_1');
  receiverHardware=G.EP07RecipientGripsV41?.install(T,{ship,transfer})?.get(route==='down'?'lower':'upper',sourceCircuit);
  if(!sourceKnob||!receiverHardware){blocked='actual two independent grip meshes are absent';reset();return false;}
  sourceGripTest=G.EP07KeyContactV40.create(T,sourceKnob);receiverGripTest=G.EP07KeyContactV40.create(T,receiverHardware.knob);
  if(nativeMode){const n=cast.native(receiver),knob=receiverHardware.knob;if(!n||!receiverGripTest.hand(n,'L').ok||cast.contactError(receiver,receiverHardware.anchor.getWorldPosition(V()),'L')>.035){blocked='native recipient grip absent';reset();return false;}
   nativeReceiverGrip={point:knob.worldToLocal(cast.handWorld(receiver,'L').clone()),q:knob.getWorldQuaternion(new T.Quaternion()).invert().multiply(n.handL.parent.getWorldQuaternion(new T.Quaternion())),curl:n.foldL.rotation.x};
  }

  if(!nativeMode)setSourceHand(grip());const witness=contact.hand(cast.native(sender),sourceHand);
  if(!witness.ok||cast.contactError(sender,grip(),sourceHand)>.012){blocked='real sender palm/finger contact absent';reset();return false;}
  if(!(nativeMode?shuttle.startNative({face:sourceCircuit,route,key,ledger:nativeLedger,keyId:keyIndex,holder:sender.name,now:state.elapsed,selector:native.selector,nativeOutput:station?.m?.shipInterface?.setActualOutputPrivacyOpen}):shuttle.start({director:true,face:'original',route,configuredRoute:route,keyId:2,now:state.elapsed,staged:true}))){blocked='cannot stage actual carrier';reset();return false;}
  if(nativeMode){nativeTravel=Math.max(4.31,shuttle.active.routeObj.curve.getLength()/1.45);const shift=nativeTravel-4.31;for(const k of ['travelEnd','extendEnd','orientEnd','preReach','reachEnd','releaseEnd','receive'])stages[k]+=shift;}
  const q=shuttle.seatPose();seat={p:root.worldToLocal(q.position.clone()),q:invQ().multiply(q.quaternion)};
  from={p:sourcePose.p.clone(),q:sourcePose.q.clone()};const slot=local(room.anchors.keySlot),under=local(room.anchors.keyUnder);
  next={slot,under,align:V(slot.x,from.p.y,slot.z),held:V(slot.x,slot.y+sourceSign*.027,slot.z),drop:V(slot.x,seat.p.y+(nativeMode&&sourceSign<0?.005:sourceSign*.025),slot.z)};
  proof={keyUUID:key.uuid,sourceContact:witness,sourceMarker:cast.contactError(sender,grip(),sourceHand),realSlotUUID:room.anchors.keySlot.uuid,seatUUID:shuttle.swivel.uuid,recipientId:receiver.name,sourceObject:sender.name,events:[]};
  if(nativeReceiverGrip)proof.nativeReceiverGrip={knobUUID:receiverHardware.knob.uuid,point:nativeReceiverGrip.point.toArray(),relativeQ:nativeReceiverGrip.q.toArray(),curl:nativeReceiverGrip.curl};
  if(wrongApproach)proof.wrongApproach={start:root.worldToLocal(wrongApproach.start.clone()).toArray(),finish:root.worldToLocal(wrongApproach.finish.clone()).toArray(),distance:wrongApproach.distance};
  phase=lead?'prepare-wrong-window':'align';nativeOwner=sender.name;holder=sender;elapsed=0;blocked=null;if(!lead){if(!nativeMode)setReceiverGrip();prepared=bothGrips();if(!prepared){reset();return false;}}
  return true;
 }
 function beginNative({state,route,receiver,key,ledger,selector,sourceFace='upper'}={}){
  const pair=G.EP07Game.PAIRS[state?.station-1];if(!pair||!selector?.atDetent||selector.route!==route||!['orig:'+pair[1],'mirror:'+pair[1]].includes(receiver?.name))return false;
  const ok=begin({state,routeChoice:route,native:{receiver,key,ledger,selector,sourceFace},permit:nativePermit});if(ok&&nativeLedger.begin('K'+keyIndex,sender.name,shuttle))return true;
  // Only cancel a staged, unstarted carrier while the ledger still proves
  // the original hand. Do not silently restore after any observed motion.
  if(nativeLedger?.verify('K'+keyIndex).ok&&shuttle.active?.progress===0&&!shuttle.active?.seated){shuttle.cancel();phase='idle';nativeMode=false;nativeFrame=null;key=null;}return false;
 }
 function releaseNative(){if(!nativeMode||phase!=='push-held'||Math.abs(elapsed-stages.held)>1e-5||!key||!bothGrips())return false;permitRelease=true;return true;}
 function putHeld(p,q){
  if(key.parent!==nativeFrame.parent)return false;
  const K=new T.Matrix4().compose(p,q,V(1,1,1)).premultiply(root.matrixWorld),L=new T.Matrix4().compose(nativeFrame.p,nativeFrame.q,nativeFrame.s),H=K.clone().multiply(L.invert());
  const h=hand(sender,sourceHand),target=h.position.clone().applyMatrix4(H),orientation=new T.Quaternion(),hp=V(),hs=V();H.decompose(hp,orientation,hs);const left=sourceCoupon();
  EP07NativeGraspV41.solve(T,cast,sender,{position:senderFoot.clone(),yaw:senderYaw,layer:sourceFace,kind:'hold',hand:sourceHand,handTargetsWorld:{[sourceHand]:target,[holderHand]:left.point},force:true,visible:true,time:191},{[sourceHand]:{point:target,worldQ:orientation,curl:1.05},[holderHand]:left});
  const actual=keyPose();proof.nativeHandPose={positionError:actual.p.distanceTo(p),angleError:actual.q.angleTo(q),handScale:hs.toArray()};return actual.p.distanceTo(p)<.003&&actual.q.angleTo(q)<.012&&key.parent===nativeFrame.parent;
 }
 function currentGrips(){return {sender:gripWitness('source'),receiver:gripWitness('receiver')};}
 function sample(seconds,{acceptReceipt=false,contactAudit=true,transportAllowed=false}={}){
  if(!key||!Number.isFinite(seconds)||phase==='idle'||phase==='blocked')return status();
  if(seconds+1e-8<elapsed){blocked='rewind requires reset and native source reacquisition';phase='blocked';return status();}
  if(wrongApproach&&seconds>=1.10&&elapsed<2.8&&Math.min(seconds,2.8)-Math.max(elapsed,1.10)>.09){blocked='wrong-window walk must be sampled continuously; cannot teleport recipient';phase='blocked';return status();}
  if(nativeMode&&seconds>stages.held&&!permitRelease){blocked='native slot not committed';phase='blocked';return status();}
  if(nativeMode&&seconds-elapsed>.026){blocked='native frame gap';phase='blocked';return status();}
  elapsed=seconds;key.visible=true;
  if(lead&&!prepared){approachWrongWindow(seconds);setSourceHand(grip());if(seconds<lead){phase='prepare-wrong-window';return status();}proof.wrongApproach.completed=true;setReceiverGrip();prepared=bothGrips();if(!prepared)return status();}
  seconds=Math.max(0,seconds-lead);
  if(seconds<stages.orientEnd)setReceiverGrip();

  if(seconds>=stages.seat){if(!nativeMode||!shuttle.active.released)setSourceHand(world(next.held).add(V(0,sourceSign*.060,0)),false);if(seconds<stages.orientEnd&&contactAudit&&!bothGrips())return status();}
  if(seconds<stages.seat){
   let p,q=from.q.clone();
   if(seconds<stages.align){p=from.p.clone().lerp(next.align,smooth(seconds/stages.align));phase='align';}
   else if(seconds<stages.held||nativeMode&&seconds<=stages.held+1e-9){p=next.align.clone().lerp(next.held,smooth((seconds-stages.align)/(stages.held-stages.align)));phase='push-held';}
   else if(seconds<stages.drop){p=next.held.clone().lerp(next.drop,smooth((seconds-stages.held)/(stages.drop-stages.held)));phase='released-into-real-throat';nativeOwner='throat';holder=null;}
   else{p=next.drop.clone().lerp(seat.p,smooth((seconds-stages.drop)/(stages.seat-stages.drop)));q.slerp(seat.q,smooth((seconds-stages.drop)/(stages.seat-stages.drop)));phase='carriage-seat-approach';}
   if(nativeMode&&seconds<=stages.held+1e-9){if(!putHeld(p,q)){blocked='actual attached native hand could not reach slot';phase='blocked';return status();}}
   else put(p,q);
   if(seconds<stages.held||nativeMode&&seconds<=stages.held+1e-9){if(!nativeMode)setSourceHand(grip());const w=contact.hand(cast.native(sender),sourceHand);if(!w.ok||cast.contactError(sender,grip(),sourceHand)>.012){blocked='continuous native source key grip lost';phase='blocked';return status();}}else setSourceHand(world(next.held).add(V(0,sourceSign*.060,0)),false);
   if(contactAudit&&!bothGrips())return status();return status();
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
    setReceiverHand(out,1.05);if(contactAudit&&(!(nativeMode?gripWitness('receiver').ok:bothGrips())||!contact.hand(cast.native(receiver)).ok)){blocked='physical receipt grip lost after release';phase='blocked';return status();}phase=seconds>=stages.receive?'received':'pull-out';return status();}
  if(seconds<stages.clampEnd){shuttle.setJaws(smooth((seconds-stages.seat)/(stages.clampEnd-stages.seat)));phase='closing-real-jaws';return status();}
  if(shuttle.active.progress<=1e-8){shuttle.setJaws(1);const c=shuttle.jawContact();proof.jaws=c;proof.jawsContact=!!c?.every(v=>Number.isFinite(v.gap)&&v.gap<.0015);if(!proof.jawsContact){blocked='actual jaw faces have no alloy contact';phase='blocked';return status();}}
  if(!transportAllowed){phase='seated-unverified';return status();}
  const p=T.MathUtils.clamp((seconds-stages.clampEnd)/(stages.travelEnd-stages.clampEnd),0,1);
  if(p>0&&p>shuttle.active.progress+1e-8){shuttle.sample(p);phase='on-carrier';}
  if(p>=1){phase='receiver-mouth';const extension=shuttle.stroke*smooth((seconds-stages.travelEnd)/(stages.extendEnd-stages.travelEnd));shuttle.extendReceiver(extension);
    if(seconds>=stages.extendEnd){shuttle.orientReceiver(smooth((seconds-stages.extendEnd)/(stages.orientEnd-stages.extendEnd)));phase='presenting-grip';}if(seconds>=stages.orientEnd){const g=grip();receiverKeyQ??=key.getWorldQuaternion(new T.Quaternion());proof.ringOutward=V(0,1,0).applyQuaternion(receiverKeyQ).dot(V(0,0,1).transformDirection(root.matrixWorld));proof.presentationTurn=shuttle.active.presentationTurn; if(proof.ringOutward<.95){blocked='key ring not actually presented outward';phase='blocked';return status();}const dest=g.clone().add(plateOffset(receiverKeyQ));receiveTarget=dest.clone();const pre=dest.clone().add(V(0,0,.12).applyQuaternion(root.getWorldQuaternion(new T.Quaternion()))),at=seconds<stages.preReach?receiverRest.clone().lerp(pre,smooth((seconds-stages.orientEnd)/(stages.preReach-stages.orientEnd))):pre.clone().lerp(dest,smooth((seconds-stages.preReach)/(stages.reachEnd-stages.preReach)));setReceiverHand(at,1.05,smooth((seconds-stages.orientEnd)/(stages.preReach-stages.orientEnd)));if(contactAudit&&!bothGrips())return status();
     if(seconds>=stages.reachEnd){let witness=contactAudit?contact.hand(cast.native(receiver)):null;proof.receiverContact=witness;proof.receiverMarker=cast.contactError(receiver,g,'R');
      if(witness?.ok&&proof.receiverMarker<=.012&&receiver.name===expectedRecipient&&acceptReceipt){shuttle.setJaws(1-smooth((seconds-stages.reachEnd)/(stages.releaseEnd-stages.reachEnd)));if(seconds>=stages.releaseEnd&&shuttle.receiveByHand(hand(receiver).parent)){phase='pull-out';nativeOwner=receiver.name;holder=receiver;proof.events.push('same-native-key-accepted-by-actual-actor');}}
      else if(receiver.name!==expectedRecipient){phase=witness?.ok&&proof.receiverMarker<=.012?'wrong-recipient-return-required':'wrong-window-contact-unproven';if(phase==='wrong-recipient-return-required'&&!lockUntil)lockUntil=elapsed+90;}
     }
    }
  }
  return status();
 }
 // Physical wrong recipient: never attach the true key to the mirror. Retract
 // the actual extension and return along the *same* native carrier path.
 // At intake, extract from the opened jaw and lift through the exact slot
 // back to the named sender. Clock is a local director witness, never score.
 function returnWrong(seconds,{director=false,transportAllowed=false,permit=null}={}){if(director!==true&&permit!==nativePermit||!transportAllowed||!key||!shuttle.active||receiver?.name!==mirrorRecipient||shuttle.active.released)return status();
  if(returnAt===null){if(phase!=='wrong-recipient-return-required'||shuttle.active.progress<.999999)return status();returnAt=seconds;returnReceiverStart=cast.handWorld(receiver,'R').clone();const normal=plateOffset(receiverKeyQ).normalize(),outward=V(0,0,1).transformDirection(root.matrixWorld);returnReceiverOpen=returnReceiverStart.clone().addScaledVector(normal,.070).addScaledVector(outward,.055);proof.events.push('wrong-physical-receiver-rejected');}
  const t=seconds-returnAt;if(t<0||returned)return status();elapsed=seconds;phase='returning';
  // A rejected portrait never takes custody. Open and move its real right
  // palm off the alloy first, while the jaw still owns the exact same key.
  // The independent left grip remains. Timing of the 90s lock is unchanged.
  if(t<.12){const u=smooth(t/.12);setReceiverHand(returnReceiverStart.clone().lerp(returnReceiverOpen,u),T.MathUtils.lerp(1.05,.26,u),1);shuttle.orientReceiver(1);return status();}
  if(t<.47)setReceiverHand(returnReceiverOpen,.26,1);
  else if(t<.70){const u=smooth((t-.47)/.23);setReceiverHand(returnReceiverOpen.clone().lerp(receiverRest,u),T.MathUtils.lerp(.26,receiverRestCurl,u),1-u);}
  else setReceiverGrip();
  if(t<.25){shuttle.orientReceiver(1-smooth((t-.12)/.13));return status();}
  if(t<.47){shuttle.orientReceiver(0);shuttle.extendReceiver(shuttle.stroke*(1-smooth((t-.25)/.22)));return status();}
  if(!shuttle.active.returning){shuttle.extendReceiver(0);shuttle.setJaws(1);if(!shuttle.requestNativeReturn())return status();}
  const f=T.MathUtils.clamp((t-.47)/nativeTravel,0,1);if(shuttle.active.seated){shuttle.sampleNativeReturn(f);if(f<1)return status();shuttle.setJaws(0);if(!shuttle.extractFromSeat(root))return status();nativeOwner='throat';}
  const u=t-.47-nativeTravel,p=Math.max(0,Math.min(1,u/.80));let position,q=seat.q.clone();
  if(p<.1875){position=seat.p.clone().lerp(next.drop,smooth(p/.1875));q.slerp(from.q,smooth(p/.1875));}
  else if(p<.4625){position=next.drop.clone().lerp(next.held,smooth((p-.1875)/.275));q.copy(from.q);}
  else if(p<.85){position=next.held.clone().lerp(next.align,smooth((p-.4625)/.3875));q.copy(from.q);setSourceHand(world(position).add(V(0,sourceSign*.016,0)));}
  else{position=next.align.clone().lerp(from.p,smooth((p-.85)/.15));q.copy(from.q);}
  put(position,q);if(p>=.4625)setSourceHand(grip());
  if(p>=1){proof.returnContact=contact.hand(cast.native(sender),sourceHand);if(proof.returnContact.ok&&cast.contactError(sender,grip(),sourceHand)<.012){nativeOwner=sender.name;holder=sender;phase='returned-native';returned=true;if(!lockUntil)lockUntil=seconds+90;proof.events.push('same-native-key-returned-to-original-actor');}}
  return status();
 }
 // Clear only the mechanical session, never move or clone a settled key.
 function closeNative(){
  if(!nativeMode||shuttle.active||!['received','returned-native'].includes(phase))return false;
  const w=nativeLedger?.verify('K'+keyIndex);
  if(!w?.ok||w.keyUUID!==key?.uuid||w.holderId!==holder?.name)return false;
  phase='idle';nativeMode=false;nativeLedger=null;nativeFrame=null;nativeReceiverGrip=null;
  key=null;holder=null;nativeOwner=null;permitRelease=false;return true;
 }
 function returnNative(seconds){return returnWrong(seconds,{transportAllowed:true,permit:nativePermit});}
 function reset(){if(nativeMode&&phase!=='idle')return false;if(shuttle.active)shuttle.cancel();if(ticket&&key){const h=ticket.home;h.parent.add(key);key.position.copy(h.position);key.quaternion.copy(h.quaternion);key.scale.copy(h.scale);for(const [o,v] of h.visibleChildren)o.visible=v;key.visible=h.visible;key.updateWorldMatrix(true,true);}
  phase='idle';ticket=null;key=null;holder=null;nativeOwner=null;lead=0;prepared=false;return true}
 function status(){return{active:phase!=='idle',phase,elapsed,route,keyUUID:key?.uuid||null,nativeOwner,receiverId:receiver?.name||null,holder:holder?.name||null,cradleUUID:shuttle.swivel.uuid,progress:shuttle.active?.progress??0,lockUntil,certified:false,proof,blocked};}
 function formalWitness(){const s=status(),nativePhase=s.nativeOwner?.startsWith('carrier:')?'carrier':s.nativeOwner===expectedRecipient?'receiver':'sender';return {physicallyCertified:false,reason:'director rehearsal; synchronized physical handle contact/observation/custody adapter still unconnected',station:keyIndex,visit:stationVisit,physicalFace:sourceFace,side:'original',keyId:'K'+keyIndex,keyUUID:s.keyUUID,cradleUUID:s.cradleUUID,senderId:sender.name,receiverId:s.receiverId,route,holderId:s.nativeOwner,phase:nativePhase,progress:s.progress,actualPalmAndFinger:proof?.receiverContact||null,sourceReleased:nativePhase!=='sender',carrierEngaged:nativePhase==='carrier',receiverCustody:nativePhase==='receiver',senderHeld:false,receiverHeld:false,pushedFully:false,continuousMotion:false};}
 return{begin,beginNative,releaseNative,closeNative,currentGrips,sample,returnWrong,returnNative,reset,status,formalWitness,shuttle,stages,duration:()=>lead+stages.receive,diagnosticLead:()=>lead,contact:()=>contact,receiver:()=>receiver};
}
G.EP07KeyCustodyV40={create};if(typeof module==='object'&&module.exports)module.exports=G.EP07KeyCustodyV40})(typeof window!=='undefined'?window:globalThis);
